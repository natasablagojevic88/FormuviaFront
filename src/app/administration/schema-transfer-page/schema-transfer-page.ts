import { HttpErrorResponse } from "@angular/common/http";
import { Component, signal } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { firstValueFrom } from "rxjs";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { FileValue } from "../../shared/database-table";
import { ChooseRoutine, ExportRoutinesDialog } from "../export-routines-dialog/export-routines-dialog";

@Component({
  selector: "app-schema-transfer-page",
  standalone: false,
  templateUrl: "./schema-transfer-page.html",
  styleUrl: "./schema-transfer-page.css",
})
export class SchemaTransferPage {
  readonly exporting = signal(false);

  readonly included = ["includedModel", "includedRoutines", "includedReports", "includedJobs", "includedOther"];
  readonly excluded = ["excludedRecords", "excludedUsers", "excludedProcesses", "excludedKeys"];

  readonly file = signal<File | null>(null);
  readonly importing = signal(false);
  readonly imported = signal(false);
  /** What the server said when the import failed: several lines, so it stays on the page instead of in a popup. */
  readonly importError = signal("");
  readonly rules = ["ruleEmpty", "ruleSchema", "ruleExtensions", "ruleJobs"];

  constructor(
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate,
    private dialog: MatDialog
  ) {}

  async exportSchema(): Promise<void> {
    if (this.exporting()) {
      return;
    }
    this.exporting.set(true);
    try {
      const routines: ChooseRoutine[] = await this.sendRequest.get(ApiRoute.exportSchemaRoutines);
      const chosen = await this.chooseRoutines(routines);
      if (!chosen) {
        return;
      }
      await this.sendRequest.download(ApiRoute.exportSchema, chosen);
      this.notify.success(this.translate.get("ui.schemaTransfer.exported"));
    } finally {
      this.exporting.set(false);
    }
  }

  /** The user is asked only when there is something to choose; false when they gave up. */
  private async chooseRoutines(routines: ChooseRoutine[]): Promise<ChooseRoutine[] | false> {
    if (routines.every((routine) => routine.used)) {
      return [];
    }
    const dialogRef = this.dialog.open(ExportRoutinesDialog, { width: "640px", data: routines, autoFocus: "#routine-search" });
    return (await firstValueFrom(dialogRef.afterClosed())) ?? false;
  }

  chooseFile(input: HTMLInputElement): void {
    const file = input.files?.[0];
    // the same file can be chosen again, so the input is emptied
    input.value = "";
    if (!file || this.importing()) {
      return;
    }
    this.file.set(file);
    this.importError.set("");
    this.imported.set(false);
  }

  async importSchema(): Promise<void> {
    const file = this.file();
    if (!file || this.importing()) {
      return;
    }
    this.importing.set(true);
    this.importError.set("");
    try {
      if (!(await this.confirmImport(file.name))) {
        return;
      }
      // a failed upload is shown in the popup, as everywhere else
      const stored: FileValue = await this.sendRequest.upload(ApiRoute.fileUpload, file).catch(() => null);
      if (!stored?.fileUploadFile) {
        return;
      }
      await this.sendRequest.post(ApiRoute.importSchema(stored.fileUploadFile), {}, { notifyError: false });
      this.file.set(null);
      this.imported.set(true);
    } catch (error) {
      this.importError.set((error as HttpErrorResponse)?.error?.message || this.translate.get("ui.unexpectedError"));
    } finally {
      this.importing.set(false);
    }
  }

  /** The menu and the roles are read when the application starts, so what was imported shows after that. */
  reload(): void {
    window.location.reload();
  }

  private async confirmImport(fileName: string): Promise<boolean> {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.schemaTransfer.importConfirmTitle"),
      message: this.translate.get("ui.schemaTransfer.importConfirm") + " " + fileName,
      confirmText: this.translate.get("ui.schemaTransfer.importButton"),
    };
    return !!(await firstValueFrom(this.dialog.open(ConfirmDialog, { width: "460px", data }).afterClosed()));
  }
}
