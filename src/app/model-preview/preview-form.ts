import { ColumnCondition, ColumnType, ComboOption, FileValue, fileId, ParentLevel } from "../shared/database-table";
import { hasConditions } from "../shared/column-conditions";
import { isDecimalType, isNumberText, parseDecimalText, toDecimalText, tooManyDecimals } from "../shared/number-format";

/** The id column and the column that links to the parent row; the server adds them before the fields. */
export const PREVIEW_ID_FIELD = "id";
export const PREVIEW_PARENT_FIELD = "parent";

/**
 * One field of the form, as GET /api/preview/form/... returns it (ModelColumnPreviewDTO).
 * The name is already translated on the server, and rowIndex, columnIndex and colspan are the place
 * of the field in the dialog grid, as set in the form design.
 */
export interface PreviewColumn {
  code: string;
  name: string;
  columnType: ColumnType;
  length?: number;
  nullable?: boolean;
  editable?: boolean;
  /** false: the field is not drawn on the form, but its value stays in the record. */
  showable?: boolean;
  value?: any;
  listOfValues?: ComboOption[];
  /** Codebook this field points at. */
  modelId?: string;
  /** Levels above that codebook, bottom-up; the field itself is the last, lowest level. */
  parentListOfValues?: ParentLevel[];
  textArea?: boolean;
  rowIndex?: number;
  columnIndex?: number;
  colspan?: number;
  /** Conditions over other fields of this form: while they hold, the field is drawn or can be changed. */
  conditions?: ColumnCondition[];
  /**
   * Name of the function of the database the form design put on this field. While it is there, every
   * change of the field sends the record to the server, which comes back with the values it worked out.
   */
  changeValueFunction?: string | null;
}

/**
 * What GET /api/preview/form/... returns: the fields of the form, and the records of every codebook
 * above them, sent once per model instead of once per field.
 */
export interface ObjectForm {
  fields: PreviewColumn[];
  parentCodebook?: Record<string, ComboOption[]>;
}

/** Starting width of the dialog, until the layout of the fields is known. */
export const DEFAULT_FORM_WIDTH = 800;

/** Grid of the dialog: number of columns and rows, and the width in pixels. */
export interface FormLayout {
  columnNumber: number;
  rowNumber: number;
  width: number;
}

/**
 * A field is part of the form when it has a place in the grid (a row and a column). A field without
 * one - the id, the link to the parent row, and any other field the server sends without a place -
 * is not shown, but its value stays in the record and is sent when it is saved.
 *
 * A field the design does not show (showable = false) is left out as well, unless a condition says
 * when it is shown: a condition is the more exact word about the field, so it then decides.
 */
export function hasPlace(column: PreviewColumn): boolean {
  return (column.rowIndex ?? 0) > 0 && (column.columnIndex ?? 0) > 0
    && (column.showable !== false || hasConditions(column.conditions, "SHOWABLE"));
}

/** A field has a list of values when it is a codebook or when its list is given by a query. */
export function hasOptions(column: PreviewColumn): boolean {
  return (column.listOfValues?.length ?? 0) > 0;
}

/** A field the design made required: the column does not allow an empty value (nullable = false). */
export function isRequired(column: PreviewColumn): boolean {
  return column.nullable === false;
}

/**
 * The layout is worked out from the fields themselves, because the form from the server does not carry
 * the number of columns and rows or the dialog width. Columns and rows count from 1, as in the form design.
 */
export function layoutOf(columns: PreviewColumn[]): FormLayout {
  let columnNumber = 1;
  let rowNumber = 1;

  columns.forEach((column) => {
    const from = column.columnIndex ?? 1;
    const span = column.colspan ?? 1;
    columnNumber = Math.max(columnNumber, from + span - 1);
    rowNumber = Math.max(rowNumber, column.rowIndex ?? 1);
  });

  columnNumber = Math.min(12, columnNumber);

  return { columnNumber, rowNumber, width: Math.min(1200, 360 * columnNumber + 60) };
}

/** Fields are shown top to bottom, then left to right - it matters on a phone, where the grid is one column. */
export function sortByPlace(columns: PreviewColumn[]): PreviewColumn[] {
  return [...columns].sort(
    (a, b) => (a.rowIndex ?? 1) - (b.rowIndex ?? 1) || (a.columnIndex ?? 1) - (b.columnIndex ?? 1)
  );
}

/**
 * Type of the entry field; the same as in the table. A decimal number goes as text, because a
 * type="number" field does not accept a comma from a Serbian keyboard.
 */
export function inputTypeOf(column: PreviewColumn): string {
  switch (column.columnType) {
    case "LOCALDATE":
      return "date";
    case "LOCALDATETIME":
      return "datetime-local";
    case "LOCALTIME":
      return "time";
    case "INTEGER":
    case "LONG":
      return "number";
    default:
      return "text";
  }
}

/** Keyboard on a phone: decimal for BIGDECIMAL, numeric for whole numbers. */
export function inputModeOf(column: PreviewColumn): string | null {
  if (isDecimalType(column.columnType)) {
    return "decimal";
  }
  return column.columnType === "INTEGER" || column.columnType === "LONG" ? "numeric" : null;
}

/** The number is not typed correctly (a letter, two separators, only a minus...). */
export function isWrongNumber(value: any, column: PreviewColumn): boolean {
  if (column.columnType !== "BIGDECIMAL" && column.columnType !== "INTEGER" && column.columnType !== "LONG") {
    return false;
  }
  return !isNumberText(value === null || value === undefined ? "" : String(value), column.columnType);
}

/** More decimals than the column holds: the database would round it silently, so it is said here. */
export function hasTooManyDecimals(value: any, column: PreviewColumn): boolean {
  if (column.columnType !== "BIGDECIMAL") {
    return false;
  }
  return tooManyDecimals(value === null || value === undefined ? "" : String(value), column.length);
}

/**
 * A value as the kind of its column. A default value query or a change function may answer with
 * another kind - select now() on a date column gives a time as well - and a field nothing has touched
 * is sent back as it arrived, so the value is put right the moment it comes in.
 */
export function asColumnType(value: any, column: PreviewColumn): any {
  if (typeof value !== "string") {
    return value;
  }
  const parts = /^(\d{4}-\d{2}-\d{2})(?:[T ](.+))?$/.exec(value);
  if (!parts) {
    return value;
  }
  switch (column.columnType) {
    case "LOCALDATE":
      return parts[1];
    case "LOCALDATETIME":
      return parts[2] ? value : `${parts[1]}T00:00:00`;
    case "LOCALTIME":
      return parts[2] ?? value;
    default:
      return value;
  }
}

/** Value from the server -> value in the field (fields work with text, the switch with a boolean). */
export function toFieldValue(value: any, column: PreviewColumn, language: string): any {
  if (column.columnType === "BOOLEAN") {
    return value === true || value === "true";
  }
  if (value === null || value === undefined) {
    return "";
  }
  if (isDecimalType(column.columnType)) {
    // a decimal is shown with the separator of the language and with as many decimals as the column holds
    return toDecimalText(value, language, column.length);
  }
  if (column.columnType === "LOCALDATETIME") {
    return String(value).substring(0, 16);
  }
  if (column.columnType === "LOCALDATE") {
    return String(value).substring(0, 10);
  }
  if (column.columnType === "LOCALTIME") {
    return String(value).substring(0, 5);
  }
  // a file keeps the whole record the server sent, so the field can show its name
  if (column.columnType === "FILE") {
    return value;
  }
  return String(value);
}

/**
 * Value from the field -> value sent to the server; an empty field is null. Every value goes as
 * text: the server reads it into the kind the column holds, and a number written out keeps every
 * digit it had.
 */
export function fromFieldValue(value: any, column: PreviewColumn): any {
  if (column.columnType === "BOOLEAN") {
    return value === true || value === "true" ? "true" : "false";
  }
  // a file goes back whole: the server needs the identifier of the upload as well as the stored file
  if (column.columnType === "FILE") {
    return value && (fileId(value) || (value as FileValue).fileUploadFile) ? value : null;
  }
  const text = value === null || value === undefined ? "" : String(value).trim();
  if (text === "") {
    return null;
  }
  if (isDecimalType(column.columnType)) {
    // the separator of the language is taken out, so the number goes the way the server reads it
    const number = parseDecimalText(text);
    return number === "" ? null : number;
  }
  return text;
}

/** What a field showed when its value arrived, together with that value as the server sent it. */
export interface ArrivedValue {
  shown: any;
  value: any;
}

/**
 * Value of a field for saving. A field that still shows what arrived sends the value that arrived, so
 * a time keeps its seconds and an empty yes/no stays empty; a changed one sends what stands in it.
 *
 * Where there is no value to keep, a yes/no still goes as "no" for a new record and for a required
 * field: that is what the form shows, and there is no way to type anything else in.
 */
export function savedFieldValue(
  value: any,
  arrived: ArrivedValue | undefined,
  column: PreviewColumn,
  isNew: boolean,
  required: boolean
): any {
  if (!arrived || value !== arrived.shown) {
    return fromFieldValue(value, column);
  }
  if (arrived.value === null || arrived.value === undefined) {
    return isNew || required ? fromFieldValue(value, column) : null;
  }
  return column.columnType === "FILE" ? arrived.value : String(arrived.value);
}
