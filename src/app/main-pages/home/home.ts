import {
  Component,
  computed,
  createNgModule,
  Injector,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { MenuItem, Session } from "../../services/session";
import { SendRequest } from "../../services/send-request";
import { Language } from "../../services/language";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { formatDateTime } from "../../shared/date-format";
import { GuideStep } from "../../shared/page-guide/page-guide";
import { JobLogStatus } from "../../job/jobs-page/jobs-page";
import {
  canOpen,
  hasCards,
  HomeData,
  homeCards,
  HomeTask,
  HomeTrack,
  taskLink,
} from "./home-cards";

/** Setting the application up, in the order the steps depend on each other; each one leads to its screen. */
const SETUP: GuideStep[] = [
  {
    title: "ui.home.setupRolesTitle",
    text: "ui.home.setupRoles",
    link: "/roles",
  },
  {
    title: "ui.home.setupUsersTitle",
    text: "ui.home.setupUsers",
    link: "/users",
  },
  {
    title: "ui.home.setupModelTitle",
    text: "ui.home.setupModel",
    link: "/model",
  },
  { title: "ui.home.setupSmtpTitle", text: "ui.home.setupSmtp", link: "/smtp" },
  {
    title: "ui.home.setupReportsTitle",
    text: "ui.home.setupReports",
    link: "/report-group",
  },
];

/** What someone who only enters and looks up data needs to know. */
const USE: GuideStep[] = [
  { title: "ui.home.use1Title", text: "ui.home.use1" },
  { title: "ui.home.use2Title", text: "ui.home.use2" },
  { title: "ui.home.use3Title", text: "ui.home.use3" },
  { title: "ui.home.use4Title", text: "ui.home.use4" },
];

/**
 * The first screen after signing in.
 *
 * On top, the cards of GET /api/home: the tasks waiting for this user, the jobs of the schedule and
 * the records this user changed lately. "My tasks" is always there, saying so when nothing waits, so
 * the user knows there is no task; any other card with nothing in it is not shown. Under them the guide:
 * whoever may set the application up gets the steps of the setup, everyone else a short word on how a
 * table works. The menu the server sent says which: a step is offered only when its screen is in the
 * menu of this user. The first steps are always open and cannot be folded (asked for); the guide of the
 * other users is folded while there is a card to look at, and open when there is none.
 */
@Component({
  selector: "app-home",
  standalone: false,
  templateUrl: "./home.html",
  styleUrl: "./home.css",
})
export class Home {
  /** The session comes a moment after the page; until then it is not known which guide belongs here. */
  readonly ready = computed(() => !!this.session.user());

  readonly name = computed(() => {
    const user = this.session.user();
    return [user?.name, user?.surname].filter(Boolean).join(" ");
  });

  readonly setup = computed(() =>
    SETUP.filter((step) => this.menuHas(step.link ?? "")),
  );
  readonly use = USE;

  /** null while the cards are on their way. */
  private readonly data = signal<HomeData | null>(null);
  readonly cards = computed(() => homeCards(this.data()));
  /** The cards show once GET /api/home has answered; "My tasks" is there even when empty. */
  readonly loaded = computed(() => this.data() !== null);
  /** Whether any card has something in it; the empty card of tasks does not count. */
  readonly anyCard = computed(() => hasCards(this.cards()));
  /**
   * The guide of a user who does not set the application up: folded under the cards, open when there
   * are none; it waits until that is known.
   */
  readonly guideOpen = computed(() =>
    this.data() === null ? null : !this.anyCard(),
  );

  readonly canOpen = canOpen;
  /** "All" leads to a list only when that list is in the menu of this user. */
  readonly hasTaskList = computed(() => this.menuHas("/task/list"));
  readonly hasJobList = computed(() => this.menuHas("/job/list"));

  constructor(
    private session: Session,
    private sendRequest: SendRequest,
    private router: Router,
    private dialog: MatDialog,
    private language: Language,
    private translate: Translate,
    private injector: Injector,
  ) {
    this.sendRequest
      .get(ApiRoute.home)
      .then((data: HomeData) => this.data.set(data ?? {}))
      // the error is shown by SendRequest; the page still shows its guide
      .catch(() => this.data.set({}));
  }

  dateTime(value?: string | null): string {
    return value ? formatDateTime(value, this.language.current()) : "";
  }

  statusText(status: JobLogStatus): string {
    return this.translate.get(`ui.jobs.status.${status}`);
  }

  /** The task goes back to the start page once it is decided (asked for), not to the list of tasks. */
  openTask(task: HomeTask): void {
    this.router.navigateByUrl(taskLink(task), { state: { from: "/" } });
  }

  openTasks(): void {
    this.router.navigateByUrl("/task/list");
  }

  openJobs(): void {
    this.router.navigateByUrl("/job/list");
  }

  /** The record is shown in the form of its table, locked; its history is in the ⋯ of the dialog. */
  async openRecord(track: HomeTrack): Promise<void> {
    if (!canOpen(track)) {
      return;
    }
    // the form belongs to the table pages, so it is loaded only when a record is opened. Its module comes
    // with it: the pipes and components of the form's template are known only through the module
    const [
      { ModelPreviewModule },
      { PreviewFormDialog },
      { DEFAULT_FORM_WIDTH },
    ] = await Promise.all([
      import("../../model-preview/model-preview-module"),
      import("../../model-preview/preview-form-dialog/preview-form-dialog"),
      import("../../model-preview/preview-form"),
    ]);
    const module = createNgModule(ModelPreviewModule, this.injector);
    this.dialog.open(PreviewFormDialog, {
      injector: module.injector,
      width: DEFAULT_FORM_WIDTH + "px",
      maxWidth: "95vw",
      data: {
        modelId: track.modelId,
        title: track.name,
        id: track.id,
        readOnly: true,
        historyUrl: (id: string) =>
          ApiRoute.modelPreviewHistory(track.modelId, id),
      },
    });
  }

  private menuHas(url: string): boolean {
    const walk = (items: MenuItem[]): boolean =>
      items.some((item) => item.url === url || walk(item.children ?? []));
    return walk(this.session.user()?.menu ?? []);
  }
}
