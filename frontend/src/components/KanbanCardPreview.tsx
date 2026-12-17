import type { Card } from "@/lib/kanban";

type KanbanCardPreviewProps = {
  card: Card;
};

export const KanbanCardPreview = ({ card }: KanbanCardPreviewProps) => (
  <article className="cut-corner cursor-grabbing border border-[var(--accent-yellow)] bg-[var(--panel-raised)] p-3 shadow-[0_20px_40px_rgba(0,0,0,0.5)]">
    <h4 className="break-words pr-2 text-[15px] font-semibold leading-snug text-[var(--ink)]">
      {card.title}
    </h4>
    <p className="mt-1.5 break-words text-[13px] leading-5 text-[var(--muted)]">
      {card.details}
    </p>
  </article>
);
