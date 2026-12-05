import { Component, computed, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { Language } from "../../services/language";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ComboOption } from "../../shared/database-table";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { SelectOption } from "../../shared/search-select/search-select";
import { ChainLevel, chainLevels } from "../../shared/parent-chain";
import {
  PreviewColumn,
  hasOptions,
  hasTooManyDecimals,
  inputModeOf,
  inputTypeOf,
  isRequired,
  isWrongNumber,
  layoutOf,
  toFieldValue,
} from "../../model-preview/preview-form";
import { ShowTask, TASK_LIST, TaskAnswer, TaskDecision, answerData, fieldProblem, fieldText, returnTo, taskFields } from "../task";

/**
 * One task: the record it is about, laid out as the form design places its fields, and whether the
 * task is the user's own. A task of a group is taken from here, and given back to the group.
 *
 * Once the task is the user's, the fields it changes can be filled in and the task is decided:
 * accepted, rejected or forwarded to another user, with a comment. The record and the decision are
 * stored together, so nothing is saved until the decision is made.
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
  /**
   * The page the task was opened from, where "back" and a decided task lead: the start page, or the
   * list of tasks for everything else (a notification, an address typed in, a new tab). It is kept in
   * the state of the browser history, so it survives a reload of the task.
   */
  readonly from = returnTo(history.state);
  readonly backLabel = this.from === TASK_LIST ? "ui.task.toList" : "ui.task.toHome";

  readonly fields = computed(() => taskFields(this.task()?.form));
  readonly columnNumber = computed(() => layoutOf(this.fields()).columnNumber);
  readonly changes = computed(() => this.fields().some((field) => field.editable));

  /** Values of the fields the task changes, by column code; the other fields are only shown. */
  readonly values = signal<Record<string, any>>({});
  /** The values as they were read, so a field nothing has touched goes back as it came. */
  private loadedValues: Record<string, any> = {};

  readonly comment = signal("");
  /** The user the task is forwarded to; the cross of the list leaves null. */
  readonly forwardTo = signal<string | null>(null);
  /** Everyone the task can be forwarded to; read once the task is the user's. */
  readonly users = signal<SelectOption[]>([]);

  readonly hasOptions = hasOptions;
  readonly inputType = inputTypeOf;
  readonly inputMode = inputModeOf;
  readonly isRequired = isRequired;
  readonly wrongNumber = (column: PreviewColumn) => isWrongNumber(this.values()[column.code], column);
  readonly tooManyDecimals = (column: PreviewColumn) => hasTooManyDecimals(this.values()[column.code], column);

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

  setValue(code: string, value: any): void {
    this.values.update((values) => ({ ...values, [code]: value }));
  }

  back(): void {
    this.router.navigateByUrl(this.from);
  }

  text(field: PreviewColumn): string {
    return fieldText(field, this.language.current(), this.translate.get("ui.yes"), this.translate.get("ui.no"));
  }

  /**
   * Where a file of the record is downloaded from: through the task, because whoever has the task may
   * not have the view role of the table. The server gives it only to the user who has taken the task.
   */
  fileUrl(field: PreviewColumn): string | null {
    return this.task()?.isAssigned ? ApiRoute.bpmProcessDownloadFile(this.taskId(), field.code) : null;
  }

  gridColumn(field: PreviewColumn): string {
    return `${field.columnIndex ?? 1} / span ${field.colspan ?? 1}`;
  }

  gridRow(field: PreviewColumn): string {
    return String(field.rowIndex ?? 1);
  }

  /** A codebook that hangs off another table is chosen level by level, as on the form. */
  hasChain(column: PreviewColumn): boolean {
    return (column.parentListOfValues?.length ?? 0) > 0;
  }

  levels(column: PreviewColumn): ChainLevel[] {
    return chainLevels(
      column.parentListOfValues,
      { name: column.name, options: column.listOfValues ?? [] },
      this.task()?.form?.parentCodebook ?? {}
    );
  }

  options(column: PreviewColumn): SelectOption[] {
    return (column.listOfValues ?? []).map((option) => ({ value: String(option.value), label: option.option }));
  }

  decimalsMessage(column: PreviewColumn): string {
    return this.translate.get("ui.preview.tooManyDecimals").replace("{0}", String(column.length ?? ""));
  }

  /** A required field the task changes is still empty, or a number is not written right. */
  missing(column: PreviewColumn): boolean {
    return fieldProblem(column, this.values()[column.code]);
  }

  /** Accept and reject both store the record, so both wait for the fields to be filled in right. */
  /**
   * Accept and reject wait while a user is chosen under Forward to: that choice means the task goes on to
   * someone else, and accepting with it chosen once closed a task that was meant to be forwarded.
   */
  canDecide(): boolean {
    return !this.working() && !this.hasMissing() && !this.forwardTo();
  }

  hasMissing(): boolean {
    return this.fields().some((column) => this.missing(column));
  }

  canForward(): boolean {
    return !this.working() && !!this.forwardTo();
  }

  /** Takes the task from the group; the others of the group no longer get it. */
  take(): void {
    this.act(ApiRoute.bpmProcessTakeTask(this.taskId()), "ui.task.taken");
  }

  /** Gives the task back to its group. It is asked first: someone else may take it before the user does again. */
  giveBack(): void {
    this.confirm("ui.task.return", "ui.task.returnConfirm", false, () =>
      this.act(ApiRoute.bpmProcessReturnTask(this.taskId()), "ui.task.returned")
    );
  }

  accept(): void {
    if (this.canDecide()) {
      this.confirm("ui.task.accept", "ui.task.acceptConfirm", false, () => this.answer("ACCEPT", "ui.task.accepted"));
    }
  }

  reject(): void {
    if (this.canDecide()) {
      this.confirm("ui.task.reject", "ui.task.rejectConfirm", true, () => this.answer("REJECT", "ui.task.rejected"));
    }
  }

  /** Forwarding stores nothing of the record: what was typed into the fields is not kept. */
  forward(): void {
    if (!this.canForward()) {
      return;
    }
    const name = this.users().find((user) => user.value === this.forwardTo())?.label ?? "";
    this.confirm("ui.task.forward", "ui.task.forwardConfirm", false, () => this.answer("FORWARD", "ui.task.forwarded", name), name);
  }

  /** The answer ends the task for this user, so the list is where the user goes next. */
  private answer(status: TaskDecision, done: string, name = ""): void {
    if (this.working()) {
      return;
    }
    const comment = this.comment().trim();
    const body: TaskAnswer = {
      status,
      forwardUserId: status === "FORWARD" ? this.forwardTo() : null,
      comment: comment === "" ? null : comment,
      data: status === "FORWARD" ? {} : answerData(this.fields(), this.values(), this.loadedValues),
    };
    this.working.set(true);
    this.sendRequest.post(ApiRoute.bpmProcessAnswerTask(this.taskId()), body)
      .then(() => {
        this.notify.success(this.translate.get(done).replace("{0}", name));
        this.back();
      })
      .finally(() => this.working.set(false));
  }

  private confirm(title: string, message: string, danger: boolean, then: () => void, name?: string): void {
    const data: ConfirmDialogData = {
      title: this.translate.get(title),
      message: this.translate.get(message)
        .replace("{0}", this.task()?.taskName ?? "")
        .replace("{1}", name ?? ""),
      confirmText: this.translate.get(title),
      danger,
    };
    this.dialog.open(ConfirmDialog, { width: "460px", data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          then();
        }
      });
  }

  /** Take and give back answer with nothing, so the task is read again to show who it belongs to now. */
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
      .then((task: ShowTask) => {
        const values: Record<string, any> = {};
        taskFields(task?.form)
          .filter((column) => column.editable)
          .forEach((column) => (values[column.code] = toFieldValue(column.value, column, this.language.current())));
        this.values.set(values);
        this.loadedValues = { ...values };
        this.comment.set("");
        this.forwardTo.set(null);
        this.task.set(task);
        if (task?.isAssigned && this.users().length === 0) {
          this.readUsers();
        }
      });
  }

  /** Whom the task can be forwarded to; the list is not needed before the task is the user's. */
  private readUsers(): void {
    this.sendRequest.get(ApiRoute.bpmProcessAllUsers)
      .then((users: ComboOption[]) =>
        this.users.set((users ?? []).map((user) => ({ value: String(user.value), label: user.option })))
      );
  }
}
