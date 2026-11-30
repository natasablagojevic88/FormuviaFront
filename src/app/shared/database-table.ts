export type ColumnType =
  | "STRING"
  | "BOOLEAN"
  | "BIGDECIMAL"
  | "LONG"
  | "INTEGER"
  | "LOCALDATE"
  | "LOCALDATETIME"
  | "LOCALTIME"
  | "FILE"
  | "UUID";

export type SearchOperation =
  | "EQUALS"
  | "NOT_EQUALS"
  | "STARTS_WITH"
  | "ENDS_WITH"
  | "CONTAINS"
  | "LESS_THEN"
  | "GREATER_THEN"
  | "LESS_THEN_OR_EQUALS"
  | "GREATER_THEN_OR_EQUALS"
  | "BETWEEN"
  | "IS_NULL"
  | "IS_NOT_NULL";

export interface ComboOption {
  value: string;
  option: string;
  /** Record of the parent codebook this one belongs to; by it a level narrows the one below. */
  parent?: string;
}

/**
 * One level above a codebook column. The server sends the chain bottom-up: the first entry is the
 * direct parent of the codebook, the last one is the root. Only the column itself holds a value;
 * the levels above are there to narrow the choice down to it. The records of a level are not here
 * but in parentCodebook, once per model, so a table with several such columns does not repeat them.
 */
export interface ParentLevel {
  /** Translated name of the parent table. */
  name: string;
  child: string;
  /** Model of that parent table; its records are under this key in parentCodebook. */
  parent: string;
}

/** What a condition decides about the field it belongs to. */
export type ConditionType = "EDITABLE" | "SHOWABLE" | "REQUIRED";

/**
 * One condition of a field, set in the form design: while it holds, the field is drawn on the form
 * (SHOWABLE) or can be changed (EDITABLE). It is written like a filter of a table - an operation over
 * the value of another field of the same record - and the values are always kept as text.
 */
export interface ColumnCondition {
  type: ConditionType;
  /** Code of the field whose value decides: fieldName in a table, code on a form. */
  conditionColumnCode?: string;
  searchOperation: SearchOperation;
  field1?: string | null;
  field2?: string | null;
}

export interface DatabaseColumn {
  fieldName: string;
  description: string;
  columnType: ColumnType;
  /** Filled only for enum columns: the value (name of the constant) and the translated text. */
  listOfValues?: ComboOption[];
  /** When the server sends false, the column is not offered in the advanced search. */
  searchable?: boolean;
  /** false: the column cannot be changed directly in the table (@NotEditableInTable on the server). */
  editable?: boolean;
  /** true: the field is required (@NotNull on the server) - without it the row cannot be saved. */
  required?: boolean;
  /**
   * true: the value of this column is part of the label of a record (inDescriptionForCodebook on the
   * server). The trail of a subtable and the title of the history panel are built from these columns,
   * so a record reads the same everywhere as it does in a codebook list.
   */
  inDescription?: boolean;
  /** Codebook this column points at. */
  modelId?: string;
  /** Levels above the codebook, bottom-up; empty when the codebook has no parent table. */
  parentList?: ParentLevel[];
  /** Number of decimals of the column; when the server sends it, a decimal number is shown with exactly that many. */
  length?: number;
  /** Conditions over other fields of the same row; in a table both kinds only lock the cell. */
  conditions?: ColumnCondition[];
}

export interface DatabaseTable<T> {
  /** Sum of every decimal column, over all rows the filters match - not only the page shown. */
  totalColumns?: Record<string, number | string>;
  name: string;
  /** Description of the table from the server; the page shows it as a subtitle. */
  description?: string;
  /** Columns shown in the table. */
  column: DatabaseColumn[];
  /** Every column of the DTO, including those hidden in the table; the source of labels for forms and the advanced search. */
  allColumns: DatabaseColumn[];
  list: T[];
  total: number;
  numberOfPages: number;
  /** false: the current user may not add to this table, so nothing offers it. */
  hasAdd?: boolean;
  /** false: the user may only look at a record - the row opens the form locked. */
  hasUpdate?: boolean;
  /** false: the row cannot be deleted, so the row menu does not offer it. */
  hasDelete?: boolean;
  /** Path for saving a row, without the /api prefix (e.g. "/appuser"); without it the table is read-only. */
  saveUrl?: string;
  /** Name of the DTO class (e.g. "AppUserDTO"); used for the history of a row. */
  className?: string;
  /** Records of every codebook above a column, once per model; the chain reads its levels from here. */
  parentCodebook?: Record<string, ComboOption[]>;
  /** Subtables of a model table; the row menu opens one of them for that row (parent). */
  subTables?: SubTable[];
  /** Subtables; the row menu opens the child table filtered by that row. */
  children?: TableChild[];
  /** Procedures of the database the model put on this table; the row menu runs one over a row. */
  procedures?: TableProcedure[];
  /** Reports the model put on this table; the row menu makes one over a row. */
  jaspers?: TableJasper[];
  /** Processes drawn for this table (value = process id, option = its name); the row menu starts one on a row. */
  processes?: ComboOption[];
}

/** A procedure of a model table, as the row menu offers it; the name is already translated. */
export interface TableProcedure {
  id: string;
  name: string;
  /** Font Awesome classes chosen on the model; without it the menu shows the gears. */
  icon?: string;
}

/** A report of a model table, as the row menu offers it; the name is the one given on the model. */
export interface TableJasper {
  id: string;
  name: string;
}

/** A subtable of a model table; the row it is opened from becomes its parent. */
export interface SubTable {
  modelId: string;
  /** Already translated name of the table. */
  name: string;
  icon?: string;
}

/** A subtable of one table (parent -> child). */
export interface TableChild {
  className: string;
  /** Already translated name, e.g. "Partners". */
  title: string;
  /** Path of the child table without the /api prefix, e.g. "/partner/table". */
  tableUrl: string;
  /** Field in the child that holds the id of the parent row, e.g. "tipPartneraId". */
  parentField: string;
  icon?: string;
}

/** One change in the history of a row; fieldName is already translated on the server. */
export interface HistoryChange {
  fieldName: string;
  /** Column type from the server; the value is formatted by it in the history. */
  columnType?: ColumnType;
  oldData?: any;
  newData?: any;
}

/** One history entry: who changed what, and when. */
export interface HistoryEntry {
  appUserUsername?: string;
  appUserName?: string;
  appUserSurname?: string;
  action: string;
  time: string;
  changes: HistoryChange[];
}

export interface DatabaseFilter {
  field: string;
  searchOperation: SearchOperation;
  columnType: ColumnType;
  field1?: string;
  field2?: string;
}

export interface QueryDatabaseOrder {
  fieldName: string;
  direction: "ASC" | "DESC";
}

export interface DatabaseParameter {
  pageIndex: number;
  pageSize: number;
  filters: DatabaseFilter[];
  orders: QueryDatabaseOrder[];
}

/**
 * Value of a field of the FILE type (FileUploadDTO). The server sends the stored file as id and
 * fileName; a file just chosen is sent back as fileUploadFile, the identifier the upload returned,
 * and the server makes the stored file out of it.
 */
export interface FileValue {
  id?: string | null;
  fileName?: string | null;
  fileUploadFile?: string | null;
  mimeType?: string | null;
}

/** Identifier of the stored file. */
export function fileId(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }
  return typeof value === "object" ? String((value as FileValue).id ?? "") : String(value);
}

/** Name of the file, when the server sent the whole record of it. */
export function fileName(value: any): string {
  return typeof value === "object" && value ? String((value as FileValue).fileName ?? "") : "";
}

/**
 * A file that can be shown in the viewer. The content type is used when the server sends it,
 * otherwise the name of the file tells it.
 */
export function isPdf(value: any, name?: string): boolean {
  const mimeType = typeof value === "object" && value ? (value as FileValue).mimeType : null;
  if (mimeType) {
    return mimeType === "application/pdf";
  }
  const text = name || fileName(value);
  return text.toLowerCase().endsWith(".pdf");
}
