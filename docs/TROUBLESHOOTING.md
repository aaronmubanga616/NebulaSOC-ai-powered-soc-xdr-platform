# NebulaSOC Troubleshooting

## 502 Bad Gateway

Usually means Nginx is running but backend or frontend is down.

Check:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production ps
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 backend
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 frontend
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 nginx
```

## Backend restarting

Check backend logs:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 backend
```

Common causes:

```text
missing Python package
bad environment variable
router import error
database connection error
```

## Frontend unhealthy

Check frontend logs:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 frontend
```

Common causes:

```text
Next.js build failed
wrong route used in healthcheck
missing environment variable
```

## Port already allocated

Another container or local process is using the same port.

Check Docker containers:

```powershell
docker ps
```

Stop the old stack:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production down --remove-orphans
```

## Nginx config error

Check logs:

```powershell
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 nginx
```

If you see a strange error on line 1, rewrite the config as UTF-8 without BOM.

## API says Not Found

The frontend path and backend path may not match.

Check Swagger:

```text
http://localhost:8081/docs
```

Then confirm the frontend API file is calling the same route.

## Docker data services unavailable in the UI

The backend image may be missing client libraries.

Examples:

```text
SQLAlchemy
asyncpg
redis
opensearch-py
qdrant-client
```

Add missing packages to backend requirements and rebuild backend.

## AI provider offline

Check:

```text
Ollama is running
OLLAMA_BASE_URL is correct
OLLAMA_MODEL matches an installed model
cloud API key is present
cloud model name is correct
```

Run your AI provider test script if available.
