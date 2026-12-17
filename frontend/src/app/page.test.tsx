import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import Home from "@/app/page";

const mockBoard = {
    board: { id: "1", title: "My Board" },
    columns: [
        { id: "1", title: "Backlog", position: 0, cardIds: [] },
    ],
    cards: {},
};

const mockBoardWithCard = {
    board: { id: "1", title: "My Board" },
    columns: [
        { id: "1", title: "Backlog", position: 0, cardIds: ["9"] },
    ],
    cards: {
        "9": {
            id: "9",
            title: "AI created",
            details: "From chat",
        },
    },
};

describe("Home page", () => {
    it("shows the login screen by default", () => {
        render(<Home />);
        expect(screen.getByText("Welcome back")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    });

    it("allows signing in with demo credentials", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => mockBoard,
            text: async () => "",
        } as Response);

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(await screen.findByText("Kanban Studio")).toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("rejects incorrect credentials", async () => {
        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "wrong");
        await userEvent.type(screen.getByPlaceholderText("password"), "credentials");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(screen.getByText("Incorrect username or password.")).toBeInTheDocument();
        expect(screen.getByText("Welcome back")).toBeInTheDocument();
    });

    it("logs out and reloads the board when signing in again", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async () => ({
            ok: true,
            status: 200,
            json: async () => mockBoardWithCard,
            text: async () => "",
        } as Response));

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(await screen.findByText("AI created")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: /log out/i }));
        expect(screen.getByText("Welcome back")).toBeInTheDocument();
        expect(screen.queryByText("Kanban Studio")).not.toBeInTheDocument();

        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(await screen.findByText("AI created")).toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("shows a board load error and allows retrying", async () => {
        let requestCount = 0;
        vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
            requestCount += 1;
            if (requestCount === 1) {
                return {
                    ok: false,
                    status: 500,
                    text: async () => "Database unavailable",
                } as Response;
            }
            return {
                ok: true,
                status: 200,
                json: async () => mockBoard,
                text: async () => "",
            } as Response;
        });

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(
            await screen.findByText("Unable to load the board from the server.")
        ).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: /retry/i }));
        expect(await screen.findByText("Kanban Studio")).toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("applies chat updates to the board", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/board")) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => mockBoard,
                    text: async () => "",
                } as Response;
            }
            if (url.includes("/api/chat")) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        response: "Created a card.",
                        actions: [{ type: "create_card" }],
                        board: mockBoardWithCard,
                    }),
                    text: async () => "",
                } as Response;
            }
            return {
                ok: false,
                status: 500,
                text: async () => "Unexpected",
            } as Response;
        });

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        expect(await screen.findByText("Kanban Studio")).toBeInTheDocument();

        await userEvent.type(screen.getByLabelText("Chat message"), "Add a card");
        await userEvent.click(screen.getByRole("button", { name: /send/i }));

        expect(await screen.findByText("AI created")).toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("keeps the board on screen while it refreshes", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation((_input, init) =>
            init?.method === "DELETE" || !init?.method || init.method === "GET"
                ? Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockBoardWithCard,
                    text: async () => "",
                } as Response)
                : Promise.reject(new Error("Unexpected"))
        );

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
        await userEvent.type(await screen.findByLabelText("Chat message"), "draft");

        const fetchMock = vi.mocked(globalThis.fetch);
        const callsBefore = fetchMock.mock.calls.length;
        await userEvent.click(screen.getByRole("button", { name: "Delete AI created" }));

        await vi.waitFor(() =>
            expect(fetchMock.mock.calls.length).toBe(callsBefore + 2)
        );
        expect(screen.getByLabelText("Chat message")).toHaveValue("draft");
        vi.restoreAllMocks();
    });

    it.each([
        { name: "saves card edits", ok: true, shown: "Edited title" },
        { name: "restores the card when an edit fails", ok: false, shown: "AI created" },
    ])("$name", async ({ ok, shown }) => {
        const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
            async (_input, init) =>
                ({
                    ok: init?.method === "PATCH" ? ok : true,
                    status: 200,
                    json: async () => mockBoardWithCard,
                    text: async () => "",
                }) as Response
        );

        render(<Home />);
        await userEvent.type(screen.getByPlaceholderText("user"), "user");
        await userEvent.type(screen.getByPlaceholderText("password"), "password");
        await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

        await userEvent.click(await screen.findByRole("button", { name: "Edit AI created" }));
        await userEvent.clear(screen.getByLabelText("Card title"));
        await userEvent.type(screen.getByLabelText("Card title"), "Edited title");
        await userEvent.click(screen.getByRole("button", { name: "Save" }));

        if (!ok) {
            expect(await screen.findByText("Unable to save card changes.")).toBeInTheDocument();
        }
        expect(await screen.findByText(shown)).toBeInTheDocument();
        const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
        expect(patch?.[0]).toBe("/api/cards/9");
        expect(JSON.parse(String(patch?.[1]?.body))).toEqual({
            title: "Edited title",
            details: "From chat",
        });
        vi.restoreAllMocks();
    });
});
