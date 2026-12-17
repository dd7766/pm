# Frontend overview

## Stack
- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4 (via @tailwindcss/postcss)
- Drag-and-drop via @dnd-kit
- Unit testing with Vitest and Testing Library
- E2E testing with Playwright

## Entry points
- App shell: src/app/layout.tsx
- Home route: src/app/page.tsx (renders the Kanban board)
- Global styles: src/app/globals.css

## UI components
- KanbanBoard: src/components/KanbanBoard.tsx
  - Owns board state and loads it from the backend API
  - Handles drag-and-drop, column rename, add/delete cards
  - Uses DndContext + DragOverlay
- KanbanColumn: src/components/KanbanColumn.tsx
  - Droppable column surface
  - Renders column header, cards list, and NewCardForm
- KanbanCard: src/components/KanbanCard.tsx
  - Sortable card
  - Displays title/details with edit and remove buttons
- CardForm: src/components/CardForm.tsx
  - Title/details form shared by NewCardForm and KanbanCard's inline editor
- KanbanCardPreview: src/components/KanbanCardPreview.tsx
  - Visual preview used in drag overlay
- NewCardForm: src/components/NewCardForm.tsx
  - Inline form to add cards (title required, details optional)

## Data model and utilities
- Kanban data types and helpers: src/lib/kanban.ts
  - Types: Card, Column, BoardData
  - moveCard: reorders/moves cards across columns
  - createId: generates random IDs for cards

## API integration
- src/lib/api.ts provides board CRUD and chat API calls.
- Board IDs are prefixed client-side for drag-and-drop stability and stripped for API requests.
- The backend is the source of truth for persisted board and chat state.

## UI features
- src/components/KanbanBoard.tsx owns board state and syncs it with the backend.
- src/components/ChatSidebar.tsx renders chat history and submits chat requests.

## Tests
- Unit tests
  - src/components/KanbanBoard.test.tsx
  - src/lib/kanban.test.ts
- Test setup: src/test/setup.ts
- E2E tests: tests/kanban.spec.ts

## Build and scripts
- Scripts: package.json
  - dev, build, start, lint
  - test:unit, test:e2e, test:all

## Notes
- The frontend is served from the FastAPI backend production build.
- Styling uses CSS variables defined in globals.css to match the shared color scheme.
