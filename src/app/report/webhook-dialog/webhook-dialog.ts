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
 * What the keys of the dialog are for: running a job, starting a process on one record, reading the
 * answer of a JSON report, or adding, changing and deleting records of a table (the last two are the
 * REST API of that report or table).
 */
export type WebhookKind = "job" | "process" | "report" | "table";

export interface WebhookDialogData {
  kind: WebhookKind;
  /** Identifier of the job, the process, the report or the table the keys belong to. */
  targetId: string;
  /** Name of the job, the process, the report or the table, written in the head of the dialog. */
  name: string;
  /** A table under another table: its new record names the parent record. */
  withParent?: boolean;
}

/** What a key of a table may do with its records; each one is its own call. */
export type RecordAction = "insert" | "update" | "delete";

export const RECORD_ACTIONS: RecordAction[] = ["insert", "update", "delete"];

/** One key, as the server keeps it (WebhookDTO, or RestApiDTO for a report and a table). */
export interface WebhookRow {
  id: string;
  bearerToken: string;
  description?: string | null;
  useCertificate?: boolean | null;
  /** Base64 of the DER bytes of the certificate, as the server keeps it after reading it. */
  certificate?: string | null;
  /** What a key of a table may do; a key of anything else has them all false. */
  canInsert?: boolean | null;
  canUpdate?: boolean | null;
  canDelete?: boolean | null;
}

interface Permissions {
  canInsert: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

const PERMISSION_FIELD: Record<RecordAction, keyof Permissions> = {
  insert: "canInsert",
  update: "canUpdate",
  delete: "canDelete",
};

const METHOD: Record<RecordAction, string> = { insert: "POST", update: "PUT", delete: "DELETE" };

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
  /** Codes of the columns of the table that a call can fill (not a file), for the body of its calls. */
  readonly columnCodes = signal<string[]>([]);
  /** What the key being made for a table may do; adding is what a key is made for most often. */
  readonly newPermissions = signal<Permissions>({ canInsert: true, canUpdate: false, canDelete: false });
  readonly actions = RECORD_ACTIONS;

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
    this.forTable = data.kind === "table";
    this.load();
  }

  /** A process key starts the process on a record, so its call says on which one. */
  readonly forProcess: boolean;
  /** A report key reads the answer of the report, so its call carries the parameters and gets JSON back. */
  readonly forReport: boolean;
  /** A table key adds, changes and deletes records, as far as the key allows, each with its own call. */
  readonly forTable: boolean;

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
    if (this.forReport || this.forTable) {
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
    const body = this.forReport ? ` -H "Content-Type: application/json" -d '${this.callBody()}'` : "";
    return `curl -X POST${this.curlCertificate(row)} -H "Authorization: Bearer ${row.bearerToken}"${body} ${this.callUrl(row)}`;
  }

  /**
   * The body of a call of a table, with marks in place of the values. Adding sends every column that
   * can be filled (and the parent, for a table under another one); changing sends the id of the record
   * and, as an example, the first column, because only the columns that change are sent.
   */
  recordBody(action: Exclude<RecordAction, "delete">): string {
    const mark = this.translate.get("ui.webhook.valueMark");
    const codes = this.columnCodes();
    if (action === "update") {
      const first = codes.length ? [[codes[0], mark]] : [];
      return JSON.stringify(Object.fromEntries([["id", this.translate.get("ui.webhook.recordMark")], ...first]));
    }
    const parent = this.data.withParent ? [["parent", this.translate.get("ui.webhook.parentMark")]] : [];
    return JSON.stringify(Object.fromEntries([...codes.map((code) => [code, mark]), ...parent]));
  }

  /** Deleting names the record at the end of the address, in place of a mark the caller fills in. */
  deleteUrl(row: WebhookRow): string {
    return environment.apiUrl + ApiRoute.executeRestApiRecord(row.id, this.translate.get("ui.webhook.recordMark"));
  }

  method(action: RecordAction): string {
    return METHOD[action];
  }

  /** One call of a table key as a line for the terminal: adding, changing or deleting a record. */
  recordCurl(row: WebhookRow, action: RecordAction): string {
    const head = `curl -X ${METHOD[action]}${this.curlCertificate(row)} -H "Authorization: Bearer ${row.bearerToken}"`;
    if (action === "delete") {
      return `${head} ${this.deleteUrl(row)}`;
    }
    return `${head} -H "Content-Type: application/json" -d '${this.recordBody(action)}' ${this.callUrl(row)}`;
  }

  /** The calls this key of a table may make, in the order adding, changing, deleting. */
  allowedActions(row: WebhookRow): RecordAction[] {
    return RECORD_ACTIONS.filter((action) => !!row[PERMISSION_FIELD[action]]);
  }

  allows(row: WebhookRow | null, action: RecordAction): boolean {
    return !!(row ?? this.newPermissions())[PERMISSION_FIELD[action]];
  }

  /** The key being made may do this, or not; a key that may do nothing is not made. */
  setNewPermission(action: RecordAction, allowed: boolean): void {
    this.newPermissions.update((all) => ({ ...all, [PERMISSION_FIELD[action]]: allowed }));
  }

  /**
   * The last thing a key may do cannot be switched off: a key that may do nothing has no use, and
   * whoever wants it gone takes the key away.
   */
  isLastPermission(row: WebhookRow | null, action: RecordAction): boolean {
    const permissions = row ?? this.newPermissions();
    return this.allows(row, action) && RECORD_ACTIONS.filter((a) => !!permissions[PERMISSION_FIELD[a]]).length === 1;
  }

  /**
   * What a key of a table may do is changed on the key itself and saved at once. A switch the server
   * did not accept goes back to what the key really may do.
   */
  setPermission(row: WebhookRow, action: RecordAction, input: HTMLInputElement): void {
    const allowed = input.checked;
    if (this.saving()) {
      input.checked = !allowed;
      return;
    }
    this.saving.set(true);
    const permissions = { ...this.permissionsOf(row), [PERMISSION_FIELD[action]]: allowed };
    this.saveKey(row, !!row.useCertificate, null, "ui.webhook.permissionsSaved", permissions)
      .catch(() => {
        input.checked = this.allows(row, action);
      })
      .finally(() => this.saving.set(false));
  }

  /** A key with a certificate also names the files the caller sends it with, which only the caller has. */
  private curlCertificate(row: WebhookRow): string {
    return row.useCertificate
      ? ` --cert ${this.translate.get("ui.webhook.certFile")} --key ${this.translate.get("ui.webhook.keyFile")}`
      : "";
  }

  private permissionsOf(row: WebhookRow): Permissions {
    return { canInsert: !!row.canInsert, canUpdate: !!row.canUpdate, canDelete: !!row.canDelete };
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
    const permissions = this.newPermissions();
    const mayDoSomething = !this.forTable || permissions.canInsert || permissions.canUpdate || permissions.canDelete;
    return !this.saving() && mayDoSomething && (!this.useCertificate() || !!this.certificateFile());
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
        ...(this.forTable ? this.newPermissions() : {}),
        description: text === "" ? null : text,
        useCertificate: !!file,
        certificate,
      });
      this.notify.success(this.translate.get("ui.webhook.added"));
      this.description = "";
      this.useCertificate.set(false);
      this.certificateFile.set(null);
      this.newPermissions.set({ canInsert: true, canUpdate: false, canDelete: false });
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
   * The whole key goes back, with its job, process, report or table: the server copies every field onto
   * the stored key, so a missing jobId, processId, reportId or modelId would cut it loose, and a key of
   * a table also sends what it may do. The key itself stays as it was made. An empty certificate with
   * useCertificate keeps the one the key has.
   */
  private async saveKey(
    row: WebhookRow,
    useCertificate: boolean,
    certificate: string | null,
    message: string,
    permissions: Permissions = this.permissionsOf(row),
  ): Promise<void> {
    const saved: WebhookRow = await this.sendRequest.post(this.saveUrl(), {
      id: row.id,
      ...this.target(),
      ...(this.forTable ? permissions : {}),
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
      case "table":
        return ApiRoute.restApiModel;
      case "process":
        return ApiRoute.webhookProcess;
      default:
        return ApiRoute.webhookJob;
    }
  }

  /** What the key belongs to, as the server takes it; a key belongs to one thing only. */
  private target():
    | { jobId: string }
    | { processId: string }
    | { modelId: string }
    | { reportId: string; canInsert: false; canUpdate: false; canDelete: false } {
    switch (this.data.kind) {
      case "table":
        return { modelId: this.data.targetId };
      case "report":
        // the back requires the three permissions of a table key on every key; a report key has none
        return { reportId: this.data.targetId, canInsert: false, canUpdate: false, canDelete: false };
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
          .delete(this.forReport || this.forTable ? ApiRoute.restApiId(row.id) : ApiRoute.webhookId(row.id))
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
    if (this.forTable) {
      // a file is uploaded only with a session, so a call cannot fill a file column
      this.sendRequest
        .get(ApiRoute.modelColumnList(this.data.targetId))
        .then((columns: { code: string; columnType?: string }[]) =>
          this.columnCodes.set((columns ?? []).filter((column) => column.columnType !== "FILE").map((column) => column.code)));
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
      case "table":
        return ApiRoute.restApiListModels(this.data.targetId);
      case "process":
        return ApiRoute.webhookListProcesses(this.data.targetId);
      default:
        return ApiRoute.webhookListJobs(this.data.targetId);
    }
  }
}
