import { vi } from "vitest";

import { TranslationDialog, TranslationDialogData } from "./translation-dialog";
import { ApiRoute } from "../../shared/ApiRoute";

const STORED = { id: "t1", code: "Datum fakture", eng: "Invoice date", srLatn: "Datum fakture", srCyr: null };

/** The dialog with the server answered here; nothing leaves the test. */
function open(data: TranslationDialogData) {
  const get = vi.fn(() => Promise.resolve({ ...STORED }));
  const post = vi.fn((_url: string, body: object) => Promise.resolve({ id: "t1", ...body }));
  const close = vi.fn();
  const dialog = new TranslationDialog(data, { close } as never, { get, post } as never, { get: (key: string) => key } as never);
  dialog.ngOnInit();
  return { dialog, get, post, close };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe("the form of a translation", () => {
  it("only the key is required", () => {
    const { dialog } = open({ columns: [] });
    expect(dialog.canSave()).toBe(false);
    dialog.translation.code = "   ";
    expect(dialog.canSave()).toBe(false);
    dialog.translation.code = "Datum fakture";
    expect(dialog.canSave()).toBe(true);
  });

  it("a language left empty goes as null, the key without spaces around it", async () => {
    const { dialog, post, close } = open({ columns: [] });
    Object.assign(dialog.translation, { code: " Datum fakture ", eng: "Invoice date", srLatn: "  ", srCyr: "" });
    dialog.save();
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.translation,
      { id: undefined, code: "Datum fakture", eng: "Invoice date", srLatn: null, srCyr: null });
    expect(close).toHaveBeenCalled();
  });

  it("a stored translation is read and saved under its identifier", async () => {
    const { dialog, get, post } = open({ id: "t1", columns: [] });
    await flush();
    expect(get).toHaveBeenCalledWith(ApiRoute.translationId("t1"));
    dialog.fillCyrillic();
    expect(dialog.translation.srCyr).toBe("Датум фактуре");
    dialog.save();
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.translation, { ...STORED, srCyr: "Датум фактуре" });
  });

  it("the label of a field comes from the columns the server sent", () => {
    const { dialog } = open({ columns: [{ fieldName: "eng", description: "Engleski" } as never] });
    expect(dialog.label("eng")).toBe("Engleski");
  });
});
