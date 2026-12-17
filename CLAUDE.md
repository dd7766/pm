# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Project Management MVP web app with a Kanban board and AI chat assistant. Users sign in, view/manage a Kanban board with drag-and-drop, and interact with an AI that can create/edit/move cards.

**Stack:** Next.js 16 frontend (React 19, TypeScript, Tailwind v4, @dnd-kit) + Python FastAPI backend + SQLite database, all packaged in Docker. AI via the OpenAI API (`https://api.openai.com/v1`, hardcoded in `config.py`), default model `gpt-4o-mini`. `AGENTS.md` still names `openai/gpt-oss-120b`; the code and PLAN.md Part 8 supersede it.

**MVP constraints:** Hardcoded login (`user`/`password`), one board per user, local Docker deployment only.

## Commands

### Running the app (Docker)
```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```
Backend available at http://localhost:8000. Start scripts rebuild the image and run in the foreground. They need a root `.env` with `OPENAI_API_KEY` (optional: `OPENAI_MODEL`, `OPENAI_TEMPERATURE`). No volume is mounted, so each start recreates the container with a fresh database.

### Frontend (from `frontend/` directory)
```bash
npm run dev           # Dev server
npm run build         # Build static export
npm run lint          # ESLint
npm run test:unit     # Vitest unit tests
npm run test:e2e      # Playwright E2E tests
npm run test:all      # All tests
npx vitest run src/lib/kanban.test.ts   # Single unit test file
npx vitest run -t "renames a column"    # Single unit test by name
```
Playwright tests the backend-served static build on port 8000, not the dev server. Start the app first; the config reuses a running server.

The backend has no CORS setup and Next has no proxy, so `npm run dev` on its own cannot reach the API. To see UI changes against the real backend, run `npm run build` and serve with uvicorn (below), or use Docker.

### Backend (from `backend/` directory)
Use `python -m pytest`, not bare `pytest`: tests import `app.*`, which needs `backend/` on the path. The local virtualenv is `.venv` at the repo root.
```bash
python -m pytest                           # Run all tests (live tests skip without PM_BASE_URL)
python -m pytest tests/test_main.py        # Single test file
python -m pytest -k "test_name"            # Single test by name
PM_BASE_URL=http://localhost:8000 python -m pytest tests/test_integration.py  # Against a running server; calls the real AI API if a key is set
uvicorn app.main:app --reload              # Run without Docker; serves frontend/out if built
```

## Architecture

FastAPI serves both the API and the Next.js static export (`output: "export"`, so no Next server features such as API routes or server actions).

**Frontend (`frontend/src/`):**
- `app/page.tsx` owns board, auth and chat state and makes all API calls. `KanbanBoard` and `ChatSidebar` receive data and callbacks as props.
- `KanbanBoard.tsx` handles drag-and-drop and applies renames, moves and deletes optimistically through `onBoardChange`; `page.tsx` then persists them, refetching on failure (and after successful card changes).
- `lib/api.ts` is the API client; `lib/kanban.ts` holds the board types, ID helpers and `moveCard` logic.

**Backend (`backend/app/`):**
- `main.py` only wires the app together. Routes are in `routes/` (`board.py`, `chat.py`, `static.py`), request/response/action models in `models.py`, schema and queries in `database.py` (raw `sqlite3`, no ORM), env config and seed data in `config.py`.
- `static.py` has a catch-all GET route, so `static_router` must stay registered last.
- Auth is client-side only: the login check lives in `page.tsx`, and the backend trusts the `X-User` header (default `user`). Users and their seeded board are created on first request.
- Queries must be scoped to the user's board. After any insert, move or delete, call `resequence_positions` to keep `position` contiguous. Foreign keys are not enforced (no PRAGMA), so delete child rows explicitly.
- `init_db` only does `CREATE TABLE IF NOT EXISTS`; there is no migration mechanism.
- Tests isolate the database by setting `PM_DB_PATH` to a temp file and calling `init_db()`.

**AI chat flow:** `POST /api/chat` sends the full board JSON and client-supplied history to the model, parses the `{reply, actions}` reply, applies the actions, and returns the refreshed board, which the UI swaps in. The JSON shape is requested by prompt only, not by API-enforced structured outputs. Adding an action type means updating the models in `models.py`, the prompt in `build_structured_messages` and the handler in `apply_actions` (both in `ai.py`), and the `ChatAction` type in `lib/api.ts`. Card ordering logic is duplicated between `apply_actions` and `routes/board.py`; keep them in step.

**ID Prefixing:** Frontend prefixes IDs with `col-` and `card-` for drag-and-drop stability, strips them for API calls.

## Color Scheme
Use the CSS variables in `frontend/src/app/globals.css` (e.g. `var(--primary-blue)`).
- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (base hue for the dark surfaces)

The UI is dark. Use `--surface`/`--panel`/`--panel-raised` for backgrounds, `--ink`/`--muted`/`--link` for text, and the `.btn`, `.btn-primary`, `.field` and `.cut-corner` classes. Column colors come from `laneColor` in `lib/kanban.ts`.

## Development Guidelines

- Keep it simple. No over-engineering or unnecessary defensive programming.
- No emojis, ever. Keep the README minimal.
- Identify root cause before fixing issues. Prove with evidence, then fix.
- Work incrementally with small steps. Validate each increment.
- Use latest library APIs.
- Use `uv` as Python package manager in Docker.
- Planning docs are in `docs/` - review `docs/PLAN.md` for context.


## DETAILED PLAN

@docs/PLAN.md

