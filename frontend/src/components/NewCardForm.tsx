import { useState } from "react";
import { CardForm } from "@/components/CardForm";

type NewCardFormProps = {
  onAdd: (title: string, details: string) => void;
};

export const NewCardForm = ({ onAdd }: NewCardFormProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mt-3">
      {isOpen ? (
        <CardForm
          submitLabel="Add card"
          onSubmit={(title, details) => {
            onAdd(title, details);
            setIsOpen(false);
          }}
          onCancel={() => setIsOpen(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full cursor-pointer rounded-sm border border-dashed border-[var(--stroke-strong)] px-3 py-2 text-[13px] font-semibold text-[var(--link)] transition-colors hover:border-[var(--primary-blue)] hover:bg-[var(--panel)]"
        >
          Add a card
        </button>
      )}
    </div>
  );
};
