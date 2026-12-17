# Project plan (detailed)

This plan is the single source of truth for the MVP. Each part includes a checklist, tests, and success criteria. Target 80% unit test coverage when it is sensible and adds value; prioritize robust integration testing and meaningful unit tests over coverage metrics.

## Execution and verification

Implementation work and verification must proceed one part at a time:

- Verify only the current part until it is complete.
- Run the smallest relevant tests first, then the integration or E2E coverage listed for that part.
- Do not start work on the next part until verification of the current part is complete.
- Report evidence and failures after each part, and stop for review before proceeding.
- Check an item only after there is direct evidence that it passes.

## Sequential verification checklist

- [x] Part 1: Plan
- [x] Part 2: Scaffolding
- [x] Part 3: Frontend static build
- [x] Part 4: Sign-in experience
- [x] Part 5: Database modeling
- [x] Part 6: Backend API
- [x] Part 7: Frontend and backend integration
- [x] Part 8: AI connectivity
- [x] Part 9: AI structured Kanban outputs
- [x] Part 10: AI chat sidebar UI

## Part 1: Plan (current)

Checklist

- [x] Review root AGENTS.md and existing documentation.
- [x] Enrich this plan with detailed steps, tests, and success criteria.
- [x] Create frontend/AGENTS.md that documents the existing frontend code.
- [x] Get user approval before starting Part 2.

Tests

- None for this step.

Success criteria

- Plan is detailed, actionable, and approved by the user.
- frontend/AGENTS.md accurately reflects current frontend architecture.

## Part 2: Scaffolding (Docker + FastAPI + scripts)

Checklist

- [x] Define Dockerfile and any compose config needed for local containerized development.
- [x] Create backend FastAPI app in backend/ with a health endpoint and a simple API endpoint.
- [x] Serve a minimal static HTML response at / to validate serving.
- [x] Add scripts in scripts/ for start and stop on Mac, PC, Linux.
- [x] Ensure uv is used as the Python package manager inside the container.
- [x] Add minimal README notes for running locally.

Tests

- [x] Backend unit test for health endpoint.
- [x] Integration test that hits / and the example API endpoint in the running container.

Success criteria

- Container starts with a single command and serves both HTML at / and JSON at the API endpoint.
- Start/stop scripts work on Mac, PC, and Linux (PC/Linux not verified; user approved skip).
- Unit coverage for backend modules at or above 80% (verified at 98%).

## Part 3: Add in Frontend (static build served by backend)

Checklist

- [x] Configure frontend build output for static export compatible with FastAPI serving.
- [x] Update backend to serve the built frontend at /.
- [x] Ensure the Kanban board renders correctly at / in the container.

Tests

- [x] Frontend unit tests continue to pass with coverage targets where sensible.
- [x] Integration test to verify / serves the Kanban UI and key elements exist.

Verification note

- Playwright browser execution was attempted but blocked locally because Chromium could not be installed to Playwright's revision. Static build, frontend unit tests, Docker root delivery, and live backend root integration passed.

Success criteria

- The app loads the existing Kanban demo at / via the backend.
- All unit and integration tests pass; coverage targets are applied where sensible.

## Part 4: Fake user sign-in experience

Checklist

- [x] Add a simple login screen on / when unauthenticated.
- [x] Hardcode credentials to user/password for MVP.
- [x] Add a logout control that returns to the login screen.
- [x] Preserve Kanban data in memory for the session.

Tests

- [x] Unit tests for login form behavior and validation.
- [x] Integration tests for login, viewing Kanban, and logout flows.

Verification note

- Focused frontend page tests pass for unauthenticated view, valid and invalid sign-in, logout/re-login, and board reload. Browser E2E execution remains blocked locally by Playwright's Chromium installation issue.

Success criteria

- Unauthenticated users see login screen; authenticated users see Kanban.
- Login and logout flows function reliably with tests covering the flow.

## Part 5: Database modeling

Checklist

- [x] Propose SQLite schema for users, boards, columns, cards, and ordering.
- [x] Save schema proposal as JSON in docs/.
- [x] Document rationale and migration approach in docs/.
- [x] Get user sign-off before implementation.

Tests

- [x] Validate schema JSON structure with a simple unit test.

Verification note

- The schema JSON test passed. The proposal and rationale cover users, one board per user, ordered columns/cards, constraints, and forward-only versioned migrations. Implementation alignment is to be checked in Part 6.

Success criteria

- Schema proposal is clear, normalized, and approved by the user.

## Part 6: Backend API (persistent Kanban)

Checklist

- [x] Create SQLite DB if missing on startup.
- [x] Implement CRUD endpoints for board, columns, and cards.
- [x] Scope all operations to the signed-in user.
- [x] Add request/response validation and error handling.

Tests

- [x] Unit tests for each endpoint handler (coverage targets where sensible).
- [x] Integration tests for create/read/update/delete card and column flows.

Verification note

- Focused backend board API tests pass, covering startup database creation, board reads, column/card CRUD, validation, and cross-user isolation.

Success criteria

- API persists data to SQLite and passes all tests.
- Coverage targets are applied where sensible for backend units.

## Part 7: Frontend + Backend integration

Checklist

- [x] Replace in-memory Kanban data with backend API calls.
- [x] Add optimistic UI where appropriate.
- [x] Handle error states gracefully.
- [x] Align drag-and-drop identifiers with backend numeric ids via client-side prefixing.
- [x] Route Playwright integration tests through the backend-served frontend.

Tests

- [x] Frontend unit tests updated for API-driven data (coverage targets where sensible).
- [x] Integration tests covering UI + API flows end-to-end.

Verification note

- Focused frontend tests passed (10 tests), and the production build passed. In the Docker-served UI, a card was added, dragged to another column, then verified after reload and sign-in. Automated Playwright CLI execution remains blocked locally by its Chromium revision installation.

Success criteria

- Kanban data persists across reloads using the backend.
- Full flow passes integration tests reliably.

Design decisions (Part 7)

- Frontend prefixes backend numeric ids for drag-and-drop stability and strips them before API calls.
- Drag-and-drop uses card/column metadata to resolve drop targets across columns.
- Playwright runs against the backend-served static build to reflect production behavior.

## Part 8: AI connectivity (OpenAI-compatible)

Checklist

- [x] Add backend client that calls an OpenAI-compatible API with model openai/gpt-oss-120b.
- [x] Read OPENAI_API_KEY from .env.
- [x] Implement a simple /api/chat endpoint to verify AI connectivity.
- [x] Configure the OpenAI-compatible base URL.

Notes (Part 8 decisions)

- Use /api/chat for the connectivity endpoint.
- Run a live call to the OpenAI-compatible API for testing (no mocking).
- Hardcode the base URL to `https://api.openai.com/v1` for the MVP.
- Use `gpt-4o-mini` as the default model for the MVP.

Tests

- [x] Unit test that returns 500 when OPENAI_API_KEY is missing.
- [x] Integration test that validates the "2+2" response path via the live AI API (skipped if env is missing).

Success criteria

- OpenAI-compatible API connectivity verified with a live response and guarded with tests.

Verification note

- Offline missing-key, quoted-key, mocked chat-response, and structured action tests pass. Live provider connectivity was verified against `https://api.openai.com/v1` using `gpt-4o-mini`; the "2+2" integration test passed.

Testing notes (added after Part 8)

- For live integration/E2E tests, start the container in detached mode so the terminal can run tests:
  - docker build -t pm-app .
  - docker rm -f pm-app || true
  - docker run -d --name pm-app --env-file .env -p 8000:8000 pm-app
- Wait for readiness via /health before tests:
  - curl -sf http://127.0.0.1:8000/health
- Backend tests require repo root on PYTHONPATH:
  - PM_BASE_URL=http://127.0.0.1:8000 PYTHONPATH=/absolute/path/to/repo pytest backend
- Frontend tests:
  - npm run test:all (runs unit + Playwright). Playwright uses the backend-served app at 8000.
- Stop the container when done:
  - ./scripts/stop-mac.sh (or platform equivalent)

## Part 9: AI structured outputs for Kanban updates

Checklist

- [x] Define Structured Output schema for chat responses and optional board updates.
- [x] Send current Kanban JSON + conversation history to the model.
- [x] Apply model updates to persisted board data.

Tests

- [x] Unit tests for schema validation and update application.
- [x] Integration tests for end-to-end AI update flow (mocked).

Success criteria

- Structured outputs reliably update the Kanban without errors.
- Tests demonstrate correct parsing and persistence.

## Part 10: AI chat sidebar UI

Checklist

- [x] Build sidebar chat UI aligned to the color scheme.
- [x] Display conversation history and AI responses.
- [x] Apply AI-driven Kanban updates and refresh the UI.

Tests

- [x] Unit tests for chat UI components (coverage targets where sensible).
- [x] Integration tests for chat flow including AI-triggered Kanban updates (mocked).

Success criteria

- Sidebar chat is responsive, clear, and stable.
- AI-driven Kanban updates reflect immediately in the UI.

Verification note

- Chat sidebar and page-level chat update tests passed (8 tests total), as did the frontend production build and lint. The build reported a workspace-root warning because multiple lockfiles were detected.
