import { Component, signal } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { Language } from "../../services/language";
import { SendRequest } from "../../services/send-request";
import { formatDateTime } from "../date-format";
import { ProcessRunDialog, ProcessRunDialogData } from "./process-run-dialog";
import { ProcessRun, ProcessRunDetail, newestFirst } from "./process-run";

/**
 * The processes started on one record, sliding in from the right like the history of a row.
 * A run opens in a dialog, drawn as the process is drawn in the designer.
 */
@Component({
  selector: "app-process-panel",
  standalone: false,
  templateUrl: "./process-panel.html",
  styleUrl: "./process-panel.css",
})
export class ProcessPanel {
  readonly open = signal(false);
  readonly title = signal("");
  readonly loading = signal(false);
  readonly runs = signal<ProcessRun[]>([]);
  /** The run being read; its row shows a spinner meanwhile. */
  readonly opening = signal<string | null>(null);

  private runUrl: (runId: string) => string = () => "";

  constructor(
    private sendRequest: SendRequest,
    private dialog: MatDialog,
    private language: Language
  ) {}

  /** Opens the panel on the list of runs of a record; runUrl gives the path to the steps of one run. */
  show(listUrl: string, runUrl: (runId: string) => string, title: string): void {
    this.runUrl = runUrl;
    this.title.set(title);
    this.runs.set([]);
    this.open.set(true);
    this.loading.set(true);
    this.sendRequest.get(listUrl)
      .then((runs: ProcessRun[]) => this.runs.set(newestFirst(runs)))
      .finally(() => this.loading.set(false));
  }

  /** The panel steps aside while the run is open (it would cover the dialog) and comes back after. */
  showRun(run: ProcessRun): void {
    if (this.opening()) {
      return;
    }
    this.opening.set(run.id);
    this.sendRequest.get(this.runUrl(run.id))
      .then((detail: ProcessRunDetail) => {
        const data: ProcessRunDialogData = { run: detail, title: this.title() };
        this.open.set(false);
        this.dialog.open(ProcessRunDialog, { width: "min(1400px, 96vw)", data, autoFocus: false })
          .afterClosed()
          .subscribe(() => this.open.set(true));
      })
      .finally(() => this.opening.set(null));
  }

  close(): void {
    this.open.set(false);
  }

  time(value: string | null): string {
    return value ? formatDateTime(value, this.language.current()) : "";
  }
}
