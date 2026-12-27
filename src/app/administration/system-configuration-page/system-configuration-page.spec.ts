import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { vi } from "vitest";

import { SystemConfigurationPage } from "./system-configuration-page";
import { UI_TEXTS } from "../../i18n/ui-texts";
import { ApiRoute } from "../../shared/ApiRoute";

const saved = { id: "c1", useMfa: true, smtpId: "s1", mfaMailSubject: "Code", mfaMailBody: "<p>#CODE#</p>", maxCount: 3 };

async function open(configuration: object, confirmed = true) {
  const get = vi.fn(() => Promise.resolve(configuration));
  const post = vi.fn((url: string, body: object) =>
    Promise.resolve(url === ApiRoute.smtpTable ? { list: [{ id: "s1", name: "Company mail" }] } : { id: "c1", ...body }));
  const dialog = vi.fn(() => ({ afterClosed: () => of(confirmed) }));
  const page = TestBed.runInInjectionContext(() => new SystemConfigurationPage({ get, post } as never, { success: vi.fn() } as never,
    { get: (key: string) => UI_TEXTS["en-US"][key] ?? key } as never, { open: dialog } as never));
  await page.ngOnInit();
  const sent = () => post.mock.calls.filter(([url]) => url === ApiRoute.systemConfiguration).map(([, body]) => body);
  return { page, dialog, sent };
}

describe("the system settings", () => {
  it("offers a written mail with the place for the code, and asks only for the server", async () => {
    const { page } = await open({ useMfa: false });
    page.mfaChanged(true);
    expect(page.configuration.mfaMailBody).toContain("#CODE#");
    expect(page.canSave()).toBe(false);
    page.configuration.smtpId = "s1";
    expect(page.canSave()).toBe(true);
    expect(page.configuration.maxCount).toBe(5);
  });

  it("does not save fewer than one attempt: nobody could sign in", async () => {
    const { page } = await open({ ...saved });
    for (const maxCount of [0, -1, 1.5, null]) {
      page.configuration.maxCount = maxCount;
      expect(page.canSave()).toBe(false);
    }
  });

  it("keeps the mail that is already written", async () => {
    const { page } = await open({ ...saved });
    page.mfaChanged(false);
    page.mfaChanged(true);
    expect(page.configuration.mfaMailBody).toBe(saved.mfaMailBody);
  });

  it("does not save a mail without the place for the code", async () => {
    const { page, sent } = await open({ ...saved, mfaMailBody: "<p>#CO<b>DE#</b></p>" });
    expect(page.codeMissing).toBe(true);
    await page.save();
    expect(sent()).toEqual([]);
  });

  it("asks before the code is switched on, and saves nothing when the user gives up", async () => {
    const { page, dialog, sent } = await open({ ...saved, useMfa: false }, false);
    page.mfaChanged(true);
    await page.save();
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(sent()).toEqual([]);
    expect(page.saving()).toBe(false);
  });

  it("does not ask again once the code is on, and sends the record with its id", async () => {
    const { page, dialog, sent } = await open({ ...saved });
    await page.save();
    expect(dialog).not.toHaveBeenCalled();
    expect(sent()).toEqual([saved]);
  });

  it("clears the mail when the code is switched off", async () => {
    const { page, sent } = await open({ ...saved });
    page.mfaChanged(false);
    await page.save();
    expect(sent()).toEqual([{ id: "c1", useMfa: false, smtpId: null, mfaMailSubject: null, mfaMailBody: null, maxCount: null }]);
  });

  it("has every text in all three languages, the written mail with the code", () => {
    const keys = Object.keys(UI_TEXTS["en-US"]).filter((key) => /^ui\.(systemConfiguration|login)\./.test(key));
    expect(keys.length).toBeGreaterThan(25);
    for (const language of ["sr-Latn-RS", "sr-RS"] as const) {
      expect(keys.filter((key) => !UI_TEXTS[language][key])).toEqual([]);
      expect(UI_TEXTS[language]["ui.systemConfiguration.defaultBody"]).toContain("#CODE#");
    }
  });
});
