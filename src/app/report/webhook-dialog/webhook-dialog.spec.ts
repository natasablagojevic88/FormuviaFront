import { describe, expect, it, vi } from "vitest";
import { CERTIFICATE_MAX_BYTES } from "./certificate-file";
import { WebhookDialog, WebhookDialogData, WebhookRow } from "./webhook-dialog";

const PEM = "-----BEGIN CERTIFICATE-----\nMIIBfDCCASGg\n-----END CERTIFICATE-----\n";

/** The dialog with the server answering every save with what was sent, and every list with no keys. */
function dialog(data: WebhookDialogData = { kind: "job", targetId: "j1", name: "Invoices" }) {
  // a report answers its preview with its parameters; every list of keys is empty
  const get = vi.fn((url: string) =>
    Promise.resolve(url.includes("/report/preview/") ? { parameters: [{ code: "date_from" }, { code: "region" }] } : []));
  const post = vi.fn((_url: string, body: any) => Promise.resolve({ id: body.id ?? "k2", bearerToken: "secret", ...body }));
  const notify = { success: vi.fn(), error: vi.fn() };
  const view = new WebhookDialog(
    data,
    { close: vi.fn() } as any,
    { open: vi.fn() } as any,
    { get, post, delete: vi.fn() } as any,
    notify as any,
    { get: (key: string) => key } as any,
  );
  return { view, get, post, notify };
}

/** A file picker that holds one file. */
function picker(file: File): HTMLInputElement {
  return { files: [file], value: "x" } as unknown as HTMLInputElement;
}

describe("WebhookDialog certificate", () => {
  it("reads the keys of the job as a plain list", () => {
    const { get } = dialog();
    expect(get).toHaveBeenCalledWith("/api/webhook/list/jobs/j1");
  });

  it("a key without a certificate says so, so the server does not ask for one", async () => {
    const { view, post } = dialog();
    view.description = "Invoicing";
    await view.add();
    expect(post.mock.calls[0][1]).toEqual({ jobId: "j1", description: "Invoicing", useCertificate: false, certificate: null });
  });

  it("a key that is to use a certificate is not made before the file is chosen", async () => {
    const { view, post } = dialog();
    view.useCertificate.set(true);
    expect(view.canAdd()).toBe(false);
    await view.add();
    expect(post.mock.calls).toEqual([]);

    view.chooseCertificate(picker(new File([PEM], "caller.pem")));
    expect(view.canAdd()).toBe(true);
    await view.add();
    expect(post.mock.calls[0][1]).toMatchObject({ jobId: "j1", useCertificate: true, certificate: PEM });
    // the form is empty again for the next key
    expect(view.useCertificate()).toBe(false);
    expect(view.certificateFile()).toBeNull();
  });

  it("a file far too big for a certificate is not taken", () => {
    const { view, notify } = dialog();
    view.chooseCertificate(picker(new File([new Uint8Array(CERTIFICATE_MAX_BYTES + 1)], "big.pem")));
    expect(view.certificateFile()).toBeNull();
    expect(notify.error).toHaveBeenCalledWith("ui.webhook.certificateTooBig");
  });

  it("replacing or dropping the certificate sends the whole key with its job", async () => {
    const { view, post } = dialog();
    const row: WebhookRow = { id: "k1", bearerToken: "secret", description: "ERP", useCertificate: true, certificate: "MIIB" };
    view.rows.set([row]);

    await view.replaceCertificate(row, picker(new File([PEM], "new.crt")));
    expect(post.mock.calls[0][1]).toEqual({ id: "k1", jobId: "j1", description: "ERP", useCertificate: true, certificate: PEM });

    view.removeCertificate(row);
    await vi.waitFor(() => expect(post.mock.calls.length).toBe(2));
    expect(post.mock.calls[1][1]).toEqual({ id: "k1", jobId: "j1", description: "ERP", useCertificate: false, certificate: null });
  });

  it("the whole call of a key with a certificate names the certificate and the private key of the caller", () => {
    const { view } = dialog();
    const plain = view.callCurl({ id: "k1", bearerToken: "secret", useCertificate: false });
    expect(plain).toMatch(/^curl -X POST -H "Authorization: Bearer secret" .*\/api\/execute\/webhook\/k1$/);
    expect(view.callCurl({ id: "k1", bearerToken: "secret", useCertificate: true }))
      .toBe(plain.replace("curl -X POST", "curl -X POST --cert ui.webhook.certFile --key ui.webhook.keyFile"));
  });
});

describe("WebhookDialog of a process", () => {
  const process: WebhookDialogData = { kind: "process", targetId: "p1", name: "Approval" };

  it("reads and makes the keys of the process, never of a job", async () => {
    const { view, get, post } = dialog(process);
    expect(get).toHaveBeenCalledWith("/api/webhook/list/processes/p1");
    view.description = "ERP";
    await view.add();
    expect(post.mock.calls[0]).toEqual(["/api/webhook/process",
      { processId: "p1", description: "ERP", useCertificate: false, certificate: null }]);
  });

  it("the call ends with a mark where the caller puts the id of the record", () => {
    const { view } = dialog(process);
    expect(view.callUrl({ id: "k1", bearerToken: "secret" }))
      .toMatch(/\/api\/execute\/webhook\/processes\/k1\/ui\.webhook\.recordMark$/);
    expect(view.textKey("callText")).toBe("ui.webhook.processCallText");
    expect(dialog().view.textKey("callText")).toBe("ui.webhook.callText");
  });
});

describe("WebhookDialog of a report (REST API)", () => {
  const report: WebhookDialogData = { kind: "report", targetId: "r1", name: "Sales" };

  it("reads, makes and takes away the keys of the report on the REST API routes", async () => {
    const { view, get, post } = dialog(report);
    expect(get).toHaveBeenCalledWith("/api/rest-api/list/reports/r1");
    view.description = "Shop";
    await view.add();
    expect(post.mock.calls[0]).toEqual(["/api/rest-api/report",
      { reportId: "r1", description: "Shop", useCertificate: false, certificate: null }]);
  });

  it("the whole call sends the parameters of the report as JSON to the REST API address", async () => {
    const { view } = dialog(report);
    await vi.waitFor(() => expect(view.parameterCodes()).toEqual(["date_from", "region"]));
    const row: WebhookRow = { id: "k1", bearerToken: "secret" };
    expect(view.callUrl(row)).toMatch(/\/api\/execute\/rest-api\/k1$/);
    expect(view.callCurl(row)).toBe(
      `curl -X POST -H "Authorization: Bearer secret" -H "Content-Type: application/json" ` +
      `-d '{"date_from":"ui.webhook.valueMark","region":"ui.webhook.valueMark"}' ${view.callUrl(row)}`);
    expect(view.textKey("empty")).toBe("ui.webhook.reportEmpty");
  });
});
