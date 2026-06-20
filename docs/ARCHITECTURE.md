# NebulaSOC Architecture

## High-Level Architecture

```text
Browser
  |
  v
Nginx Gateway
  |
  +-- Next.js Frontend
  |
  +-- FastAPI Backend
        |
        +-- PostgreSQL
        +-- Redis
        +-- OpenSearch
        +-- Qdrant
        +-- Redpanda
        +-- Ollama / Cloud AI Provider
```

## Frontend Layer

The frontend provides the SOC analyst interface.

Main pages:

```text
/login
/dashboard
/security
/incidents
/hunting
/ioc
/mitre
/assistant
/attack-graph
/detection
/ingestion
/storage
/realtime
/ops
```

## Backend Layer

The backend provides API routes for:

```text
authentication
alerts
metrics
incidents
detections
ingestion
storage
AI analyst
realtime operations
investigation tools
operations checks
```

## Storage Layer

### PostgreSQL

Stores structured data such as incidents, alerts, and future case-management
data.

### Redis

Supports caching and realtime operations.

### OpenSearch

Supports searchable telemetry and investigation workflows.

### Qdrant

Supports vector storage for retrieval-based AI investigation.

### Redpanda

Provides Kafka-compatible streaming for event pipeline architecture.

## Gateway Layer

Nginx exposes the platform through one public local URL:

```text
http://localhost:8081
```

Nginx routes:

```text
frontend pages -> frontend container
/api/v1/*      -> backend container
/docs          -> backend Swagger docs
/health        -> backend health endpoint
```

## AI Layer

The AI Analyst supports:

```text
local Ollama models
cloud provider fallback
telemetry/detection context
investigation recommendations
```

## Deployment

The production-like deployment is handled through Docker Compose:

```text
infra/docker/docker-compose.prod.yml
```
