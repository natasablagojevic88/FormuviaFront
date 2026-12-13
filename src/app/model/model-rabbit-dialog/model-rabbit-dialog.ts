import { Component, Inject, signal, viewChild } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from "@angular/material/dialog";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { DataTable } from "../../shared/data-table/data-table";
import { DatabaseColumn, DatabaseTable } from "../../shared/database-table";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { GuideStep } from "../../shared/page-guide/page-guide";
import { ModelRabbitLink, ModelRabbitLinkDialog, ModelRabbitLinkDialogData } from "../model-rabbit-link-dialog/model-rabbit-link-dialog";

/** What a link does, in order. */
const STEPS: GuideStep[] = [1, 2, 3].map((n) => ({ title: `ui.modelRabbit.step${n}Title`, text: `ui.modelRabbit.step${n}` }));

export interface ModelRabbitDialogData {
  modelId: string;
  /** Name of the table, from the tree, so the head has it at once. */
  modelName?: string;
}

/**
 * RabbitMQ links of one table: each ties the table to a queue of its own on a RabbitMQ server. Saving a
 * link makes the queue, the exchange and the binding on the server; deleting it deletes them.
 * It opens over the tree of the model, like the import jobs.
 */
@Component({
  selector: "app-model-rabbit-dialog",
  standalone: false,
  templateUrl: "./model-rabbit-dialog.html",
})
export class ModelRabbitDialog {
  readonly modelId: string;
  readonly tableUrl: string;
  readonly modelName = signal("");
  readonly steps = STEPS;
  /** Open while the table has no link yet; unknown until the first page of the list comes. */
  readonly guideOpen = signal<boolean | null>(null);
  private allColumns: DatabaseColumn[] = [];

  private readonly table = viewChild.required(DataTable);

  constructor(
    @Inject(MAT_DIALOG_DATA) data: ModelRabbitDialogData,
    private dialogRef: MatDialogRef<ModelRabbitDialog, void>,
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate
  ) {
    this.modelId = data.modelId;
    this.modelName.set(data.modelName ?? "");
    this.tableUrl = ApiRoute.modelRabbitmqList(this.modelId);
  }

  close(): void {
    this.dialogRef.close();
  }

  onLoaded(table: DatabaseTable<any>): void {
    this.allColumns = table.allColumns ?? table.column;
    this.guideOpen.set(!table.total);
  }

  add(): void {
    this.openForm({ modelId: this.modelId, columns: this.allColumns });
  }

  /** The row holds every field of the link, so the form opens without a second call. */
  edit(row: ModelRabbitLink): void {
    this.openForm({ modelId: this.modelId, columns: this.allColumns, link: row });
  }

  remove(row: { id: string }): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.deleteTitle"),
      message: this.translate.get("ui.modelRabbit.deleteConfirm"),
      confirmText: this.translate.get("ui.delete"),
      danger: true,
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.sendRequest.delete(ApiRoute.modelRabbitmqId(row.id))
          .then(() => {
            this.notify.success(this.translate.get("ui.deleted"));
            this.table().reload();
          });
      });
  }

  private openForm(data: ModelRabbitLinkDialogData): void {
    this.dialog.open(ModelRabbitLinkDialog, { width: "760px", data, autoFocus: "first-heading" })
      .afterClosed()
      .subscribe((saved?: ModelRabbitLink | false) => {
        if (!saved) {
          return;
        }
        this.notify.success(this.translate.get("ui.saved"));
        if (data.link) {
          this.table().showChanged(saved);
        } else {
          this.table().showNew(saved.id!);
        }
      });
  }
}
