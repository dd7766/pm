import type { CSSProperties } from "react";
import clsx from "clsx";
import { useDndContext, useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Card, Column } from "@/lib/kanban";
import { KanbanCard } from "@/components/KanbanCard";
import { NewCardForm } from "@/components/NewCardForm";

type KanbanColumnProps = {
  column: Column;
  cards: Card[];
  color: string;
  onRename: (columnId: string, title: string) => void;
  onAddCard: (columnId: string, title: string, details: string) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
  onEditCard: (cardId: string, title: string, details: string) => void;
};

export const KanbanColumn = ({
  column,
  cards,
  color,
  onRename,
  onAddCard,
  onDeleteCard,
  onEditCard,
}: KanbanColumnProps) => {
  const { over } = useDndContext();
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${column.id}`,
    data: { columnId: column.id },
  });
  const overColumnId = over?.data?.current?.columnId as string | undefined;
  const isColumnOver = isOver || overColumnId === column.id;

  return (
    <section
      ref={setNodeRef}
      style={{ "--lane": color } as CSSProperties}
      className={clsx(
        "flex min-w-0 snap-start flex-col rounded-sm pb-2 outline-offset-[5px] transition-colors",
        isColumnOver && "bg-[var(--panel)] outline-2 outline-[var(--accent-yellow)]"
      )}
      data-testid={`column-${column.id}`}
    >
      <div className="sticky top-0 z-10 bg-[var(--surface)] pb-3">
        <div className="h-[3px] bg-[var(--lane)]" />
        <div className="mt-3 flex items-center gap-2">
          <input
            value={column.title}
            onChange={(event) => onRename(column.id, event.target.value)}
            className="min-w-0 flex-1 text-ellipsis rounded-sm bg-transparent py-1 font-display text-lg font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--panel)] focus:bg-[var(--panel)]"
            aria-label="Column title"
          />
          <span
            className="font-display text-lg font-medium tabular-nums text-[var(--muted)]"
            aria-label={`${cards.length} ${cards.length === 1 ? "card" : "cards"}`}
          >
            {cards.length}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <SortableContext
          id={column.id}
          items={column.cardIds.map((cardId) => `card-${cardId}`)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <KanbanCard
              key={card.id}
              card={card}
              columnId={column.id}
              onDelete={(cardId) => onDeleteCard(column.id, cardId)}
              onEdit={onEditCard}
            />
          ))}
        </SortableContext>
        {cards.length === 0 && (
          <div className="cut-corner border border-dashed border-[var(--stroke-strong)] px-3 py-8 text-center text-sm text-[var(--muted)]">
            Drop a card here
          </div>
        )}
      </div>
      <NewCardForm
        onAdd={(title, details) => onAddCard(column.id, title, details)}
      />
    </section>
  );
};
