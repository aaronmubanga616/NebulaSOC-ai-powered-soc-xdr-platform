FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements*.txt ./

RUN python -m pip install --upgrade pip setuptools wheel \
    && pip install fastapi uvicorn[standard] python-dotenv pydantic pydantic-settings \
    && if [ -f requirements.txt ]; then pip install -r requirements.txt; fi \
    && if [ -f requirements-stage6.txt ]; then pip install -r requirements-stage6.txt; fi \
    && if [ -f requirements-production.txt ]; then pip install -r requirements-production.txt; fi

COPY app ./app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=5 \
  CMD curl -fsS http://127.0.0.1:8000/health || curl -fsS http://127.0.0.1:8000/api/v1/security/health || exit 1

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
