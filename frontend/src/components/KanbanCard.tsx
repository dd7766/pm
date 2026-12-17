import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { CardForm } from "@/components/CardForm";
import type { Card } from "@/lib/kanban";

type KanbanCardProps = {
  card: Card;
  columnId: string;
  onDelete: (cardId: string) => void;
  onEdit: (cardId: string, title: string, details: string) => void;
};

export const KanbanCard = ({ card, columnId, onDelete, onEdit }: KanbanCardProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: `card-${card.id}`,
      data: { cardId: card.id, columnId },
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (isEditing) {
    // No drag listeners here, so selecting text does not start a drag.
    return (
      <article
        ref={setNodeRef}
        style={style}
        className="cut-corner border border-[var(--primary-blue)] bg-[var(--panel)] p-3"
        data-testid={`card-${card.id}`}
      >
        <CardForm
          initialTitle={card.title}
          initialDetails={card.details}
          submitLabel="Save"
          onSubmit={(title, details) => {
            onEdit(card.id, title, details);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </article>
    );
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={clsx(
        "cut-corner cursor-grab border border-[var(--stroke)] bg-[var(--panel)] p-3",
        "transition-colors duration-150 hover:border-[var(--lane)] hover:bg-[var(--panel-raised)]",
        isDragging && "opacity-40"
      )}
      {...attributes}
      {...listeners}
      data-testid={`card-${card.id}`}
    >
      <h4 className="break-words pr-2 text-[15px] font-semibold leading-snug text-[var(--ink)]">
        {card.title}
      </h4>
      <p className="mt-1.5 break-words text-[13px] leading-5 text-[var(--muted)]">
        {card.details}
      </p>
      <div className="-mx-2 -mb-1 mt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="cursor-pointer rounded-sm px-2 py-1 text-xs font-semibold text-[var(--link)] transition-colors hover:text-[var(--ink)]"
          aria-label={`Edit ${card.title}`}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(card.id)}
          className="cursor-pointer rounded-sm px-2 py-1 text-xs font-semibold text-[var(--muted)] transition-colors hover:text-[var(--danger)]"
          aria-label={`Delete ${card.title}`}
        >
          Remove
        </button>
      </div>
    </article>
  );
};
