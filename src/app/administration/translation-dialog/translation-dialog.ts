import { Component, Inject, OnInit, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { DatabaseColumn } from "../../shared/database-table";
import { latinToCyrillic } from "../../shared/serbian-script";

export interface TranslationDialogData {
  id?: string;
  /** allColumns from the table response: translated names of every TranslationDTO field. */
  columns: DatabaseColumn[];
}

export interface Translation {
  id?: string;
  /** The text exactly as it stands where it is used: the name of a column, a table, a report... */
  code: string;
  eng: string | null;
  srLatn: string | null;
  srCyr: string | null;
}

/** The languages of a translation, in the order they stand in the form. */
export const LANGUAGE_FIELDS = ["eng", "srLatn", "srCyr"] as const;

@Component({
  selector: "app-translation-dialog",
  standalone: false,
  templateUrl: "./translation-dialog.html",
  styleUrl: "./translation-dialog.css",
})
export class TranslationDialog implements OnInit {
  translation: Translation = { code: "", eng: "", srLatn: "", srCyr: "" };

  readonly languages = LANGUAGE_FIELDS;
  readonly loading = signal(false);
  readonly saving = signal(false);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: TranslationDialogData,
    private dialogRef: MatDialogRef<TranslationDialog, Translation | false>,
    private sendRequest: SendRequest,
    private translate: Translate
  ) {}

  label(fieldName: string): string {
    return this.data.columns.find((column) => column.fieldName === fieldName)?.description
      ?? this.translate.get("ui.translation." + fieldName);
  }

  get isNew(): boolean {
    return !this.data.id;
  }

  ngOnInit(): void {
    if (this.isNew) {
      return;
    }
    this.loading.set(true);
    this.sendRequest.get(ApiRoute.translationId(this.data.id!))
      .then((translation: Translation) => (this.translation = translation))
      .finally(() => this.loading.set(false));
  }

  /** Serbian Cyrillic written out of the Latin one, to be read and corrected rather than typed. */
  fillCyrillic(): void {
    this.translation.srCyr = latinToCyrillic(this.translation.srLatn ?? "");
  }

  canSave(): boolean {
    return !this.loading() && !this.saving() && !!this.translation.code?.trim();
  }

  save(): void {
    if (!this.canSave()) {
      return;
    }
    this.saving.set(true);
    // a language left empty goes as null: the text shipped with the application is used for it
    const body: Translation = { ...this.translation, id: this.data.id, code: this.translation.code.trim() };
    for (const field of LANGUAGE_FIELDS) {
      body[field] = body[field]?.trim() ? body[field] : null;
    }
    this.sendRequest.post(ApiRoute.translation, body)
      .then((saved: Translation) => this.dialogRef.close(saved))
      .catch(() => this.saving.set(false));
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
