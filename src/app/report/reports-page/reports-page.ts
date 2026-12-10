import { Component, signal, viewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import { ReportParametersDialog, ReportParametersDialogData } from "../report-parameters-dialog/report-parameters-dialog";
import { ReportJobsDialog, ReportJobsDialogData } from "../report-jobs-dialog/report-jobs-dialog";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { DataTable, RowAction } from "../../shared/data-table/data-table";
import { DatabaseColumn, DatabaseTable } from "../../shared/database-table";
import { ReportDialog, ReportDialogData } from "../report-dialog/report-dialog";
import { WebhookDialog, WebhookDialogData } from "../webhook-dialog/webhook-dialog";

@Component({
  selector: "app-reports-page",
  standalone: false,
  templateUrl: "./reports-page.html",
  styleUrl: "./reports-page.css",
})
export class ReportsPage {
  readonly groupId: string;
  readonly tableUrl: string;
  /** A row added straight in the list belongs to the group the page is showing. */
  readonly newRowValues: Record<string, string>;
  readonly groupName = signal("");
  /**
   * The row menu of a report leads to the parameters and to the jobs of that report, and a JSON report
   * also to the keys with which another system reads it (REST API).
   */
  readonly rowActions: RowAction[] = [];
  readonly title = signal("");
  private allColumns: DatabaseColumn[] = [];

  private readonly table = viewChild.required(DataTable);

  constructor(
    private dialog: MatDialog,
    private router: Router,
    route: ActivatedRoute,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.groupId = route.snapshot.paramMap.get("groupId") ?? "";
    this.tableUrl = ApiRoute.reportTable(this.groupId);
    this.newRowValues = { reportGroupId: this.groupId };
    this.rowActions.push({
      key: "parameters",
      label: this.translate.get("ui.reports.parameters"),
      icon: "fa-solid fa-sliders",
    });
    this.rowActions.push({
      key: "jobs",
      label: this.translate.get("ui.reports.jobs"),
      icon: "fa-solid fa-clock-rotate-left",
    });
    this.rowActions.push({
      key: "restApi",
      label: this.translate.get("ui.reports.restApi"),
      icon: "fa-solid fa-plug",
      // the server makes keys only for a report of the JSON kind, so the others do not offer it
      shownFor: (row: { type?: string }) => row.type === "JSON",
    });
    this.loadGroup();
  }

  /** The group itself, for the title: the table of its reports does not carry its name. */
  private loadGroup(): void {
    this.sendRequest.get(ApiRoute.reportGroupId(this.groupId))
      .then((group: { name: string }) => this.groupName.set(group?.name ?? ""));
  }

  back(): void {
    this.router.navigate(["/report-group"], { queryParams: { restore: "1" } });
  }

  /**
   * Which item of the row menu was chosen. Both open over the list (asked for: modals, not pages),
   * so closing one leaves the list as it was, with the report marked.
   */
  openAction(action: RowAction, row: { id: string; name?: string }): void {
    this.table().selectRow(row);
    if (action.key === "restApi") {
      const keys: WebhookDialogData = { kind: "report", targetId: row.id, name: row.name ?? "" };
      this.dialog.open(WebhookDialog, { width: "720px", data: keys, autoFocus: "first-heading" });
      return;
    }
    const data: ReportParametersDialogData & ReportJobsDialogData = { reportId: row.id, reportName: row.name };
    const options = { width: "1040px", data, autoFocus: "first-heading" as const };
    if (action.key === "jobs") {
      this.dialog.open(ReportJobsDialog, options);
      return;
    }
    this.dialog.open(ReportParametersDialog, options);
  }

  onLoaded(table: DatabaseTable<any>): void {
    this.title.set(table.name);
    this.allColumns = table.allColumns ?? table.column;
  }

  add(): void {
    this.openForm({ reportGroupId: this.groupId, columns: this.allColumns });
  }

  edit(row: { id: string }): void {
    this.openForm({ id: row.id, reportGroupId: this.groupId, columns: this.allColumns });
  }

  remove(row: { id: string }): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.deleteTitle"),
      message: this.translate.get("ui.reports.deleteConfirm"),
      confirmText: this.translate.get("ui.delete"),
      danger: true,
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.sendRequest.delete(ApiRoute.reportId(row.id))
          .then(() => {
            this.notify.success(this.translate.get("ui.deleted"));
            this.table().reload();
          });
      });
  }

  private openForm(data: ReportDialogData): void {
    this.dialog.open(ReportDialog, { width: "720px", data, autoFocus: "#name" })
      .afterClosed()
      .subscribe((saved?: { id: string } | false) => {
        if (!saved) {
          return;
        }
        this.notify.success(this.translate.get("ui.saved"));
        if (data.id) {
          // edit: only that row is refreshed, the table is not loaded again
          this.table().showChanged(saved);
        } else {
          this.table().showNew(saved.id);
        }
      });
  }
}
