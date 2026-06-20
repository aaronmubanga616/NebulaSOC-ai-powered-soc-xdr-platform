from __future__ import annotations

import hashlib
import ipaddress
import re
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter()

TACTICS = [
    "Initial Access", "Execution", "Persistence", "Privilege Escalation",
    "Defense Evasion", "Credential Access", "Discovery", "Lateral Movement",
    "Command and Control", "Exfiltration",
]

MITRE_TECHNIQUES: list[dict[str, Any]] = [
    {"id":"T1059.001","name":"PowerShell","tactic":"Execution","description":"PowerShell execution and script abuse.","severity":"high","detections":4,"incidents":2,"coverage":"covered"},
    {"id":"T1003.001","name":"LSASS Memory","tactic":"Credential Access","description":"Credential access through LSASS memory access.","severity":"critical","detections":2,"incidents":1,"coverage":"covered"},
    {"id":"T1078","name":"Valid Accounts","tactic":"Defense Evasion","description":"Use of valid or compromised accounts.","severity":"high","detections":3,"incidents":1,"coverage":"partial"},
    {"id":"T1105","name":"Ingress Tool Transfer","tactic":"Command and Control","description":"Transfer of tools or files into an environment.","severity":"medium","detections":1,"incidents":0,"coverage":"partial"},
    {"id":"T1041","name":"Exfiltration Over C2 Channel","tactic":"Exfiltration","description":"Data exfiltration over command and control channels.","severity":"medium","detections":0,"incidents":0,"coverage":"gap"},
]

SAVED_HUNTS = [
    {"id":"hunt-powershell","name":"Suspicious PowerShell","query":"process.name:powershell.exe EncodedCommand","description":"Find encoded PowerShell execution.","technique_id":"T1059.001"},
    {"id":"hunt-lsass","name":"LSASS Access","query":"lsass procdump credential","description":"Find suspicious LSASS access.","technique_id":"T1003.001"},
    {"id":"hunt-cloudtrail","name":"CloudTrail IAM Escalation","query":"cloudtrail iam policy escalation","description":"Find suspicious IAM changes.","technique_id":"T1078"},
    {"id":"hunt-c2","name":"Suspicious C2 Beacon","query":"suricata beacon destination.port:443","description":"Find suspicious outbound beaconing.","technique_id":"T1105"},
]

class HuntRequest(BaseModel):
    query: str = Field(default="", max_length=2000)
    source: str | None = None
    host: str | None = None
    technique_id: str | None = None
    limit: int = Field(default=25, ge=1, le=100)

class IocRequest(BaseModel):
    value: str = Field(..., min_length=2, max_length=500)
    type: str | None = None

class PromoteRequest(BaseModel):
    event_id: str
    reason: str | None = None

def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()

def samples() -> list[dict[str, Any]]:
    return [
        {"id":"hunt-event-powershell-001","timestamp":utc_now(),"source":"sysmon","host":"WIN-WS-047","user":"CORP\\analyst","event_type":"process-start","summary":"Encoded PowerShell execution observed on WIN-WS-047.","technique_id":"T1059.001","tactic":"Execution","severity":"critical","risk_score":94,"fields":{"process.name":"powershell.exe","process.command_line":"powershell.exe -EncodedCommand <redacted>","process.parent.name":"winword.exe"}},
        {"id":"hunt-event-lsass-001","timestamp":utc_now(),"source":"windows","host":"WIN-DC-01","user":"CORP\\svc-backup","event_type":"credential-access","summary":"Suspicious LSASS memory access pattern observed.","technique_id":"T1003.001","tactic":"Credential Access","severity":"critical","risk_score":98,"fields":{"process.name":"procdump.exe","target.process.name":"lsass.exe"}},
        {"id":"hunt-event-cloudtrail-001","timestamp":utc_now(),"source":"cloudtrail","host":"aws-account-prod","user":"iam-user/deploy","event_type":"iam-policy-change","summary":"CloudTrail IAM policy update could indicate privilege escalation.","technique_id":"T1078","tactic":"Defense Evasion","severity":"high","risk_score":81,"fields":{"event.provider":"cloudtrail","event.action":"AttachUserPolicy"}},
        {"id":"hunt-event-c2-001","timestamp":utc_now(),"source":"suricata","host":"WIN-STAGE7-01","user":"unknown","event_type":"network-connection","summary":"Suspicious outbound TLS connection consistent with beaconing.","technique_id":"T1105","tactic":"Command and Control","severity":"high","risk_score":76,"fields":{"source.ip":"10.0.2.88","destination.ip":"185.220.101.47","destination.port":443}},
    ]

def hunt_results(req: HuntRequest) -> list[dict[str, Any]]:
    query = req.query.lower()
    out = []
    for item in samples():
        text = " ".join([str(v) for v in item.values()] + [str(item["fields"])]).lower()
        if req.source and item["source"] != req.source: continue
        if req.host and req.host.lower() not in item["host"].lower(): continue
        if req.technique_id and item["technique_id"] != req.technique_id: continue
        tokens = [t.strip(':*()"') for t in query.split() if t.strip(':*()"')]
        if tokens and not any(t.lower() in text for t in tokens): continue
        out.append(item)
    return out[:req.limit]

def classify_ioc(value: str, explicit: str | None) -> str:
    if explicit: return explicit.lower().strip()
    try:
        ipaddress.ip_address(value.strip()); return "ip"
    except ValueError: pass
    if re.fullmatch(r"[a-fA-F0-9]{32}|[a-fA-F0-9]{40}|[a-fA-F0-9]{64}", value.strip()): return "hash"
    if value.startswith(("http://", "https://")): return "url"
    if "." in value and not any(c.isspace() for c in value): return "domain"
    return "unknown"

def ioc_risk(value: str, ioc_type: str):
    low = value.lower(); score = 15; reasons = []
    if any(x in low for x in ["malware","phish","evil","c2","beacon","tor","suspicious"]):
        score += 50; reasons.append("IOC contains suspicious keyword pattern.")
    if ioc_type == "ip":
        try:
            ip = ipaddress.ip_address(value)
            if ip.is_private: score += 5; reasons.append("Private IP observed; useful for internal pivoting.")
            else: score += 20; reasons.append("Public IP observed; external reputation review recommended.")
        except ValueError: pass
    if ioc_type == "hash": score += 30; reasons.append("File hash should be checked against malware intelligence.")
    if ioc_type == "url": score += 25; reasons.append("URL indicators can represent phishing, delivery, or C2.")
    if ioc_type == "domain": score += 20; reasons.append("Domain indicator should be checked for DNS and related telemetry.")
    score = min(score, 100)
    verdict = "malicious" if score >= 75 else "suspicious" if score >= 45 else "unknown"
    if not reasons: reasons.append("No strong malicious pattern was detected locally.")
    return score, verdict, reasons

@router.get('/health')
async def health():
    return {"status":"healthy","module":"analyst-investigation-tools","capabilities":["threat_hunting","ioc_analysis","mitre_attack_coverage","incident_promotion"]}

@router.get('/hunt/saved')
async def saved_hunts():
    return {"items": SAVED_HUNTS, "total": len(SAVED_HUNTS)}

@router.post('/hunt/search')
async def hunt_search(req: HuntRequest):
    items = hunt_results(req)
    return {"query": req.query, "total": len(items), "items": items, "note":"Stage 11 uses a local investigation engine and synthetic fallback dataset."}

@router.post('/hunt/promote')
async def promote(req: PromoteRequest):
    return {"incident_id": f"incident-{uuid4().hex[:12]}", "event_id": req.event_id, "status":"open", "risk_score":80, "reason": req.reason or "Promoted from threat hunting.", "created_at": utc_now()}

@router.post('/ioc/analyze')
async def analyze_ioc(req: IocRequest):
    ioc_type = classify_ioc(req.value, req.type)
    score, verdict, reasons = ioc_risk(req.value, ioc_type)
    digest = hashlib.sha256(req.value.encode()).hexdigest()[:16]
    related = hunt_results(HuntRequest(query=req.value, limit=5))
    return {"id":f"ioc-{digest}","value":req.value,"type":ioc_type,"verdict":verdict,"risk_score":score,"confidence":65 if verdict != "unknown" else 35,"reasons":reasons,"recommended_actions":["Search historical telemetry for the indicator.","Check related alerts and incidents.","Block only after validating business impact.","Escalate to incident response if related detections exist."],"related_events":related,"checked_at":utc_now()}

@router.get('/mitre/matrix')
async def mitre_matrix():
    by = {t: [] for t in TACTICS}
    for tech in MITRE_TECHNIQUES: by.setdefault(tech['tactic'], []).append(tech)
    return {"tactics":[{"name":t,"techniques":by.get(t, [])} for t in TACTICS], "total_techniques": len(MITRE_TECHNIQUES)}

@router.get('/mitre/coverage')
async def mitre_coverage():
    covered = len([x for x in MITRE_TECHNIQUES if x['coverage']=='covered'])
    partial = len([x for x in MITRE_TECHNIQUES if x['coverage']=='partial'])
    gaps = len([x for x in MITRE_TECHNIQUES if x['coverage']=='gap'])
    return {"covered":covered,"partial":partial,"gaps":gaps,"total":len(MITRE_TECHNIQUES),"coverage_percent":round(covered/len(MITRE_TECHNIQUES)*100),"top_gaps":[x for x in MITRE_TECHNIQUES if x['coverage']=='gap']}

@router.get('/mitre/techniques/{technique_id}')
async def mitre_detail(technique_id: str):
    norm = technique_id.upper()
    for tech in MITRE_TECHNIQUES:
        if tech['id'].upper() == norm:
            return {**tech, "related_hunts":[h for h in SAVED_HUNTS if h['technique_id'].upper()==norm], "recommended_detection_ideas":[f"Create detection logic for {tech['name']} process, network, or identity patterns.", "Map alert output to ECS-like fields.", "Attach MITRE tactic and technique metadata to detections."]}
    return {"id": technique_id, "found": False, "message":"Technique is not in the local Stage 11 dataset yet."}
