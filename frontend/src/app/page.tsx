"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type SetStateAction,
} from "react";
import { ChatSidebar } from "@/components/ChatSidebar";
import { KanbanBoard } from "@/components/KanbanBoard";
import { LaneBackdrop } from "@/components/LaneBackdrop";
import {
  fetchBoard,
  createCard,
  deleteCard,
  sendChat,
  toBoardData,
  updateCard,
  updateColumn,
  type ChatMessage,
} from "@/lib/api";
import { findCardLocation, fromCardId, fromColumnId, type BoardData } from "@/lib/kanban";

const CREDENTIALS = { username: "user", password: "password" };

export default function Home() {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState<string>(CREDENTIALS.username);
  const [error, setError] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isChatSending, setIsChatSending] = useState(false);

  const refreshBoard = useCallback(async () => {
    setBoardError(null);
    try {
      const payload = await fetchBoard(username);
      setBoard(toBoardData(payload));
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setBoardError("Unable to load the board from the server.");
    }
  }, [username]);

  const handleBoardChange = useCallback(
    (updater: SetStateAction<BoardData>) => {
      setBoard((prev) => {
        if (!prev) {
          return prev;
        }
        return typeof updater === "function" ? updater(prev) : updater;
      });
    },
    []
  );

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "").trim();

    if (username === CREDENTIALS.username && password === CREDENTIALS.password) {
      setUsername(username);
      setIsAuthenticated(true);
      setError(null);
      event.currentTarget.reset();
      return;
    }

    setError("Incorrect username or password.");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setBoard(null);
    setBoardError(null);
    setChatMessages([]);
    setChatError(null);
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshBoard();
    }
  }, [isAuthenticated, refreshBoard]);

  const handleRenameColumn = async (columnId: string, title: string) => {
    const columnIdNumber = Number(fromColumnId(columnId));
    if (Number.isNaN(columnIdNumber)) {
      setBoardError("Unable to save column changes.");
      return;
    }
    try {
      await updateColumn(columnIdNumber, { title }, username);
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setBoardError("Unable to save column changes.");
      refreshBoard();
    }
  };

  const handleAddCard = async (columnId: string, title: string, details: string) => {
    const columnIdNumber = Number(fromColumnId(columnId));
    if (Number.isNaN(columnIdNumber)) {
      setBoardError("Unable to add the card.");
      return;
    }
    try {
      await createCard(
        {
          column_id: columnIdNumber,
          title,
          details: details || "No details yet.",
        },
        username
      );
      refreshBoard();
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setBoardError("Unable to add the card.");
      refreshBoard();
    }
  };

  const handleDeleteCard = async (columnId: string, cardId: string) => {
    const cardIdNumber = Number(fromCardId(cardId));
    if (Number.isNaN(cardIdNumber)) {
      return;
    }
    try {
      await deleteCard(cardIdNumber, username);
      refreshBoard();
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setBoardError("Unable to remove the card.");
      refreshBoard();
    }
  };

  const handleEditCard = async (cardId: string, title: string, details: string) => {
    try {
      await updateCard(Number(fromCardId(cardId)), { title, details }, username);
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      // refreshBoard clears the error, so set it once the saved card is restored.
      await refreshBoard();
      setBoardError("Unable to save card changes.");
    }
  };

  const handleMoveCard = async (
    activeId: string,
    _overId: string,
    nextColumns: BoardData["columns"]
  ) => {
    const location = findCardLocation(nextColumns, activeId);
    if (!location) {
      return;
    }
    const cardIdNumber = Number(fromCardId(activeId));
    const columnIdNumber = Number(fromColumnId(location.columnId));
    if (Number.isNaN(cardIdNumber) || Number.isNaN(columnIdNumber)) {
      return;
    }
    try {
      await updateCard(
        cardIdNumber,
        {
          column_id: columnIdNumber,
          position: location.index,
        },
        username
      );
      refreshBoard();
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setBoardError("Unable to move the card.");
      refreshBoard();
    }
  };

  const handleSendChat = async (message: string) => {
    setChatError(null);
    setIsChatSending(true);
    const userMessage: ChatMessage = { role: "user", content: message };
    const history = [...chatMessages];
    setChatMessages((prev) => [...prev, userMessage]);

    try {
      const response = await sendChat(
        {
          message,
          history,
          apply_updates: true,
        },
        username
      );
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: response.response,
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
      if (response.board) {
        setBoard(toBoardData(response.board));
      }
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      setChatError("Unable to reach the assistant right now.");
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Please try again." },
      ]);
    } finally {
      setIsChatSending(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <LaneBackdrop>
        <p className="font-display text-sm font-medium text-[var(--link)]">
          Project board
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--ink)]">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Sign in to open your board.
          <br />
          Demo credentials: user / password
        </p>
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="username" className="text-sm font-semibold text-[var(--ink)]">
              Username
            </label>
            <input
              id="username"
              name="username"
              placeholder="user"
              autoComplete="username"
              className="field mt-1.5"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-semibold text-[var(--ink)]">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="password"
              autoComplete="current-password"
              className="field mt-1.5"
              required
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm font-medium text-[var(--danger)]">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary w-full">
            Sign in
          </button>
        </form>
      </LaneBackdrop>
    );
  }

  if (!board) {
    return (
      <LaneBackdrop>
        <h1 className="font-display text-2xl font-semibold text-[var(--ink)]">
          {boardError ? "Unable to load your board" : "Loading your board"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {boardError ?? "Fetching the latest updates from the server."}
        </p>
        {boardError ? (
          <button type="button" onClick={refreshBoard} className="btn btn-primary mt-5">
            Retry
          </button>
        ) : null}
      </LaneBackdrop>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {boardError ? (
        <p
          role="alert"
          className="border-b border-[var(--danger)] bg-[var(--panel)] px-4 py-2 text-sm font-medium text-[var(--danger)] lg:px-5"
        >
          {boardError}
        </p>
      ) : null}
      <KanbanBoard
        board={board}
        onBoardChange={handleBoardChange}
        onLogout={handleLogout}
        onRenameColumn={handleRenameColumn}
        onAddCard={handleAddCard}
        onDeleteCard={handleDeleteCard}
        onEditCard={handleEditCard}
        onMoveCard={handleMoveCard}
        sidebar={(
          <ChatSidebar
            messages={chatMessages}
            onSend={handleSendChat}
            isSending={isChatSending}
            error={chatError}
          />
        )}
      />
    </div>
  );
}
