import { Component, computed, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Language } from "../../services/language";
import { SendRequest } from "../../services/send-request";
import { ApiRoute } from "../../shared/ApiRoute";
import { formatDateTime } from "../../shared/date-format";
import { TaskRow, filterTasks } from "../task";

/**
 * The active tasks of the current user: the ones given to the user, the ones the user has taken, and
 * the ones of the user's groups that nobody has taken yet. The server sends them all at once, as the
 * jobs, so the list has no paging and is searched here. A task opens on a page of its own.
 */
@Component({
  selector: "app-tasks-page",
  standalone: false,
  templateUrl: "./tasks-page.html",
  styleUrl: "./tasks-page.css",
})
export class TasksPage {
  readonly rows = signal<TaskRow[]>([]);
  readonly search = signal("");
  readonly loading = signal(false);

  readonly shown = computed(() => filterTasks(this.rows(), this.search()));

  constructor(
    private sendRequest: SendRequest,
    private language: Language,
    private router: Router
  ) {
    this.load();
  }

  refresh(): void {
    this.load();
  }

  dateTime(value?: string | null): string {
    return value ? formatDateTime(value, this.language.current()) : "";
  }

  open(row: TaskRow): void {
    this.router.navigate(["/task", row.id]);
  }

  private load(): void {
    this.loading.set(true);
    this.sendRequest.get(ApiRoute.bpmProcessListTask)
      .then((rows: TaskRow[]) => this.rows.set(rows ?? []))
      .finally(() => this.loading.set(false));
  }
}
