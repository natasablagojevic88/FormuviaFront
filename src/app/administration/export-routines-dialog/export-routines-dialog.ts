import { Component, Inject, computed, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";

/** A function or procedure of the database (ChooseRoutineDTO of the server). */
export interface ChooseRoutine {
  name: string;
  type: "FUNCTION" | "PROCEDURE";
  /** The model uses it, so it is in the file whether it is chosen or not. */
  used: boolean;
}

/**
 * The functions and procedures of the database before the schema is exported: the ones the model uses
 * stand ticked and locked, the others are chosen here. Closes with the chosen ones, or false.
 */
@Component({
  selector: "app-export-routines-dialog",
  standalone: false,
  templateUrl: "./export-routines-dialog.html",
  styleUrl: "./export-routines-dialog.css",
})
export class ExportRoutinesDialog {
  readonly search = signal("");
  private readonly chosen = signal<ReadonlySet<ChooseRoutine>>(new Set());

  private readonly found = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.routines.filter((routine) => routine.name.toLowerCase().includes(text));
  });
  readonly free = computed(() => this.found().filter((routine) => !routine.used));
  readonly used = computed(() => this.found().filter((routine) => routine.used));
  readonly count = computed(() => this.chosen().size);
  /** Every free one on the list, which the search may have made shorter, is chosen. */
  readonly allChosen = computed(() => this.free().length > 0 && this.free().every((routine) => this.chosen().has(routine)));

  constructor(
    @Inject(MAT_DIALOG_DATA) private routines: ChooseRoutine[],
    private dialogRef: MatDialogRef<ExportRoutinesDialog, ChooseRoutine[] | false>
  ) {}

  isChosen(routine: ChooseRoutine): boolean {
    return this.chosen().has(routine);
  }

  toggle(routine: ChooseRoutine): void {
    this.set([routine], !this.isChosen(routine));
  }

  toggleAll(): void {
    this.set(this.free(), !this.allChosen());
  }

  export(): void {
    this.dialogRef.close(this.routines.filter((routine) => this.isChosen(routine)));
  }

  close(): void {
    this.dialogRef.close(false);
  }

  private set(routines: ChooseRoutine[], chosen: boolean): void {
    const next = new Set(this.chosen());
    routines.forEach((routine) => (chosen ? next.add(routine) : next.delete(routine)));
    this.chosen.set(next);
  }
}
