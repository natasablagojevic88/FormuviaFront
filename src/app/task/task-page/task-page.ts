import { Component, computed, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { Language } from "../../services/language";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { PreviewColumn, layoutOf } from "../../model-preview/preview-form";
import { ShowTask, fieldText, taskFields } from "../task";

/**
 * One task: the record it is about, laid out as the form design places its fields, and whether the
 * task is the user's own. A task of a group is taken from here, and given back to the group.
 * The fields the task may change are marked; they become editable once the task is the user's.
 */
@Component({
  selector: "app-task-page",
  standalone: false,
  templateUrl: "./task-page.html",
  styleUrl: "./task-page.css",
})
export class TaskPage {
  readonly taskId = signal("");
  readonly task = signal<ShowTask | null>(null);
  readonly loading = signal(false);
  /** The task could not be read: it has ended, it is someone else's, or it does not exist. */
  readonly failed = signal(false);
  readonly working = signal(false);

  readonly fields = computed(() => taskFields(this.task()?.form));
  readonly columnNumber = computed(() => layoutOf(this.fields()).columnNumber);
  readonly changes = computed(() => this.fields().some((field) => field.editable));

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate,
    private language: Language
  ) {
    this.route.paramMap.subscribe((params) => {
      this.taskId.set(params.get("taskId") ?? "");
      this.load();
    });
  }

  back(): void {
    this.router.navigate(["/task/list"]);
  }

  text(field: PreviewColumn): string {
    return fieldText(field, this.language.current(), this.translate.get("ui.yes"), this.translate.get("ui.no"));
  }

  gridColumn(field: PreviewColumn): string {
    return `${field.columnIndex ?? 1} / span ${field.colspan ?? 1}`;
  }

  gridRow(field: PreviewColumn): string {
    return String(field.rowIndex ?? 1);
  }

  /** Takes the task from the group; the others of the group no longer get it. */
  take(): void {
    this.act(ApiRoute.bpmProcessTakeTask(this.taskId()), "ui.task.taken");
  }

  /** Gives the task back to its group. It is asked first: someone else may take it before the user does again. */
  giveBack(): void {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.task.return"),
      message: this.translate.get("ui.task.returnConfirm").replace("{0}", this.task()?.taskName ?? ""),
      confirmText: this.translate.get("ui.task.return"),
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.act(ApiRoute.bpmProcessReturnTask(this.taskId()), "ui.task.returned");
        }
      });
  }

  /** Both answers are empty, so the task is read again to show who it belongs to now. */
  private act(url: string, done: string): void {
    if (this.working()) {
      return;
    }
    this.working.set(true);
    this.sendRequest.post(url, null)
      .then(() => {
        this.notify.success(this.translate.get(done));
        return this.read();
      })
      .finally(() => this.working.set(false));
  }

  private load(): void {
    this.task.set(null);
    this.failed.set(false);
    this.loading.set(true);
    this.read()
      .catch((error) => {
        this.failed.set(true);
        throw error;
      })
      .finally(() => this.loading.set(false));
  }

  private read(): Promise<void> {
    return this.sendRequest.get(ApiRoute.bpmProcessShowTask(this.taskId()))
      .then((task: ShowTask) => this.task.set(task));
  }
}
