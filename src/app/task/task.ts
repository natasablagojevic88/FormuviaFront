import { ObjectForm, PreviewColumn, hasPlace, sortByPlace } from "../model-preview/preview-form";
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
