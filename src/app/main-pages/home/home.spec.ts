import { NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import { vi } from "vitest";

import { Home } from "./home";
import { canOpen, hasCards, homeCards, HomeData, taskLink } from "./home-cards";
import { SendRequest } from "../../services/send-request";
import { Session, UserInfo } from "../../services/session";
import { Language } from "../../services/language";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { TranslatePipe } from "../../shared/translate-pipe";

/** Made-up start page: two tasks, one job, and three changes, the last of them a deleted record. */
const HOME: HomeData = {
  tasks: [
    {
      id: "t1",
      taskName: "Approve the invoice",
      enterTime: "2026-12-04T09:15:00",
      isAssignedByMe: true,
    },
    {
      id: "t2",
      taskName: "Check the partner",
      enterTime: "2026-12-03T14:00:00",
      isAssignedByMe: false,
    },
  ],
  jobs: [
    {
      name: "Daily turnover",
      status: "FAIL",
      lastEndDate: "2026-12-04T07:00:04",
    },
  ],
  tracks: [
    {
      id: "rec-1",
      modelId: "model-1",
      name: "Invoices",
      action: "UPDATE",
      changeTime: "2026-12-04T10:00:00",
    },
    {
      id: "rec-2",
      modelId: "model-2",
      name: "Partners",
      action: "INSERT",
      changeTime: "2026-12-04T09:00:00",
    },
    {
      id: "rec-3",
      modelId: "model-1",
      name: "Invoices",
      action: "DELETE",
      changeTime: "2026-12-04T08:00:00",
    },
  ],
};

const user = (urls: string[]): UserInfo => ({
  id: "u1",
  username: "ana",
  name: "Ana",
  surname: "Petrović",
  menu: urls.map((url) => ({ name: url, url, children: [] })),
});

describe("Home", () => {
  // opening a record loads the module of the table pages, whose table asks the screen about touch
  const matchMedia = window.matchMedia;
  beforeAll(() => {
    const none = () => {};
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: none,
        removeEventListener: none,
        addListener: none,
        removeListener: none,
      }) as unknown as MediaQueryList;
  });
  afterAll(() => {
    window.matchMedia = matchMedia;
  });

  let fixture: ComponentFixture<Home>;
  let page: HTMLElement;
  const get = vi.fn();
  const navigateByUrl = vi.fn();
  const open = vi.fn();
  const current = signal<UserInfo | null>(null);

  async function show(
    data: HomeData | Error,
    urls = ["/task/list", "/job/list"],
  ): Promise<void> {
    get.mockReset();
    if (data instanceof Error) {
      get.mockRejectedValue(data);
    } else {
      get.mockResolvedValue(data);
    }
    navigateByUrl.mockReset().mockResolvedValue(true);
    open.mockReset();
    current.set(user(urls));
    await TestBed.configureTestingModule({
      declarations: [Home, TranslatePipe],
      // the header and the guide of the shared module are not what is tested here
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SendRequest, useValue: { get } },
        { provide: Session, useValue: { user: current } },
        { provide: Router, useValue: { navigateByUrl } },
        { provide: MatDialog, useValue: { open } },
        { provide: Language, useValue: { current: () => "en-US" } },
        { provide: Translate, useValue: { get: (key: string) => key } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    fixture.detectChanges();
    page = fixture.nativeElement as HTMLElement;
  }

  const cardTitles = () =>
    Array.from(page.querySelectorAll(".card h2")).map((h) =>
      h.textContent?.trim(),
    );
  const rows = (card: number) =>
    Array.from(
      page.querySelectorAll(".card")[card].querySelectorAll("tbody tr"),
    ) as HTMLElement[];

  it("reads the start page in one call", async () => {
    await show(HOME);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(ApiRoute.home);
  });

  it("shows a card only when there is something in it", async () => {
    await show({ ...HOME, jobs: [] });
    expect(cardTitles()).toEqual(["ui.home.tasksTitle", "ui.home.tracksTitle"]);
  });

  it("always shows the card of tasks, saying when nothing waits", async () => {
    await show({ ...HOME, tasks: [] });
    expect(cardTitles()).toEqual([
      "ui.home.tasksTitle",
      "ui.home.jobsTitle",
      "ui.home.tracksTitle",
    ]);
    expect(page.querySelector(".card .card-empty")?.textContent).toContain(
      "ui.home.noTasks",
    );
    expect(page.querySelector(".card:first-child table")).toBeNull();
  });

  it("never shows the id of the record or of its table", async () => {
    await show(HOME);
    const text = page.querySelector(".card:last-child")!.textContent ?? "";
    expect(text).toContain("Invoices");
    expect(text).toContain("ui.home.action.UPDATE");
    for (const hidden of ["rec-1", "rec-2", "rec-3", "model-1", "model-2"]) {
      expect(text).not.toContain(hidden);
    }
  });

  it("opens a changed record in its form, locked, with its history", async () => {
    await show(HOME);
    rows(2)[0].click();
    // the form comes from a module loaded on demand, which takes longer than a second when every spec runs at once
    await vi.waitFor(() => expect(open).toHaveBeenCalledTimes(1), { timeout: 5000 });
    const data = open.mock.calls[0][1].data;
    expect(data).toMatchObject({
      modelId: "model-1",
      id: "rec-1",
      title: "Invoices",
      readOnly: true,
    });
    expect(data.historyUrl("rec-1")).toBe(
      ApiRoute.modelPreviewHistory("model-1", "rec-1"),
    );
    // the form is declared in the module of the table pages; without its injector its pipes are unknown
    expect(open.mock.calls[0][1].injector).toBeDefined();
  });

  it("does not try to open a deleted record", async () => {
    await show(HOME);
    const deleted = rows(2)[2];
    expect(deleted.classList.contains("open")).toBe(false);
    deleted.click();
    await fixture.whenStable();
    expect(open).not.toHaveBeenCalled();
  });

  it("opens a task, and the list of tasks from All", async () => {
    await show(HOME);
    rows(0)[1].click();
    // the task comes back here once it is decided, not to the list of tasks
    expect(navigateByUrl).toHaveBeenCalledWith("/task/t2", { state: { from: "/" } });
    (page.querySelector(".card .card-all") as HTMLButtonElement).click();
    expect(navigateByUrl).toHaveBeenCalledWith("/task/list");
  });

  it("offers the list of jobs only to whoever has it in the menu", async () => {
    await show(HOME, ["/task/list"]);
    const jobs = page.querySelectorAll(".card")[1];
    expect(jobs.querySelector(".card-all")).toBeNull();
    (jobs.querySelector("tbody tr") as HTMLElement).click();
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it("folds the guide while there is a card and opens it when there is none", async () => {
    await show(HOME);
    expect(fixture.componentInstance.guideOpen()).toBe(false);
    TestBed.resetTestingModule();
    await show({ tasks: [], jobs: [], tracks: [] });
    expect(cardTitles()).toEqual(["ui.home.tasksTitle"]);
    expect(fixture.componentInstance.guideOpen()).toBe(true);
  });

  it("still shows the guide when the start page could not be read", async () => {
    await show(new Error("offline"));
    await vi.waitFor(() =>
      expect(fixture.componentInstance.guideOpen()).toBe(true),
    );
  });
});

describe("home cards", () => {
  it("leads a task without an id to the list of tasks", () => {
    expect(taskLink({ id: "t1", taskName: "x" })).toBe("/task/t1");
    expect(taskLink({ taskName: "x" })).toBe("/task/list");
  });

  it("opens only a record that still exists", () => {
    expect(
      canOpen({ id: "r", modelId: "m", name: "x", action: "INSERT" }),
    ).toBe(true);
    expect(
      canOpen({ id: "r", modelId: "m", name: "x", action: "DELETE" }),
    ).toBe(false);
  });

  it("takes a missing list as an empty one", () => {
    expect(hasCards(homeCards(null))).toBe(false);
    expect(hasCards(homeCards({ jobs: [{ name: "x" }] }))).toBe(true);
  });
});
