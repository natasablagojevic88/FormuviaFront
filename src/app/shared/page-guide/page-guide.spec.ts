import { ComponentFixture, TestBed } from "@angular/core/testing";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";

import { GuideStep, PageGuide } from "./page-guide";
import { Translate } from "../../services/translate";
import { TranslatePipe } from "../translate-pipe";

const STEPS: GuideStep[] = [
  { title: "ui.step.roles", text: "ui.step.rolesText", link: "/role" },
  { title: "ui.step.users", text: "ui.step.usersText", link: "/appuser" },
];

describe("PageGuide", () => {
  let fixture: ComponentFixture<PageGuide>;
  let page: HTMLElement;

  async function show(inputs: { fixed?: boolean; openByDefault?: boolean | null }, stored?: "0" | "1"): Promise<void> {
    localStorage.clear();
    if (stored) {
      localStorage.setItem("formuvia.guide.test", stored);
    }
    await TestBed.configureTestingModule({
      declarations: [PageGuide, TranslatePipe],
      imports: [CommonModule, RouterModule.forRoot([])],
      providers: [{ provide: Translate, useValue: { get: (key: string) => key } }],
    }).compileComponents();
    fixture = TestBed.createComponent(PageGuide);
    fixture.componentRef.setInput("key", "test");
    fixture.componentRef.setInput("title", "ui.test.title");
    fixture.componentRef.setInput("steps", STEPS);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    page = fixture.nativeElement as HTMLElement;
  }

  afterEach(() => localStorage.clear());

  it("shows a fixed guide open, with nothing to fold it by, even after it was folded here before", async () => {
    await show({ fixed: true }, "0");
    expect(page.querySelector("details")).toBeNull();
    expect(page.querySelector(".guide-chevron")).toBeNull();
    expect(page.querySelector(".guide-title")?.textContent).toContain("ui.test.title");
    expect(page.querySelectorAll(".guide-list li").length).toBe(2);
  });

  it("folds an ordinary guide the way the user left it", async () => {
    await show({ openByDefault: true }, "0");
    const details = page.querySelector("details") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(page.querySelector(".guide-chevron")).not.toBeNull();
  });

  it("lets an ordinary guide wait until the page knows whether to open it", async () => {
    await show({ openByDefault: null });
    expect(page.querySelector(".guide")).toBeNull();
    fixture.componentRef.setInput("openByDefault", true);
    fixture.detectChanges();
    expect((page.querySelector("details") as HTMLDetailsElement).open).toBe(true);
  });
});
