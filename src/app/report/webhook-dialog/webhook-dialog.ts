import { Component, Inject, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import { environment } from "../../../environments/environment";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { DatabaseParameter, DatabaseTable } from "../../shared/database-table";
import { CERTIFICATE_MAX_BYTES, certificateFingerprint, readCertificateFile } from "./certificate-file";

/** What the keys of the dialog run: a job, or a process started on one record. */
export type WebhookKind = "job" | "process";

export interface WebhookDialogData {
  kind: WebhookKind;
  /** Identifier of the job or of the process the keys belong to. */
  targetId: string;
  /** Name of the job or of the process, written in the head of the dialog. */
  name: string;
}

/** One webhook key, as the server keeps it (WebhookDTO). */
export interface WebhookRow {
  id: string;
  bearerToken: string;
  description?: string | null;
  useCertificate?: boolean | null;
  /** Base64 of the DER bytes of the certificate, as the server keeps it after reading it. */
  certificate?: string | null;
}

/** As many keys as fit on one screen; a job or a process never has many, so there is no paging here. */
const PAGE_SIZE = 100;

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

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: WebhookDialogData,
    private dialogRef: MatDialogRef<WebhookDialog, void>,
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.forProcess = data.kind === "process";
    this.load();
  }

  /** A process key starts the process on a record, so its call says on which one. */
  readonly forProcess: boolean;

  /**
   * The text for this kind of key: a few texts speak of the job or of the process, and the process
   * one is the same key with "process" in front of its last part.
   */
  textKey(name: string): string {
    return this.forProcess ? `ui.webhook.process${name[0].toUpperCase()}${name.slice(1)}` : `ui.webhook.${name}`;
  }

  /**
   * The whole address the caller sends the request to. In the build that goes into the WAR together
   * with the backend this is the address of the application itself; a client served from somewhere
   * else has the address of the backend written in its environment. A process key ends with the id of
   * the record, which only the caller knows, so a mark stands in its place.
   */
  callUrl(row: WebhookRow): string {
    return environment.apiUrl + (this.forProcess
      ? ApiRoute.webhookExecuteProcess(row.id, this.translate.get("ui.webhook.recordMark"))
      : ApiRoute.webhookExecute(row.id));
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
    return `curl -X POST${certificate} -H "Authorization: Bearer ${row.bearerToken}" ${this.callUrl(row)}`;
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
   * The whole key goes back, with its job or process: the server copies every field onto the stored
   * key, so a missing jobId or processId would cut it loose. The key itself stays as it was made.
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
    return this.forProcess ? ApiRoute.webhookProcess : ApiRoute.webhookJob;
  }

  /** What the key belongs to, as the server takes it; a key has only one of the two. */
  private target(): { jobId: string } | { processId: string } {
    return this.forProcess ? { processId: this.data.targetId } : { jobId: this.data.targetId };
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
          .delete(ApiRoute.webhookId(row.id))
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
    const parameter: DatabaseParameter = { pageIndex: 0, pageSize: PAGE_SIZE, filters: [], orders: [] };
    this.loading.set(true);
    this.sendRequest
      .post(this.forProcess ? ApiRoute.webhookTableProcesses(this.data.targetId) : ApiRoute.webhookTableJobs(this.data.targetId), parameter)
      .then((table: DatabaseTable<WebhookRow>) => {
        this.rows.set(table.list ?? []);
        this.workOutFingerprints(this.rows());
      })
      .finally(() => this.loading.set(false));
  }
}
