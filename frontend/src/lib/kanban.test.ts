import { moveCard, type Column } from "@/lib/kanban";
import { toBoardData } from "@/lib/api";

describe("moveCard", () => {
  const baseColumns: Column[] = [
    { id: "col-a", title: "A", cardIds: ["card-1", "card-2"] },
    { id: "col-b", title: "B", cardIds: ["card-3"] },
  ];

  it("reorders cards in the same column", () => {
    const result = moveCard(baseColumns, "card-2", "card-1");
    expect(result[0].cardIds).toEqual(["card-2", "card-1"]);
  });

  describe("toBoardData", () => {
    it("prefixes backend IDs consistently for board drag-and-drop", () => {
      const board = toBoardData({
        board: { id: "1", title: "My Board" },
        columns: [{ id: "2", title: "Backlog", cardIds: ["3"] }],
        cards: {
          "3": { id: "3", title: "Task", details: "Details" },
        },
      });

      expect(board.columns[0].id).toBe("col-2");
      expect(board.columns[0].cardIds).toEqual(["card-3"]);
      expect(board.cards["card-3"].id).toBe("card-3");
    });
  });

  it("moves cards to another column", () => {
    const result = moveCard(baseColumns, "card-2", "card-3");
    expect(result[0].cardIds).toEqual(["card-1"]);
    expect(result[1].cardIds).toEqual(["card-2", "card-3"]);
  });

  it("drops cards to the end of a column", () => {
    const result = moveCard(baseColumns, "card-1", "col-b");
    expect(result[0].cardIds).toEqual(["card-2"]);
    expect(result[1].cardIds).toEqual(["card-3", "card-1"]);
  });
});
