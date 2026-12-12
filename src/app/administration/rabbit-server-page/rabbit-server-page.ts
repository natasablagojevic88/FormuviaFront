import { Component, signal, viewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { DataTable, RowAction } from "../../shared/data-table/data-table";
import { GuideStep } from "../../shared/page-guide/page-guide";
import { DatabaseColumn, DatabaseTable } from "../../shared/database-table";
import { RabbitServerDialog, RabbitServerDialogData } from "../rabbit-server-dialog/rabbit-server-dialog";

/** The short guide above the list. */
const GUIDE: GuideStep[] = [
  { title: "ui.rabbitServer.guide1Title", text: "ui.rabbitServer.guide1" },
  { title: "ui.rabbitServer.guide2Title", text: "ui.rabbitServer.guide2" },
];

@Component({
  selector: "app-rabbit-server-page",
  standalone: false,
  templateUrl: "./rabbit-server-page.html",
  styleUrl: "./rabbit-server-page.css",
})
export class RabbitServerPage {
  readonly tableUrl = ApiRoute.rabbitmqServerTable;
  readonly title = signal("");
  readonly guide = GUIDE;
  /** Open while there is no server yet; unknown until the first page of the list comes. */
  readonly guideOpen = signal<boolean | null>(null);
  /** The row menu of a server offers a check of the connection the application holds to it. */
  readonly rowActions: RowAction[] = [];
  private allColumns: DatabaseColumn[] = [];

  private readonly table = viewChild.required(DataTable);

  constructor(
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.rowActions.push({
      key: "check-connection",
      label: this.translate.get("ui.rabbitServer.checkConnection"),
      icon: "fa-solid fa-plug-circle-check",
    });
  }

  /** A connection that does not work comes back as an error, shown like every other one. */
  checkConnection(row: { id: string }): void {
    this.sendRequest.get(ApiRoute.rabbitmqServerCheckConnection(row.id))
      .then(() => this.notify.success(this.translate.get("ui.rabbitServer.connectionWorks")));
  }

  onLoaded(table: DatabaseTable<any>): void {
    this.title.set(table.name);
    this.allColumns = table.allColumns ?? table.column;
    this.guideOpen.set(table.total === 0);
  }

  add(): void {
    this.openForm({ columns: this.allColumns });
  }

  edit(row: { id: string }): void {
    this.openForm({ id: row.id, columns: this.allColumns });
  }

  remove(row: { id: string }): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.deleteTitle"),
      message: this.translate.get("ui.rabbitServer.deleteConfirm"),
      confirmText: this.translate.get("ui.delete"),
      danger: true,
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.sendRequest.delete(ApiRoute.rabbitmqServerId(row.id))
          .then(() => {
            this.notify.success(this.translate.get("ui.deleted"));
            this.table().reload();
          });
      });
  }

  private openForm(data: RabbitServerDialogData): void {
    this.dialog.open(RabbitServerDialog, { width: "640px", data, autoFocus: "#name" })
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
