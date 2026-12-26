# syntax=docker/dockerfile:1
FROM python:3.13-slim AS dependencies
WORKDIR /build
RUN python -m venv /venv
ENV PATH=/venv/bin:$PATH
# Only pyproject.toml is copied here, so code changes do not reinstall the packages.
COPY pyproject.toml ./
RUN python -c "import tomllib; print(*tomllib.load(open('pyproject.toml', 'rb'))['project']['dependencies'], sep='\n')" > requirements.txt
RUN --mount=type=cache,target=/root/.cache/pip pip install --disable-pip-version-check -r requirements.txt

FROM python:3.13-slim
ENV PATH=/venv/bin:$PATH PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN useradd --system --uid 10001 --no-create-home fiveplate
WORKDIR /app
COPY --from=dependencies /venv /venv
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh
COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app
USER fiveplate
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=5s --start-period=90s --start-interval=2s --retries=4 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4)"]
ENTRYPOINT ["docker-entrypoint.sh"]
# Keep one worker: the rate limiter counts requests in this process.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-server-header"]
