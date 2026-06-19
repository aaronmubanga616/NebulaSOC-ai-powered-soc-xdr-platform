from __future__ import annotations

from collections import defaultdict
from copy import deepcopy
from datetime import datetime, timezone
from threading import Lock
from typing import Any
from uuid import uuid4

TACTIC_ORDER = [
    "Reconnaissance",
    "Resource Development",
    "Initial Access",
    "Execution",
    "Persistence",
    "Privilege Escalation",
    "Defense Evasion",
    "Credential Access",
    "Discovery",
    "Lateral Movement",
    "Collection",
    "Command and Control",
    "Exfiltration",
    "Impact",
]

SEVERITY_WEIGHT = {
    "critical": 95,
    "high": 78,
    "medium": 55,
    "low": 25,
    "info": 10,
    "unknown": 20,
}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_nested(document: dict[str, Any], path: str, default: Any = None) -> Any:
    current: Any = document
    for part in path.split("."):
        if not isinstance(current, dict):
            return default
        current = current.get(part)
        if current is None:
            return default
    return current


def as_list(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, list):
        return [str(item) for item in value if item not in (None, "")]
    return [str(value)]


def extract_entities(event: dict[str, Any]) -> dict[str, list[str]]:
    host = get_nested(event, "host.name")
    user = get_nested(event, "user.name")
    source_ip = get_nested(event, "source.ip")
    destination_ip = get_nested(event, "destination.ip")
    process_name = get_nested(event, "process.name")

    return {
        "hosts": as_list(host),
        "users": as_list(user),
        "source_ips": as_list(source_ip),
        "destination_ips": as_list(destination_ip),
        "processes": as_list(process_name),
    }


def calculate_severity(score: int) -> str:
    if score >= 90:
        return "critical"
    if score >= 70:
        return "high"
    if score >= 45:
        return "medium"
    return "low"


def tactic_index(tactic: str) -> int:
    try:
        return TACTIC_ORDER.index(tactic)
    except ValueError:
        return len(TACTIC_ORDER)


class IncidentCorrelationEngine:
    def __init__(self) -> None:
        self._incidents: dict[str, dict[str, Any]] = {}
        self._entity_index: dict[str, set[str]] = defaultdict(set)
        self._lock = Lock()

    def clear(self) -> None:
        with self._lock:
            self._incidents.clear()
            self._entity_index.clear()

    def _index_incident(self, incident: dict[str, Any]) -> None:
        incident_id = incident["id"]

        for field in ["hosts", "users", "source_ips", "destination_ips"]:
            for value in incident.get(field, []):
                self._entity_index[f"{field}:{value}"].add(incident_id)

    def _candidate_incidents(self, entities: dict[str, list[str]]) -> list[dict[str, Any]]:
        candidate_ids: set[str] = set()

        for field in ["hosts", "users", "source_ips", "destination_ips"]:
            for value in entities.get(field, []):
                candidate_ids.update(self._entity_index.get(f"{field}:{value}", set()))

        candidates = [
            self._incidents[incident_id]
            for incident_id in candidate_ids
            if incident_id in self._incidents
        ]

        candidates.sort(key=lambda item: item.get("updated_at", ""), reverse=True)
        return candidates

    def _select_incident(
        self,
        event: dict[str, Any],
        detection: dict[str, Any],
        entities: dict[str, list[str]],
    ) -> dict[str, Any] | None:
        technique_id = get_nested(detection, "rule.technique_id", "")
        tactic = get_nested(detection, "rule.tactic", "")

        for incident in self._candidate_incidents(entities):
            if incident.get("status") in {"resolved", "closed"}:
                continue

            if technique_id and technique_id in incident.get("techniques", []):
                return incident

            if tactic and tactic in incident.get("tactics", []):
                return incident

            if set(entities.get("hosts", [])) & set(incident.get("hosts", [])):
                return incident

            if set(entities.get("source_ips", [])) & set(incident.get("source_ips", [])):
                return incident

        return None

    def _new_incident(
        self,
        event: dict[str, Any],
        detection: dict[str, Any],
        entities: dict[str, list[str]],
    ) -> dict[str, Any]:
        rule_title = get_nested(detection, "rule.title", "Security detection")
        severity = str(get_nested(detection, "rule.severity", "medium"))
        tactic = str(get_nested(detection, "rule.tactic", "Unknown"))

        primary_entity = (
            entities.get("hosts", [])
            or entities.get("source_ips", [])
            or entities.get("users", [])
            or ["unknown"]
        )[0]

        now = utc_now()

        incident = {
            "id": f"inc-{uuid4().hex[:12]}",
            "title": f"{rule_title} on {primary_entity}",
            "summary": "",
            "status": "open",
            "severity": severity,
            "risk_score": SEVERITY_WEIGHT.get(severity, 55),
            "confidence": float(detection.get("confidence", 0.75)),
            "created_at": now,
            "updated_at": now,
            "first_seen": event.get("@timestamp", now),
            "last_seen": event.get("@timestamp", now),
            "hosts": [],
            "users": [],
            "source_ips": [],
            "destination_ips": [],
            "processes": [],
            "techniques": [],
            "tactics": [],
            "detection_ids": [],
            "event_ids": [],
            "alert_count": 0,
            "timeline": [],
            "recommendations": [],
        }

        self._incidents[incident["id"]] = incident
        return incident

    def _timeline_item(
        self,
        event: dict[str, Any],
        detection: dict[str, Any],
        entities: dict[str, list[str]],
    ) -> dict[str, Any]:
        rule_title = get_nested(detection, "rule.title", "Security detection")
        technique_id = get_nested(detection, "rule.technique_id", "unknown")
        tactic = get_nested(detection, "rule.tactic", "Unknown")
        severity = str(get_nested(detection, "rule.severity", "medium"))

        host = (entities.get("hosts") or ["unknown"])[0]
        source_ip = (entities.get("source_ips") or ["unknown"])[0]

        return {
            "id": f"tl-{uuid4().hex[:10]}",
            "timestamp": event.get("@timestamp", utc_now()),
            "type": "detection",
            "title": str(rule_title),
            "description": (
                f"{rule_title} mapped to {technique_id} "
                f"({tactic}) on host/source {host} / {source_ip}."
            ),
            "severity": severity,
            "host": host,
            "source_ip": source_ip,
            "technique_id": str(technique_id),
            "tactic": str(tactic),
            "event_id": str(event.get("id", detection.get("event_id", "unknown"))),
            "detection_id": str(detection.get("id", "unknown")),
        }

    def _update_summary(self, incident: dict[str, Any]) -> None:
        tactics = sorted(incident.get("tactics", []), key=tactic_index)
        techniques = incident.get("techniques", [])
        hosts = incident.get("hosts", [])
        sources = incident.get("source_ips", [])

        incident["summary"] = (
            f"{incident['alert_count']} correlated detection(s) involving "
            f"{len(hosts)} host(s), {len(sources)} source IP(s), "
            f"{len(techniques)} ATT&CK technique(s), and tactic path: "
            f"{' → '.join(tactics) if tactics else 'Unknown'}."
        )

        recommendations: list[str] = []

        if "Credential Access" in tactics:
            recommendations.append("Collect memory/process evidence and rotate credentials for affected accounts.")
        if "Lateral Movement" in tactics:
            recommendations.append("Isolate affected hosts and review remote logon/session activity.")
        if "Privilege Escalation" in tactics:
            recommendations.append("Review recent privilege, group, IAM, and policy changes.")
        if "Impact" in tactics:
            recommendations.append("Preserve disk evidence and verify backup/snapshot integrity before containment.")
        if not recommendations:
            recommendations.append("Validate the detection, collect related host/network evidence, and monitor for escalation.")

        recommendations.append("Create containment notes, assign an owner, and update incident status as investigation progresses.")
        incident["recommendations"] = recommendations

    def _merge_detection(
        self,
        incident: dict[str, Any],
        event: dict[str, Any],
        detection: dict[str, Any],
        entities: dict[str, list[str]],
    ) -> dict[str, Any]:
        for field in ["hosts", "users", "source_ips", "destination_ips", "processes"]:
            merged = set(incident.get(field, []))
            merged.update(entities.get(field, []))
            incident[field] = sorted(merged)

        technique_id = str(get_nested(detection, "rule.technique_id", "unknown"))
        tactic = str(get_nested(detection, "rule.tactic", "Unknown"))
        severity = str(get_nested(detection, "rule.severity", "medium"))
        detection_id = str(detection.get("id", "unknown"))
        event_id = str(event.get("id", detection.get("event_id", "unknown")))

        if technique_id not in incident["techniques"]:
            incident["techniques"].append(technique_id)

        if tactic not in incident["tactics"]:
            incident["tactics"].append(tactic)

        if detection_id not in incident["detection_ids"]:
            incident["detection_ids"].append(detection_id)
            incident["alert_count"] += 1

        if event_id not in incident["event_ids"]:
            incident["event_ids"].append(event_id)

        incident["timeline"].append(
            self._timeline_item(event, detection, entities)
        )
        incident["timeline"].sort(
            key=lambda item: (
                str(item.get("timestamp", "")),
                tactic_index(str(item.get("tactic", ""))),
            )
        )

        base_score = SEVERITY_WEIGHT.get(severity, 55)
        diversity_bonus = min(20, len(incident["techniques"]) * 4)
        volume_bonus = min(15, incident["alert_count"] * 3)
        incident["risk_score"] = min(
            100,
            max(incident.get("risk_score", 0), base_score) + diversity_bonus + volume_bonus,
        )
        incident["severity"] = calculate_severity(incident["risk_score"])
        incident["confidence"] = max(
            float(incident.get("confidence", 0.0)),
            float(detection.get("confidence", 0.75)),
        )
        incident["last_seen"] = event.get("@timestamp", utc_now())
        incident["updated_at"] = utc_now()

        self._update_summary(incident)
        self._index_incident(incident)
        return incident

    def correlate_event(
        self,
        event: dict[str, Any],
        detections: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        if not detections:
            return []

        updated: list[dict[str, Any]] = []

        with self._lock:
            entities = extract_entities(event)

            for detection in detections:
                incident = self._select_incident(event, detection, entities)

                if incident is None:
                    incident = self._new_incident(event, detection, entities)

                updated_incident = self._merge_detection(
                    incident,
                    event,
                    detection,
                    entities,
                )
                updated.append(deepcopy(updated_incident))

        return updated

    def list_incidents(
        self,
        status: str | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        with self._lock:
            incidents = list(self._incidents.values())

        if status:
            incidents = [
                incident
                for incident in incidents
                if incident.get("status") == status
            ]

        incidents.sort(
            key=lambda incident: (
                int(incident.get("risk_score", 0)),
                str(incident.get("updated_at", "")),
            ),
            reverse=True,
        )
        return deepcopy(incidents[:limit])

    def get_incident(self, incident_id: str) -> dict[str, Any] | None:
        with self._lock:
            incident = self._incidents.get(incident_id)
            return deepcopy(incident) if incident else None

    def update_status(
        self,
        incident_id: str,
        status: str,
    ) -> dict[str, Any] | None:
        with self._lock:
            incident = self._incidents.get(incident_id)
            if not incident:
                return None

            incident["status"] = status
            incident["updated_at"] = utc_now()
            return deepcopy(incident)

    def attack_graph(self) -> dict[str, Any]:
        incidents = self.list_incidents(limit=500)

        tactic_nodes: dict[str, dict[str, Any]] = {}

        for tactic in TACTIC_ORDER:
            tactic_nodes[tactic] = {
                "id": tactic,
                "label": tactic,
                "count": 0,
                "techniques": set(),
                "incidents": set(),
            }

        edges: dict[tuple[str, str], int] = defaultdict(int)

        for incident in incidents:
            tactics = sorted(
                incident.get("tactics", []),
                key=tactic_index,
            )

            for tactic in tactics:
                if tactic not in tactic_nodes:
                    tactic_nodes[tactic] = {
                        "id": tactic,
                        "label": tactic,
                        "count": 0,
                        "techniques": set(),
                        "incidents": set(),
                    }

                tactic_nodes[tactic]["count"] += 1
                tactic_nodes[tactic]["incidents"].add(incident["id"])

            for technique in incident.get("techniques", []):
                for tactic in tactics:
                    tactic_nodes[tactic]["techniques"].add(technique)

            for left, right in zip(tactics, tactics[1:]):
                edges[(left, right)] += 1

        nodes = []

        for node in tactic_nodes.values():
            if node["count"] == 0:
                continue

            nodes.append(
                {
                    "id": node["id"],
                    "label": node["label"],
                    "count": node["count"],
                    "techniques": sorted(node["techniques"]),
                    "incidents": sorted(node["incidents"]),
                }
            )

        edge_items = [
            {
                "source": source,
                "target": target,
                "weight": weight,
            }
            for (source, target), weight in edges.items()
        ]

        return {
            "nodes": nodes,
            "edges": edge_items,
            "incidents": incidents[:25],
        }


correlation_engine = IncidentCorrelationEngine()
