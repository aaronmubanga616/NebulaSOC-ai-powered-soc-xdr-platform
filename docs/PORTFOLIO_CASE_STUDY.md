# NebulaSOC Portfolio Case Study

## Project Title

NebulaSOC — AI-Powered SOC/XDR Platform

## Problem

Modern SOC teams deal with high volumes of telemetry, alerts, detections, and
incident data. Analysts need a platform that can collect events, normalize them,
detect suspicious behavior, map activity to MITRE ATT&CK, correlate incidents,
and assist investigations with AI.

NebulaSOC was built to simulate and demonstrate these workflows in a complete
full-stack platform.

## Solution

NebulaSOC provides an end-to-end SOC/XDR workflow:

```text
Telemetry -> Normalization -> Detection -> Incidents -> MITRE Mapping -> AI Analysis -> Operations
```

The platform includes:

- telemetry ingestion
- Sigma-style detection rules
- incident correlation
- ATT&CK matrix and attack graph
- real-time WebSocket alerting
- IOC analysis
- threat hunting
- AI analyst support
- production Docker deployment
- operational health checks

## Architecture

```text
Frontend: Next.js + TypeScript + Tailwind CSS
Backend: FastAPI + Python
Gateway: Nginx
Databases: PostgreSQL, Redis, OpenSearch, Qdrant
Streaming: Redpanda
AI: Ollama + cloud provider fallback
Deployment: Docker Compose
```

## Key Technical Decisions

### Docker Compose

Docker Compose was used to make the project easy to run as a full production-like
stack. It removes the need to manually start the frontend, backend, and storage
services one by one.

### Nginx Gateway

Nginx acts as the single entry point for the app. It routes frontend pages,
backend API calls, Swagger docs, and health checks through one port.

### FastAPI Backend

FastAPI was selected because it is fast, typed, and automatically generates
Swagger documentation.

### Next.js Frontend

Next.js was used for a modern, responsive analyst dashboard with reusable pages
and components.

### OpenSearch and Qdrant

OpenSearch supports event search and investigation workflows. Qdrant supports
vector storage for AI-assisted retrieval.

### Redpanda

Redpanda provides Kafka-compatible streaming for event pipeline architecture.

## Most Important Features

1. Telemetry ingestion and normalization
2. Detection engineering with MITRE mappings
3. Incident correlation
4. AI Analyst page
5. Real-time SOC operations
6. Threat hunting
7. IOC Explorer
8. MITRE ATT&CK Center
9. Data Storage Fabric
10. Operations Console

## Challenges Solved

- API route mismatch between frontend and backend
- Docker container port conflicts
- Nginx reverse proxy configuration
- Backend dependency issues inside Docker images
- Qdrant healthcheck problems
- Frontend production routing
- WebSocket and realtime UI issues
- Mobile/sidebar layout cleanup
- AI provider configuration with Ollama and Gemini

## What This Project Demonstrates

- Full-stack engineering
- Cybersecurity engineering
- SOC/XDR workflow understanding
- Docker deployment
- API design
- Frontend dashboard design
- Detection engineering
- MITRE ATT&CK knowledge
- Incident response workflow
- AI-assisted security analysis
- Debugging complex systems

## Future Improvements

- Real endpoint telemetry collection
- Authentication roles and permissions
- Audit logging
- Cloud deployment
- CI/CD pipeline
- More Sigma rule support
- Real threat intelligence enrichment
- More advanced graph visualization
- Case management workflow
- Multi-tenant organization support
