# NebulaSOC — AI-Powered SOC/XDR Platform

NebulaSOC is a production-like AI Security Operations Center and XDR platform for
telemetry ingestion, detection engineering, incident correlation, MITRE ATT&CK
mapping, IOC analysis, threat hunting, real-time SOC operations, and AI-assisted
investigation.

This project was built by Aaron .M as a production-grade cybersecurity engineering
project, combining full-stack software development, SOC workflows, AI-assisted
analysis, and production Docker deployment.

---

## Core Features

### SOC Dashboard

- Security metrics and alert overview
- Backend connectivity checks
- Real-time operational view of the platform

### Telemetry Ingestion

- Raw telemetry simulator
- ECS-style normalization
- Sample event types for Sysmon, Suricata, CloudTrail, and Zeek
- Automatic detection evaluation after ingestion

### Detection Engineering

- Sigma-style rule engine
- Event evaluation lab
- MITRE ATT&CK mappings
- Detection result generation

### Incident Response

- Correlated incidents grouped by host, user, source IP, technique, and tactic
- Incident risk scoring
- Incident status updates
- ATT&CK tactic path view

### Attack Graph

- Visual attack-chain reconstruction
- Technique and tactic path mapping
- Incident-driven graph generation

### AI Analyst

- Hybrid local/cloud AI investigation workflow
- Ollama local model support
- Gemini/cloud provider support
- Retrieval from stored telemetry and detection context

### Data Storage Fabric

- PostgreSQL
- Redis
- OpenSearch
- Qdrant
- Redpanda
- Local fallback support

### Threat Hunting

- Saved hunt queries
- Hunt result search
- Promote findings into incidents

### IOC Explorer

- IP/domain/URL/hash analysis
- IOC risk scoring
- Recommended response actions
- Related event matching

### MITRE ATT&CK Center

- ATT&CK matrix view
- Coverage summary
- Technique detail panel
- Related hunts and detection ideas

### Real-time Operations

- WebSocket-powered alert stream
- Live event feed
- Alert triage workflow
- Demo realtime alert generator

### Operations Console

- Runtime health
- Deep service checks
- Release metadata
- Enabled feature view
- Production runbook

---

## Tech Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Lucide React icons

### Backend

- FastAPI
- Python
- Pydantic
- Uvicorn

### Storage and Infrastructure

- Docker Compose
- Nginx
- PostgreSQL
- Redis
- OpenSearch
- Qdrant
- Redpanda

### AI

- Ollama local models
- Gemini/cloud LLM support
- Hybrid provider fallback design

---

## Production-like Docker Architecture

```text
User Browser
    |
    v
Nginx Gateway :8081
    |
    +--> Next.js Frontend :3000
    |
    +--> FastAPI Backend :8000
              |
              +--> PostgreSQL
              +--> Redis
              +--> OpenSearch
              +--> Qdrant
              +--> Redpanda
              +--> Ollama / Cloud AI Provider
```

---

## Start the Full Platform

Open Docker Desktop first, then run from the project root:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d
```

Open:

```text
http://localhost:8081
```

API docs:

```text
http://localhost:8081/docs
```

Operations console:

```text
http://localhost:8081/ops
```

---

## Stop the Platform

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production down
```

---

## Rebuild After Code Changes

Backend and frontend:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production build backend frontend
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d backend frontend nginx
```

Everything:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d --build
```

---

## Health Checks

```powershell
.\CHECK_PROD.ps1
.\SMOKE_TEST_PROD.ps1
.\TEST_STAGE12_OPERATIONS.ps1
```

Useful endpoints:

```text
GET /health
GET /api/v1/ops/status
GET /api/v1/ops/health/deep
GET /api/v1/storage/health
GET /api/v1/realtime/health
GET /api/v1/investigation/health
```

---

## Screenshots to Add

Create a `docs/screenshots` folder and add screenshots of:

```text
login page
dashboard
telemetry ingestion
detection engineering
incidents
attack graph
AI analyst
data storage
real-time ops
threat hunting
IOC explorer
MITRE ATT&CK center
operations console
Docker Desktop containers
Swagger docs
```

Then link them in this README under a "Screenshots" section.

---

## Resume Summary

```text
Built NebulaSOC, an AI-powered SOC/XDR platform using Next.js, FastAPI, Docker
Compose, PostgreSQL, Redis, OpenSearch, Qdrant, Redpanda, Sigma-style detection
logic, MITRE ATT&CK mapping, real-time alert streaming, incident correlation,
IOC analysis, threat hunting, and hybrid local/cloud AI investigation.
```

---

## Project Status

NebulaSOC currently supports local production-like deployment through Docker
Compose. The next major step is optional cloud deployment, CI/CD automation, and
adding live integrations such as real endpoint telemetry, SIEM data sources, or
cloud security logs.
