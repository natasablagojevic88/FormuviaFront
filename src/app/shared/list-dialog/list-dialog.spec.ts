import { ComponentFixture, TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { ListDialog } from "./list-dialog";
import { Language } from "../../services/language";
import { Translate } from "../../services/translate";
import { TranslatePipe } from "../translate-pipe";

describe("ListDialog", () => {
  let fixture: ComponentFixture<ListDialog>;
  let page: HTMLElement;

  async function show(inputs: Record<string, unknown>): Promise<void> {
    await TestBed.configureTestingModule({
      declarations: [ListDialog, TranslatePipe],
      providers: [
        { provide: Language, useValue: { current: () => "sr-Latn-RS" } },
        { provide: Translate, useValue: { get: (key: string) => key } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ListDialog);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    page = fixture.nativeElement as HTMLElement;
  }

  it("says in its head what the list belongs to, with Add and the guide of the list", async () => {
    await show({ title: "Promet po partneru — Poslovi", subtitle: "Kada izveštaj ide sam", guide: "reportJobs" });
    expect(page.querySelector(".fd-title")?.textContent).toContain("Promet po partneru — Poslovi");
    expect(page.querySelector(".fd-subtitle")?.textContent).toContain("Kada izveštaj ide sam");
    expect(page.querySelector(".add-button")).not.toBeNull();
    // the Serbian guide, at the part about the jobs of a report
    expect(page.querySelector<HTMLAnchorElement>(".guide-link")?.href).toContain("sr/reports.html#poslovi-izvestaj-koji-ide-sam");
  });

  it("asks the list to add, and to close from the cross and from Close alike", async () => {
    await show({ title: "x" });
    const add = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.add.subscribe(add);
    fixture.componentInstance.closed.subscribe(closed);
    page.querySelector<HTMLButtonElement>(".add-button")!.click();
    page.querySelector<HTMLButtonElement>(".fd-close")!.click();
    page.querySelector<HTMLButtonElement>(".fd-footer button")!.click();
    expect(add).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(2);
  });

  it("has no Add and no link to the guide when the list does not ask for them", async () => {
    await show({ title: "x", canAdd: false });
    expect(page.querySelector(".add-button")).toBeNull();
    expect(page.querySelector(".guide-link")).toBeNull();
  });
});
