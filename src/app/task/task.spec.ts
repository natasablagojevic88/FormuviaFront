import { describe, expect, it } from "vitest";
import { PreviewColumn } from "../model-preview/preview-form";
import { TASK_LIST, TaskRow, answerData, fieldProblem, fieldText, filterTasks, returnTo, taskFields } from "./task";

const field = (column: Partial<PreviewColumn>): PreviewColumn =>
  ({ code: "f", name: "F", columnType: "STRING", rowIndex: 1, columnIndex: 1, ...column }) as PreviewColumn;

describe("tasks", () => {
  const rows: TaskRow[] = [
    { id: "1", taskName: "Approve the purchase", bpmGroup: "Managers" },
    { id: "2", taskName: "Pay the bill", bpmGroup: null },
  ];

  it("a task is found by its name or by its group", () => {
    expect(filterTasks(rows, "  ").length).toBe(2);
    expect(filterTasks(rows, "PAY").map((row) => row.id)).toEqual(["2"]);
    expect(filterTasks(rows, "manag").map((row) => row.id)).toEqual(["1"]);
  });

  it("the record shows the fields the form design places, in its order", () => {
    const fields = taskFields({
      fields: [
        field({ code: "id", rowIndex: 0, columnIndex: 0 }),
        field({ code: "b", rowIndex: 2 }),
        field({ code: "a", rowIndex: 1, columnIndex: 2 }),
        field({ code: "hidden", showable: false }),
      ],
    });
    expect(fields.map((item) => item.code)).toEqual(["a", "b"]);
    expect(taskFields(null)).toEqual([]);
  });

  it("a value is shown as the table shows it", () => {
    expect(fieldText(field({ columnType: "BOOLEAN", value: "true" }), "en-US", "Yes", "No")).toBe("Yes");
    expect(fieldText(field({ columnType: "BOOLEAN", value: null }), "en-US", "Yes", "No")).toBe("No");
    expect(fieldText(field({ value: "k2", listOfValues: [{ value: "k2", option: "Second" }] }), "en-US", "", "")).toBe("Second");
    expect(fieldText(field({ columnType: "BIGDECIMAL", value: "1234.5", length: 2 }), "sr-Latn-RS", "", "")).toBe("1.234,50");
    expect(fieldText(field({ columnType: "LOCALDATE", value: "2026-11-30" }), "sr-Latn-RS", "", "")).toBe("30.11.2026");
    expect(fieldText(field({ columnType: "FILE", value: { id: "x", fileName: "offer.pdf" } }), "en-US", "", "")).toBe("offer.pdf");
    expect(fieldText(field({ value: null }), "en-US", "", "")).toBe("");
  });

  it("only a field the task changes can stop the decision", () => {
    const required = field({ editable: true, nullable: false });
    expect(fieldProblem(required, "")).toBe(true);
    expect(fieldProblem(required, "x")).toBe(false);
    expect(fieldProblem(field({ editable: false, nullable: false }), "")).toBe(false);
    expect(fieldProblem(field({ editable: true, nullable: false, columnType: "BOOLEAN" }), false)).toBe(false);
    expect(fieldProblem(field({ editable: true, columnType: "INTEGER" }), "12a")).toBe(true);
  });

  it("the answer carries the changed fields as text, the untouched ones as they came", () => {
    const fields = [
      field({ code: "note", editable: true, value: "old" }),
      field({ code: "at", editable: true, columnType: "LOCALDATETIME", value: "2026-12-01T10:15:30" }),
      field({ code: "ok", editable: true, columnType: "BOOLEAN", value: true }),
      field({ code: "price", editable: true, columnType: "BIGDECIMAL", length: 2, value: 5 }),
      field({ code: "name", editable: false, value: "kept out" }),
    ];
    const loaded = { note: "old", at: "2026-12-01T10:15", ok: true, price: "5,00" };
    const values = { ...loaded, note: "  new  ", price: "7,5" };
    expect(answerData(fields, values, loaded)).toEqual({
      note: "new",
      at: "2026-12-01T10:15:30",
      ok: "true",
      price: "7.5",
    });
  });
});

describe("returnTo", () => {
  it("goes back to the page the task was opened from", () => {
    expect(returnTo({ from: "/" })).toBe("/");
  });

  it("goes back to the list of tasks when nothing says where the task came from", () => {
    expect(returnTo(null)).toBe(TASK_LIST);
    expect(returnTo({})).toBe(TASK_LIST);
    expect(returnTo({ navigationId: 3 })).toBe(TASK_LIST);
  });

  it("never leads out of the application", () => {
    expect(returnTo({ from: "https://example.com" })).toBe(TASK_LIST);
    expect(returnTo({ from: "//example.com" })).toBe(TASK_LIST);
    expect(returnTo({ from: 42 })).toBe(TASK_LIST);
  });
});
