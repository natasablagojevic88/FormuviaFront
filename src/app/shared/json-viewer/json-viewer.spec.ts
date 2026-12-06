import { ComponentFixture, TestBed } from "@angular/core/testing";
import { CommonModule } from "@angular/common";

import { CHILDREN_STEP, JsonViewer, TREE_LIMIT } from "./json-viewer";
import { Language } from "../../services/language";
import { Notify } from "../../services/notify";
import { Translate } from "../../services/translate";
import { TranslatePipe } from "../translate-pipe";

const INVOICES = '[{"number": "2026-17", "amount": 184500.00, "partner": {"name": "Mega d.o.o.", "city": "Novi Sad"}}, '
  + '{"number": "2026-18", "amount": 9900.00, "partner": {"name": "Alfa a.d.", "city": "Niš"}}]';

describe("JsonViewer", () => {
  let fixture: ComponentFixture<JsonViewer>;
  let viewer: JsonViewer;
  let page: HTMLElement;
  const success = vi.fn();

  async function show(text: string): Promise<void> {
    await TestBed.configureTestingModule({
      declarations: [JsonViewer, TranslatePipe],
      imports: [CommonModule],
      providers: [
        { provide: Translate, useValue: { get: (key: string) => key } },
        { provide: Language, useValue: { current: () => "en-US" } },
        { provide: Notify, useValue: { success } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(JsonViewer);
    fixture.componentRef.setInput("text", text);
    fixture.componentRef.setInput("fileName", "Invoices");
    fixture.detectChanges();
    viewer = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
  }

  const keys = () => [...page.querySelectorAll(".jv-key")].map((key) => key.textContent);

  it("shows the top and the level under it, deeper objects closed with what they hold", async () => {
    await show(INVOICES);
    // the two invoices are open, their partners are not
    expect(keys()).toEqual(['"number"', '"amount"', '"partner"', '"number"', '"amount"', '"partner"']);
    expect([...page.querySelectorAll(".jv-count")].map((count) => count.textContent?.trim()))
      .toEqual(["ui.jsonViewer.fields", "ui.jsonViewer.fields"]);
    // the number as it came, not 184500
    expect(page.querySelector(".jv-number")?.textContent).toBe("184500.00");
    expect(page.querySelector(".jv-foot")?.textContent).toContain("ui.jsonViewer.items");
    // the open array at the top says how many items it holds; objects do not get the number
    expect([...page.querySelectorAll(".jv-size")].map((size) => size.textContent)).toEqual(["2"]);
  });

  it("opens and closes an object, and all at once", async () => {
    await show(INVOICES);
    (page.querySelector(".jv-count") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(keys()).toContain('"city"');

    viewer.closeAll();
    fixture.detectChanges();
    expect(keys()).toEqual([]);

    viewer.openAll();
    fixture.detectChanges();
    expect(keys().filter((key) => key === '"city"').length).toBe(2);
  });

  it("the text view numbers the lines of the indented document", async () => {
    await show('{"a":[1,2]}');
    viewer.mode.set("text");
    fixture.detectChanges();
    expect([...page.querySelectorAll(".jv-lines li")].map((line) => line.textContent))
      .toEqual(["{", '  "a": [', "    1,", "    2", "  ]", "}"]);
  });

  it("a long array is drawn a part at a time", async () => {
    await show(JSON.stringify(Array.from({ length: CHILDREN_STEP + 5 }, (_, i) => i)));
    expect(page.querySelectorAll(".jv-number").length).toBe(CHILDREN_STEP);
    (page.querySelector(".jv-more .jv-count") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(page.querySelectorAll(".jv-number").length).toBe(CHILDREN_STEP + 5);
  });

  it("text that cannot be read, or is too big, is shown as text", async () => {
    await show("not json");
    expect(viewer.showTree()).toBe(false);
    expect(page.querySelector(".jv-lines")?.textContent).toContain("not json");
    expect(page.querySelector(".jv-modes")).toBeNull();

    fixture.componentRef.setInput("text", `["${"x".repeat(TREE_LIMIT)}"]`);
    fixture.detectChanges();
    expect(viewer.showTree()).toBe(false);
    expect(page.querySelector(".jv-note")).not.toBeNull();
  });

  it("copies the indented document", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await show('{"a":1}');
    viewer.copy();
    await Promise.resolve();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith('{\n  "a": 1\n}');
    expect(success).toHaveBeenCalledWith("ui.jsonViewer.copied");
  });
});
