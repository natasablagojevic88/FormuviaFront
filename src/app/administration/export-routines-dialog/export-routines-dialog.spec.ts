import { vi } from "vitest";

import { ChooseRoutine, ExportRoutinesDialog } from "./export-routines-dialog";

const used: ChooseRoutine = { name: "invoice_total", type: "FUNCTION", used: true };
const turnover: ChooseRoutine = { name: "turnover_by_month", type: "FUNCTION", used: false };
const cleanup: ChooseRoutine = { name: "remove_old", type: "PROCEDURE", used: false };

function open() {
  const close = vi.fn();
  return { dialog: new ExportRoutinesDialog([used, turnover, cleanup], { close } as never), close };
}

describe("choosing the functions for the export", () => {
  it("gives back only what the user chose, never what the model already takes", () => {
    const { dialog, close } = open();
    dialog.toggleAll();
    dialog.export();
    expect(close).toHaveBeenCalledWith([turnover, cleanup]);
  });

  it("nothing is chosen at first, and an export without a choice is an empty list, not a cancel", () => {
    const { dialog, close } = open();
    expect(dialog.count()).toBe(0);
    dialog.export();
    expect(close).toHaveBeenCalledWith([]);
  });

  it("choosing all takes the ones the search shows and keeps the earlier choice", () => {
    const { dialog, close } = open();
    dialog.toggle(cleanup);
    dialog.search.set("TURN");
    expect(dialog.free()).toEqual([turnover]);
    dialog.toggleAll();
    expect(dialog.allChosen()).toBe(true);
    dialog.export();
    expect(close).toHaveBeenCalledWith([turnover, cleanup]);
  });

  it("a second click takes the choice back", () => {
    const { dialog } = open();
    dialog.toggle(turnover);
    dialog.toggle(turnover);
    expect(dialog.count()).toBe(0);
  });
});
