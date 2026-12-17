"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ChatMessage } from "@/lib/api";

const initialFormState = { message: "" };

const SUGGESTIONS = [
  "Summarize what is in progress",
  "Add a card to Backlog for release notes",
  "Move everything in Review to Done",
];

type ChatSidebarProps = {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  isSending?: boolean;
  error?: string | null;
};

export const ChatSidebar = ({
  messages,
  onSend,
  isSending = false,
  error,
}: ChatSidebarProps) => {
  const [formState, setFormState] = useState(initialFormState);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = formState.message.trim();
    if (!trimmed || isSending) {
      return;
    }
    onSend(trimmed);
    setFormState(initialFormState);
  };

  return (
    <aside className="flex h-full flex-col bg-[var(--panel)] p-4">
      <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
        Assistant
      </h2>

      <div
        ref={logRef}
        role="log"
        aria-label="Conversation"
        className="-mx-4 mt-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4"
      >
        {messages.length === 0 ? (
          <>
            <p className="text-sm leading-6 text-[var(--muted)]">
              Ask the assistant to create, move, or update cards.
            </p>
            <div className="flex flex-col gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setFormState({ message: suggestion })}
                  className="cursor-pointer rounded-sm border border-[var(--stroke)] px-3 py-2 text-left text-[13px] leading-5 text-[var(--link)] transition-colors hover:border-[var(--primary-blue)] hover:bg-[var(--panel-raised)]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={
                message.role === "user"
                  ? "cut-corner ml-6 self-end border border-[var(--primary-blue)] bg-[var(--panel-raised)] px-3 py-2"
                  : "self-start"
              }
            >
              <p className="text-xs font-semibold text-[var(--muted)]">
                {message.role === "user" ? "You" : "Assistant"}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--ink)] [overflow-wrap:anywhere]">
                {message.content}
              </p>
            </div>
          ))
        )}
        {isSending ? (
          <p className="animate-pulse text-sm text-[var(--link)]">Working on it...</p>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2">
        <textarea
          value={formState.message}
          onChange={(event) => setFormState({ message: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask the assistant"
          rows={3}
          className="field resize-none"
          aria-label="Chat message"
        />
        <button type="submit" disabled={isSending} className="btn btn-primary">
          {isSending ? "Sending" : "Send"}
        </button>
      </form>
    </aside>
  );
};
