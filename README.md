# Project Management MVP

## Local run (Docker)

- Mac: scripts/start-mac.sh
- Linux: scripts/start-linux.sh
- Windows: scripts/start-windows.ps1

The backend will be available at http://localhost:8000

## AI configuration

Set these variables in `.env` for the OpenAI-compatible chat API:

- `OPENAI_API_KEY`
- `OPENAI_BASE_URL` (optional; defaults to `https://api.openai.com/v1`)
- `OPENAI_MODEL` (optional; defaults to `openai/gpt-oss-120b`)
- `OPENAI_TEMPERATURE` (optional; defaults to `0`)

## Stop container

- Mac: scripts/stop-mac.sh
- Linux: scripts/stop-linux.sh
- Windows: scripts/stop-windows.ps1

## Integration tests

Set PM_BASE_URL to the running backend URL (for example http://localhost:8000) before running integration tests.
