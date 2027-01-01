import { describe, expect, it } from "vitest";
import { asColumnType, PreviewColumn, savedFieldValue, toFieldValue } from "./preview-form";

const field = (column: Partial<PreviewColumn>): PreviewColumn =>
  ({ code: "f", name: "F", columnType: "STRING", rowIndex: 1, columnIndex: 1, ...column }) as PreviewColumn;

/** Saves the field with what it showed on arrival, or with what was typed in afterwards. */
const save = (column: PreviewColumn, options: { typed?: any; isNew?: boolean; required?: boolean } = {}) => {
  const shown = toFieldValue(column.value, column, "en-US");
  const value = "typed" in options ? options.typed : shown;
  const arrived = { shown, value: column.value ?? null };
  return savedFieldValue(value, arrived, column, options.isNew ?? false, options.required ?? false);
};

describe("value of a form field for saving", () => {
  it("a field nothing has touched keeps what it does not show", () => {
    expect(save(field({ columnType: "LOCALDATETIME", value: "2026-12-27T10:15:42" }))).toBe("2026-12-27T10:15:42");
    expect(save(field({ columnType: "LOCALTIME", value: "10:15:42" }))).toBe("10:15:42");
    expect(save(field({ columnType: "BIGDECIMAL", length: 2, value: 5.678 }))).toBe("5.678");
    expect(save(field({ value: " kept " }))).toBe(" kept ");
    expect(save(field({ value: null }))).toBeNull();
  });

  it("a changed field sends what stands in it", () => {
    const at = field({ columnType: "LOCALDATETIME", value: "2026-12-27T10:15:42" });
    expect(save(at, { typed: "2026-12-28T09:00" })).toBe("2026-12-28T09:00");
    expect(save(at, { typed: "" })).toBeNull();
  });

  it("an empty yes/no stays empty, except where the form has to give a value", () => {
    const empty = field({ columnType: "BOOLEAN", value: null });
    expect(save(empty)).toBeNull();
    expect(save(empty, { isNew: true })).toBe("false");
    expect(save(empty, { required: true })).toBe("false");
    expect(save(empty, { typed: true })).toBe("true");
    expect(save(field({ columnType: "BOOLEAN", value: false }))).toBe("false");
  });

  it("a file nothing has touched goes back whole", () => {
    const file = { id: "x", fileName: "offer.pdf" };
    expect(save(field({ columnType: "FILE", value: file }))).toBe(file);
  });
});

describe("value of another kind than the column", () => {
  const at = "2027-01-01T22:29:35.377913";

  it("select now() on a date column is saved as a date", () => {
    const date = field({ columnType: "LOCALDATE" });
    expect(save({ ...date, value: asColumnType(at, date) }, { isNew: true })).toBe("2027-01-01");
  });

  it("a date and time keeps its seconds, and a bare date gets a time", () => {
    const dateTime = field({ columnType: "LOCALDATETIME" });
    expect(asColumnType(at, dateTime)).toBe(at);
    expect(asColumnType("2027-01-01", dateTime)).toBe("2027-01-01T00:00:00");
  });

  it("a time column takes only the time", () => {
    const time = field({ columnType: "LOCALTIME" });
    expect(asColumnType(at, time)).toBe("22:29:35.377913");
    expect(asColumnType("10:15:42", time)).toBe("10:15:42");
  });

  it("text that looks like a date, and an empty value, stay as they are", () => {
    expect(asColumnType(at, field({}))).toBe(at);
    expect(asColumnType(null, field({ columnType: "LOCALDATE" }))).toBeNull();
  });
});
