import { Component, Inject, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import { environment } from "../../../environments/environment";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { CERTIFICATE_MAX_BYTES, certificateFingerprint, readCertificateFile } from "./certificate-file";

/**
 * What the keys of the dialog are for: running a job, starting a process on one record, or reading
 * the answer of a JSON report (the REST API of that report).
 */
export type WebhookKind = "job" | "process" | "report";

export interface WebhookDialogData {
  kind: WebhookKind;
  /** Identifier of the job, the process or the report the keys belong to. */
  targetId: string;
  /** Name of the job, the process or the report, written in the head of the dialog. */
  name: string;
}

/** One key, as the server keeps it (WebhookDTO, or RestApiDTO for a report). */
export interface WebhookRow {
  id: string;
  bearerToken: string;
  description?: string | null;
  useCertificate?: boolean | null;
  /** Base64 of the DER bytes of the certificate, as the server keeps it after reading it. */
  certificate?: string | null;
}

/**
 * The keys that let the outside world run this job, or start this process on a record. The dialog is
 * the place the user reads the address and the header from, so both are written whole and can be
 * copied; a key is made here and taken away here, and it is only ever shown, never typed.
 */
@Component({
  selector: "app-webhook-dialog",
  standalone: false,
  templateUrl: "./webhook-dialog.html",
  styleUrl: "./webhook-dialog.css",
})
export class WebhookDialog {
  readonly rows = signal<WebhookRow[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  /** Description of the key being made; it is only a note for the one who reads the list later. */
  description = "";
  /** Whether the key being made carries a certificate, and the file chosen for it. */
  readonly useCertificate = signal(false);
  readonly certificateFile = signal<File | null>(null);
  /** SHA-256 of the certificate of each key, by the id of the key; it is worked out in the browser. */
  readonly fingerprints = signal<Record<string, string | undefined>>({});
  /** Codes of the parameters of the report, so the body of the call can be written out for the caller. */
  readonly parameterCodes = signal<string[]>([]);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: WebhookDialogData,
    private dialogRef: MatDialogRef<WebhookDialog, void>,
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.forProcess = data.kind === "process";
    this.forReport = data.kind === "report";
    this.load();
  }

  /** A process key starts the process on a record, so its call says on which one. */
  readonly forProcess: boolean;
  /** A report key reads the answer of the report, so its call carries the parameters and gets JSON back. */
  readonly forReport: boolean;

  /**
   * The text for this kind of key: a few texts speak of the job, the process or the report, and the
   * process and report ones are the same key with the kind in front of its last part.
   */
  textKey(name: string): string {
    const kind = this.data.kind === "job" ? "" : this.data.kind;
    return kind ? `ui.webhook.${kind}${name[0].toUpperCase()}${name.slice(1)}` : `ui.webhook.${name}`;
  }

  /**
   * The whole address the caller sends the request to. In the build that goes into the WAR together
   * with the backend this is the address of the application itself; a client served from somewhere
   * else has the address of the backend written in its environment. A process key ends with the id of
   * the record, which only the caller knows, so a mark stands in its place.
   */
  callUrl(row: WebhookRow): string {
    if (this.forReport) {
      return environment.apiUrl + ApiRoute.executeRestApi(row.id);
    }
    return environment.apiUrl + (this.forProcess
      ? ApiRoute.webhookExecuteProcess(row.id, this.translate.get("ui.webhook.recordMark"))
      : ApiRoute.webhookExecute(row.id));
  }

  /**
   * The body of the call of a report: every parameter of the report with a mark in place of its value,
   * which the caller fills in. A report without parameters gets an empty object.
   */
  callBody(): string {
    const mark = this.translate.get("ui.webhook.valueMark");
    return JSON.stringify(Object.fromEntries(this.parameterCodes().map((code) => [code, mark])));
  }

  /**
   * The call as a line for the terminal, so it can be tried out before it is handed over. A key with a
   * certificate also names the files the caller sends it with: its certificate and its private key,
   * which only the caller has, so they stand as names for the caller to put their own paths in.
   */
  callCurl(row: WebhookRow): string {
    const certificate = row.useCertificate
      ? ` --cert ${this.translate.get("ui.webhook.certFile")} --key ${this.translate.get("ui.webhook.keyFile")}`
      : "";
    const body = this.forReport ? ` -H "Content-Type: application/json" -d '${this.callBody()}'` : "";
    return `curl -X POST${certificate} -H "Authorization: Bearer ${row.bearerToken}"${body} ${this.callUrl(row)}`;
  }

  copy(text: string): void {
    navigator.clipboard
      ?.writeText(text)
      .then(() => this.notify.success(this.translate.get("ui.copied")))
      // nothing was copied, so the user is told to take it out of the field by hand
      .catch(() => this.notify.error(this.translate.get("ui.copyFailed")));
  }

  /** A key that is to carry a certificate is not made until the file is chosen. */
  canAdd(): boolean {
    return !this.saving() && (!this.useCertificate() || !!this.certificateFile());
  }

  /** The file of the certificate for the key being made; a file far too big is not taken at all. */
  chooseCertificate(input: HTMLInputElement): void {
    const file = this.takeFile(input);
    if (file) {
      this.certificateFile.set(file);
    }
  }

  /** A new key: the server makes it and sends it back, and it stays readable as long as it exists. */
  async add(): Promise<void> {
    if (!this.canAdd()) {
      return;
    }
    const text = this.description.trim();
    const file = this.useCertificate() ? this.certificateFile() : null;
    this.saving.set(true);
    try {
      const certificate = file ? await readCertificateFile(file) : null;
      const saved: WebhookRow = await this.sendRequest.post(this.saveUrl(), {
        ...this.target(),
        description: text === "" ? null : text,
        useCertificate: !!file,
        certificate,
      });
      this.notify.success(this.translate.get("ui.webhook.added"));
      this.description = "";
      this.useCertificate.set(false);
      this.certificateFile.set(null);
      this.rows.set([saved, ...this.rows()]);
      this.workOutFingerprints([saved]);
    } catch {
      // the server has said what was wrong with the certificate; the form stays as it was
    } finally {
      this.saving.set(false);
    }
  }

  /** A certificate given to a key that has none, or put in place of the one it has. */
  async replaceCertificate(row: WebhookRow, input: HTMLInputElement): Promise<void> {
    const file = this.takeFile(input);
    if (!file || this.saving()) {
      return;
    }
    this.saving.set(true);
    try {
      const certificate = await readCertificateFile(file);
      await this.saveKey(row, true, certificate, "ui.webhook.certificateSaved");
    } catch {
      // the server has said what was wrong with the certificate; the key keeps the one it had
    } finally {
      this.saving.set(false);
    }
  }

  /** The key goes on without a certificate; the one it had is not kept. */
  removeCertificate(row: WebhookRow): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.saveKey(row, false, null, "ui.webhook.certificateRemoved")
      .catch(() => undefined)
      .finally(() => this.saving.set(false));
  }

  /**
   * The whole key goes back, with its job, process or report: the server copies every field onto the
   * stored key, so a missing jobId, processId or reportId would cut it loose. The key itself stays as
   * it was made.
   */
  private async saveKey(row: WebhookRow, useCertificate: boolean, certificate: string | null, message: string): Promise<void> {
    const saved: WebhookRow = await this.sendRequest.post(this.saveUrl(), {
      id: row.id,
      ...this.target(),
      description: row.description ?? null,
      useCertificate,
      certificate,
    });
    this.notify.success(this.translate.get(message));
    this.rows.set(this.rows().map((item) => (item.id === row.id ? saved : item)));
    this.workOutFingerprints([saved]);
  }

  private saveUrl(): string {
    switch (this.data.kind) {
      case "report":
        return ApiRoute.restApiReport;
      case "process":
        return ApiRoute.webhookProcess;
      default:
        return ApiRoute.webhookJob;
    }
  }

  /** What the key belongs to, as the server takes it; a key belongs to one thing only. */
  private target(): { jobId: string } | { processId: string } | { reportId: string } {
    switch (this.data.kind) {
      case "report":
        return { reportId: this.data.targetId };
      case "process":
        return { processId: this.data.targetId };
      default:
        return { jobId: this.data.targetId };
    }
  }

  /** The chosen file, after the picker is emptied so the same file can be chosen again. */
  private takeFile(input: HTMLInputElement): File | null {
    const file = input.files?.[0] ?? null;
    input.value = "";
    if (file && file.size > CERTIFICATE_MAX_BYTES) {
      this.notify.error(this.translate.get("ui.webhook.certificateTooBig"));
      return null;
    }
    return file;
  }

  private workOutFingerprints(rows: WebhookRow[]): void {
    for (const row of rows) {
      if (!row.useCertificate || !row.certificate) {
        continue;
      }
      certificateFingerprint(row.certificate)
        .then((fingerprint) => this.fingerprints.update((all) => ({ ...all, [row.id]: fingerprint })))
        // a certificate the browser cannot read is still shown as carried, only without its fingerprint
        .catch(() => undefined);
    }
  }

  /** The key stops working as soon as it is taken away, so it is asked for first. */
  remove(row: WebhookRow): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.webhook.deleteTitle"),
      message: this.translate.get(this.textKey("deleteConfirm")),
      confirmText: this.translate.get("ui.delete"),
      danger: true,
    };
    this.dialog
      .open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed || this.saving()) {
          return;
        }
        this.saving.set(true);
        this.sendRequest
          .delete(this.forReport ? ApiRoute.restApiId(row.id) : ApiRoute.webhookId(row.id))
          .then(() => {
            this.notify.success(this.translate.get("ui.deleted"));
            this.rows.set(this.rows().filter((item) => item.id !== row.id));
          })
          .finally(() => this.saving.set(false));
      });
  }

  close(): void {
    this.dialogRef.close();
  }

  private load(): void {
    this.loading.set(true);
    if (this.forReport) {
      this.sendRequest
        .get(ApiRoute.reportPreview(this.data.targetId))
        .then((info: { parameters?: { code: string }[] }) =>
          this.parameterCodes.set((info?.parameters ?? []).map((parameter) => parameter.code)));
    }
    this.sendRequest
      .get(this.listUrl())
      .then((list: WebhookRow[]) => {
        this.rows.set(list ?? []);
        this.workOutFingerprints(this.rows());
      })
      .finally(() => this.loading.set(false));
  }

  private listUrl(): string {
    switch (this.data.kind) {
      case "report":
        return ApiRoute.restApiListReports(this.data.targetId);
      case "process":
        return ApiRoute.webhookListProcesses(this.data.targetId);
      default:
        return ApiRoute.webhookListJobs(this.data.targetId);
    }
  }
}
