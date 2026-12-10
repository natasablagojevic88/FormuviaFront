import { Component, Inject, signal, viewChild } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { DataTable, RowAction } from "../../shared/data-table/data-table";
import { DatabaseColumn, DatabaseTable } from "../../shared/database-table";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { JobDialog, JobDialogData, JobItemRow } from "../job-dialog/job-dialog";
import { WebhookDialog, WebhookDialogData } from "../webhook-dialog/webhook-dialog";
import { ReportType } from "../report-dialog/report-dialog";

/** Key of the item of the row menu that opens the keys of the webhook of that job. */
const WEBHOOK_ACTION = "webhook";

export interface ReportJobsDialogData {
  reportId: string;
  /** Name of the report, from its row, so the head has it at once. */
  reportName?: string;
}

/**
 * The jobs of one report, over the list of the reports of its group (asked for: a modal, not a page
 * of its own). A job is added and changed, and its webhook keys read, in dialogs over this one.
 */
@Component({
  selector: "app-report-jobs-dialog",
  standalone: false,
  templateUrl: "./report-jobs-dialog.html",
})
export class ReportJobsDialog {
  readonly tableUrl: string;
  /** A row added straight in the list belongs to the report the dialog is showing. */
  readonly newRowValues: Record<string, string>;
  readonly reportName = signal("");
  /** The kind of the report: it decides what a job may do with it. */
  readonly reportType = signal<ReportType | undefined>(undefined);
  readonly title = signal("");
  /** The keys of the webhook belong to a job, so they are reached from the row of that job. */
  readonly rowActions: RowAction[];
  private allColumns: DatabaseColumn[] = [];

  private readonly table = viewChild.required(DataTable);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ReportJobsDialogData,
    private dialogRef: MatDialogRef<ReportJobsDialog, void>,
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.tableUrl = ApiRoute.reportJobTable(data.reportId);
    this.newRowValues = { reportId: data.reportId };
    this.reportName.set(data.reportName ?? "");
    this.rowActions = [{ key: WEBHOOK_ACTION, label: translate.get("ui.webhook.title"), icon: "fa-solid fa-link" }];
    this.loadReport();
  }

  /** The report itself: the table of its jobs carries neither its name nor its kind. */
  private loadReport(): void {
    this.sendRequest.get(ApiRoute.reportId(this.data.reportId))
      .then((report: { name: string; type?: ReportType }) => {
        this.reportName.set(report?.name ?? this.reportName());
        this.reportType.set(report?.type);
      });
  }

  /** An item of the row menu: so far only the keys of the webhook of that job. */
  rowAction(event: { action: RowAction; row: JobItemRow }): void {
    if (event.action.key !== WEBHOOK_ACTION) {
      return;
    }
    const data: WebhookDialogData = { kind: "job", targetId: event.row.id ?? "", name: event.row.name ?? "" };
    this.dialog.open(WebhookDialog, { width: "720px", data, autoFocus: "first-heading" });
  }

  close(): void {
    this.dialogRef.close();
  }

  onLoaded(table: DatabaseTable<any>): void {
    this.title.set(table.name);
    this.allColumns = table.allColumns ?? table.column;
  }

  add(): void {
    this.openForm({ reportId: this.data.reportId, columns: this.allColumns, reportType: this.reportType() });
  }

  /** The row holds every field of the job, the cron among them, so the form opens without a second call. */
  edit(row: JobItemRow): void {
    this.openForm({ reportId: this.data.reportId, columns: this.allColumns, reportType: this.reportType(), job: row });
  }

  remove(row: { id: string }): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.deleteTitle"),
      message: this.translate.get("ui.reportJobs.deleteConfirm"),
      confirmText: this.translate.get("ui.delete"),
      danger: true,
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.sendRequest.delete(ApiRoute.reportJobId(row.id))
          .then(() => {
            this.notify.success(this.translate.get("ui.deleted"));
            this.table().reload();
          });
      });
  }

  private openForm(data: JobDialogData): void {
    // the name of a saved job is only read, so the cursor is not put into it
    this.dialog.open(JobDialog, { width: "760px", data, autoFocus: data.job ? "first-heading" : "#name" })
      .afterClosed()
      .subscribe((saved?: { id: string } | false) => {
        if (!saved) {
          return;
        }
        this.notify.success(this.translate.get("ui.saved"));
        if (data.job) {
          // edit: only that row is refreshed, the table is not loaded again
          this.table().showChanged(saved);
        } else {
          this.table().showNew(saved.id);
        }
      });
  }
}
