import { of } from "rxjs";
import { vi } from "vitest";

import { SchemaTransferPage } from "./schema-transfer-page";
import { UI_TEXTS } from "../../i18n/ui-texts";
import { ApiRoute } from "../../shared/ApiRoute";
import { ChooseRoutine } from "../export-routines-dialog/export-routines-dialog";

const used: ChooseRoutine = { name: "invoice_total", type: "FUNCTION", used: true };
const free: ChooseRoutine = { name: "turnover_by_month", type: "FUNCTION", used: false };

function open(routines: ChooseRoutine[], answer?: ChooseRoutine[] | false) {
  const get = vi.fn((_url: string) => Promise.resolve(routines));
  const download = vi.fn((_url: string, _body: unknown) => Promise.resolve());
  const success = vi.fn();
  const dialog = vi.fn(() => ({ afterClosed: () => of(answer) }));
  const page = new SchemaTransferPage(
    { get, download } as never, { success } as never, { get: (key: string) => key } as never, { open: dialog } as never);
  return { page, get, download, success, dialog };
}

describe("the transfer of the schema", () => {
  it("exports at once when the model uses every function there is", async () => {
    const { page, download, dialog, success } = open([used]);
    await page.exportSchema();
    expect(dialog).not.toHaveBeenCalled();
    expect(download).toHaveBeenCalledWith(ApiRoute.exportSchema, []);
    expect(success).toHaveBeenCalledTimes(1);
    expect(page.exporting()).toBe(false);
  });

  it("sends the functions the user chose", async () => {
    const { page, download } = open([used, free], [free]);
    await page.exportSchema();
    expect(download).toHaveBeenCalledWith(ApiRoute.exportSchema, [free]);
  });

  it("makes no file when the user gives up, also by clicking beside the dialog", async () => {
    for (const answer of [false, undefined] as const) {
      const { page, download, success } = open([free], answer);
      await page.exportSchema();
      expect(download).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(page.exporting()).toBe(false);
    }
  });

  it("a second click while the file is being made asks for nothing", async () => {
    const { page, get, download } = open([used]);
    await Promise.all([page.exportSchema(), page.exportSchema()]);
    expect(get).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledTimes(1);
  });

  it("every item of both lists has a text in all three languages", () => {
    const { page } = open([]);
    for (const language of Object.keys(UI_TEXTS)) {
      for (const key of [...page.included, ...page.excluded, ...page.rules]) {
        expect(UI_TEXTS[language]["ui.schemaTransfer." + key], language + " " + key).toBeTruthy();
      }
    }
  });
});

describe("the import of the schema", () => {
  const file = new File(["{}"], "export.json", { type: "application/json" });

  function ready(options: { confirmed?: boolean; upload?: Promise<unknown>; post?: Promise<unknown> } = {}) {
    const upload = vi.fn((_url: string, _file: File) => options.upload ?? Promise.resolve({ fileUploadFile: "u1" }));
    const post = vi.fn((_url: string, _body: unknown, _options: unknown) => options.post ?? Promise.resolve(null));
    const dialog = vi.fn(() => ({ afterClosed: () => of(options.confirmed ?? true) }));
    const page = new SchemaTransferPage(
      { upload, post } as never, {} as never, { get: (key: string) => key } as never, { open: dialog } as never);
    page.chooseFile({ files: [file], value: "x" } as never);
    return { page, upload, post, dialog };
  }

  it("uploads the file and imports it by the id it got", async () => {
    const { page, upload, post } = ready();
    await page.importSchema();
    expect(upload).toHaveBeenCalledWith(ApiRoute.fileUpload, file);
    expect(post.mock.calls[0][0]).toBe("/api/import-schema/u1");
    expect(page.imported()).toBe(true);
    expect(page.file()).toBeNull();
  });

  it("sends nothing until the user agrees", async () => {
    const { page, upload, post } = ready({ confirmed: false });
    await page.importSchema();
    expect(upload).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
    expect(page.file()).toBe(file);
    expect(page.importing()).toBe(false);
  });

  it("keeps the message of the server and the file, so it can be tried again", async () => {
    const message = "The import stopped at: models\nRecord: invoice\nReason: Name already exists";
    const { page } = ready({ post: Promise.reject({ error: { message } }) });
    await page.importSchema();
    expect(page.importError()).toBe(message);
    expect(page.imported()).toBe(false);
    expect(page.file()).toBe(file);
    expect(page.importing()).toBe(false);
  });

  it("does not import when the upload fails", async () => {
    const { page, post } = ready({ upload: Promise.reject(new Error("no network")) });
    await page.importSchema();
    expect(post).not.toHaveBeenCalled();
    expect(page.importing()).toBe(false);
  });

  it("a second click while it is importing does nothing", async () => {
    const { page, post } = ready();
    await Promise.all([page.importSchema(), page.importSchema()]);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
