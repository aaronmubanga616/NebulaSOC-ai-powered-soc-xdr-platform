# NebulaSOC Deployment Guide

## Local Production-like Deployment

Start Docker Desktop.

From the project root:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d
```

Open:

```text
http://localhost:8081
```

## Stop

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production down
```

## Rebuild

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d --build
```

## Rebuild only backend

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production build backend
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d backend nginx
```

## Rebuild only frontend

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production build frontend
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d frontend nginx
```

## Check status

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production ps
```

## Logs

Backend:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f backend
```

Frontend:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f frontend
```

Nginx:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f nginx
```

All logs:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f
```

## Smoke test

```powershell
.\SMOKE_TEST_PROD.ps1
```
