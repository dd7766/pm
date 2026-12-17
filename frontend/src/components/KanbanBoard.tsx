"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  pointerWithin,
  rectIntersection,
  MeasuringStrategy,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { createId, laneColor, moveCard, type BoardData, type Column } from "@/lib/kanban";

type KanbanBoardProps = {
  board: BoardData;
  onBoardChange: React.Dispatch<React.SetStateAction<BoardData>>;
  onLogout?: () => void;
  onRenameColumn?: (columnId: string, title: string) => void;
  onAddCard?: (columnId: string, title: string, details: string) => void;
  onDeleteCard?: (columnId: string, cardId: string) => void;
  onEditCard?: (cardId: string, title: string, details: string) => void;
  onMoveCard?: (activeId: string, overId: string, nextColumns: Column[]) => void;
  sidebar?: ReactNode;
};

export const KanbanBoard = ({
  board,
  onBoardChange,
  onLogout,
  onRenameColumn,
  onAddCard,
  onDeleteCard,
  onEditCard,
  onMoveCard,
  sidebar,
}: KanbanBoardProps) => {
  const setBoard = onBoardChange;
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const cardsById = useMemo(() => board.cards, [board.cards]);
  const lastOverId = useRef<string | null>(null);

  const collisionDetection: CollisionDetection = useMemo(
    () => (args) => {
      const filtered = {
        ...args,
        droppableContainers: args.droppableContainers.filter(
          (container) => container.id !== args.active.id
        ),
      };
      const pointerCollisions = pointerWithin(filtered);
      if (pointerCollisions.length > 0) {
        return pointerCollisions;
      }
      const intersections = rectIntersection(filtered);
      if (intersections.length > 0) {
        return intersections;
      }
      return closestCorners(filtered);
    },
    []
  );

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = event.active.data.current?.cardId as string | undefined;
    if (!activeId) {
      return;
    }
    setActiveCardId(activeId);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);

    const activeId = active.data.current?.cardId as string | undefined;
    const activeColumnId = active.data.current?.columnId as string | undefined;
    const overIdFromData = over?.data.current?.cardId as string | undefined;
    const overColumnFromData = over?.data.current?.columnId as string | undefined;
    const isCrossColumn =
      activeColumnId && overColumnFromData && activeColumnId !== overColumnFromData;
    const resolvedOverId =
      (overIdFromData && overIdFromData !== activeId && !isCrossColumn
        ? overIdFromData
        : undefined) ??
      overColumnFromData ??
      lastOverId.current;
    if (!activeId || !resolvedOverId || activeId === resolvedOverId) {
      lastOverId.current = null;
      return;
    }

    const overId = resolvedOverId;

    setBoard((prev) => {
      const nextColumns = moveCard(prev.columns, activeId, overId);
      onMoveCard?.(activeId, overId, nextColumns);
      return {
        ...prev,
        columns: nextColumns,
      };
    });

    lastOverId.current = null;
  };

  const handleDragOver = (event: { active: DragEndEvent["active"]; over: DragEndEvent["over"] }) => {
    if (event.over) {
      const activeColumnId = event.active.data.current?.columnId as string | undefined;
      const overCardId = event.over.data.current?.cardId as string | undefined;
      const overColumnId = event.over.data.current?.columnId as string | undefined;
      if (activeColumnId && overColumnId && activeColumnId !== overColumnId) {
        lastOverId.current = overColumnId;
        return;
      }
      lastOverId.current = overCardId ?? overColumnId ?? null;
    }
  };

  const handleRenameColumn = (columnId: string, title: string) => {
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    }));
    onRenameColumn?.(columnId, title);
  };

  const handleAddCard = (columnId: string, title: string, details: string) => {
    if (onAddCard) {
      onAddCard(columnId, title, details);
      return;
    }
    const id = createId("card");
    setBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [id]: { id, title, details: details || "No details yet." },
      },
      columns: prev.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: [...column.cardIds, id] }
          : column
      ),
    }));
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    setBoard((prev) => {
      return {
        ...prev,
        cards: Object.fromEntries(
          Object.entries(prev.cards).filter(([id]) => id !== cardId)
        ),
        columns: prev.columns.map((column) =>
          column.id === columnId
            ? {
              ...column,
              cardIds: column.cardIds.filter((id) => id !== cardId),
            }
            : column
        ),
      };
    });
    onDeleteCard?.(columnId, cardId);
  };

  const handleEditCard = (cardId: string, title: string, details: string) => {
    setBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [cardId]: { ...prev.cards[cardId], title, details },
      },
    }));
    onEditCard?.(cardId, title, details);
  };

  const activeCard = activeCardId ? cardsById[activeCardId] : null;

  const laneColors = board.columns.map((_, index) =>
    laneColor(index, board.columns.length)
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-3 sm:gap-x-8 border-b border-[var(--stroke)] px-4 py-3 lg:px-5">
        <h1 className="font-display text-xl font-semibold text-[var(--ink)]">
          Kanban Studio
        </h1>
        <div
          role="img"
          aria-label={`Cards per column: ${board.columns
            .map((column) => `${column.title} ${column.cardIds.length}`)
            .join(", ")}`}
          className="order-last flex h-1.5 w-full gap-1 sm:order-none sm:w-auto sm:flex-1"
        >
          {board.columns.map((column, index) => (
            <div
              key={column.id}
              title={`${column.title}: ${column.cardIds.length}`}
              className="min-w-1.5 basis-0 transition-[flex-grow] duration-300"
              style={{
                flexGrow: column.cardIds.length,
                background: laneColors[index],
                opacity: column.cardIds.length ? 1 : 0.3,
              }}
            />
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {sidebar ? (
            <button
              type="button"
              onClick={() => setIsSidebarOpen((open) => !open)}
              aria-expanded={isSidebarOpen}
              aria-controls="assistant-panel"
              className="btn"
            >
              {isSidebarOpen ? "Hide assistant" : "Show assistant"}
            </button>
          ) : null}
          {onLogout ? (
            <button type="button" onClick={onLogout} className="btn">
              Log out
            </button>
          ) : null}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <DndContext
          sensors={sensors}
          measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <main
            className={clsx(
              "min-w-0 flex-1 overflow-auto px-4 pb-4 lg:px-5",
              !activeCardId && "snap-x scroll-px-4 lg:snap-none"
            )}
          >
            <div className="grid min-h-full auto-cols-[minmax(260px,1fr)] grid-flow-col gap-4 pt-4 lg:auto-cols-[minmax(200px,1fr)]">
              {board.columns.map((column, index) => (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  cards={column.cardIds.map((cardId) => board.cards[cardId])}
                  color={laneColors[index]}
                  onRename={handleRenameColumn}
                  onAddCard={handleAddCard}
                  onDeleteCard={handleDeleteCard}
                  onEditCard={handleEditCard}
                />
              ))}
            </div>
          </main>
          <DragOverlay>
            {activeCard ? <KanbanCardPreview card={activeCard} /> : null}
          </DragOverlay>
        </DndContext>
        {sidebar ? (
          // Hidden rather than unmounted, so a half-typed message survives.
          <div
            id="assistant-panel"
            className={clsx(
              "h-[480px] shrink-0 border-t border-[var(--stroke)] lg:h-auto lg:w-[300px] lg:border-l lg:border-t-0 2xl:w-[360px]",
              !isSidebarOpen && "hidden"
            )}
          >
            {sidebar}
          </div>
        ) : null}
      </div>
    </div>
  );
};
