import {
  ObjectForm,
  PreviewColumn,
  fromFieldValue,
  hasPlace,
  hasTooManyDecimals,
  isRequired,
  isWrongNumber,
  sortByPlace,
} from "../model-preview/preview-form";
import { fileName } from "../shared/database-table";
import { formatDate, formatTime } from "../shared/date-format";
import { formatDecimal, isDecimalType } from "../shared/number-format";

/** A task in the list of the current user (TaskListDTO); the name of the step is already translated. */
export interface TaskRow {
  id: string;
  taskName: string;
  enterTime?: string | null;
  /** The group the task was given to; empty when it was given to one user by name. */
  bpmGroup?: string | null;
  /** true: the task is the user's own - given by name or taken from the group; false: it waits in the group. */
  isAssignedByMe?: boolean | null;
}

/** What GET show-task returns (ShowTaskDTO). */
export interface ShowTask {
  taskName: string;
  form: ObjectForm;
  /** true: the task belongs to the current user; false: it waits for someone of its group to take it. */
  isAssigned: boolean;
  /** The group of the task; without one the task was given to the user by name and cannot be returned. */
  taskGroup?: string | null;
}

/** The tasks whose name or group holds what was typed; the list is all here, so nothing is asked again. */
export function filterTasks(rows: TaskRow[], search: string): TaskRow[] {
  const text = search.trim().toLowerCase();
  if (text === "") {
    return rows;
  }
  return rows.filter((row) =>
    (row.taskName ?? "").toLowerCase().includes(text) || (row.bpmGroup ?? "").toLowerCase().includes(text)
  );
}

/** The fields of the record the form design shows, top to bottom and left to right. */
export function taskFields(form: ObjectForm | null | undefined): PreviewColumn[] {
  return sortByPlace((form?.fields ?? []).filter(hasPlace));
}

/**
 * The value of a field as text, the way the table shows it: the option of a list instead of its
 * key, a date and a number in the form of the language, the name of a file, yes or no.
 */
export function fieldText(column: PreviewColumn, language: string, yes: string, no: string): string {
  const value = column.value;
  if (column.columnType === "BOOLEAN") {
    return value === true || value === "true" ? yes : no;
  }
  if (value === null || value === undefined || value === "") {
    return "";
  }
  const option = (column.listOfValues ?? []).find((item) => String(item.value) === String(value));
  if (option) {
    return option.option;
  }
  if (column.columnType === "FILE") {
    return fileName(value);
  }
  if (isDecimalType(column.columnType)) {
    return formatDecimal(value, language, column.length);
  }
  if (column.columnType === "LOCALDATE" || column.columnType === "LOCALDATETIME") {
    return formatDate(value, language);
  }
  if (column.columnType === "LOCALTIME") {
    return formatTime(value, language);
  }
  return String(value);
}

/** The decision on a task (BpmResponseStatus); FORWARD gives it to another user and changes nothing in the record. */
export type TaskDecision = "ACCEPT" | "REJECT" | "FORWARD";

/** What POST answer/{taskId} takes (TaskUserResponseDTO). */
export interface TaskAnswer {
  status: TaskDecision;
  forwardUserId: string | null;
  comment: string | null;
  data: Record<string, any>;
}

/** A field the user fills in: one of the change columns of the step, once the task is the user's. */
export function isEditable(column: PreviewColumn): boolean {
  return column.editable === true;
}

/**
 * A field that stops the decision: required and empty, or a number that is not written right. Only
 * the fields the task changes are judged, the others the user cannot touch anyway.
 */
export function fieldProblem(column: PreviewColumn, value: any): boolean {
  if (!isEditable(column)) {
    return false;
  }
  if (isWrongNumber(value, column) || hasTooManyDecimals(value, column)) {
    return true;
  }
  const empty = column.columnType !== "BOOLEAN"
    && (value === null || value === undefined || String(value).trim() === "");
  return isRequired(column) && empty;
}

/**
 * The values of the fields the task changes, by column code, as text the way the server reads them.
 * A field nothing has touched goes back as it came, so a date does not lose its seconds and a number
 * is not rounded by passing through the entry field.
 */
export function answerData(
  fields: PreviewColumn[],
  values: Record<string, any>,
  loaded: Record<string, any>
): Record<string, any> {
  const data: Record<string, any> = {};
  fields.filter(isEditable).forEach((column) => {
    if (values[column.code] !== loaded[column.code]) {
      data[column.code] = fromFieldValue(values[column.code], column);
    } else if (column.value === null || column.value === undefined) {
      data[column.code] = null;
    } else {
      data[column.code] = column.columnType === "FILE" ? column.value : String(column.value);
    }
  });
  return data;
}

/** Where a task goes back to when nothing says otherwise: the list of tasks. */
export const TASK_LIST = "/task/list";

/**
 * Where a task goes back to: the page it was opened from, when that page said so in the state of the
 * navigation ({ from: "/" } from the start page), and otherwise the list of tasks. Only an address inside
 * the application counts, so the state can never lead away from it.
 */
export function returnTo(state: unknown): string {
  const from = (state as { from?: unknown } | null | undefined)?.from;
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : TASK_LIST;
}
