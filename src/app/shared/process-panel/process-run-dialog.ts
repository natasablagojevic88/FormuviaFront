import { AfterViewInit, Component, ElementRef, Inject, computed, signal, viewChild } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { BpmEdge, BpmNode, layout } from "../../model/bpm";
import { STEP_LOOK } from "../../model/bpm-design-page/bpm-design-page";
import { Language } from "../../services/language";
import { Translate } from "../../services/translate";
import { formatDateTime } from "../date-format";
import { ProcessRunDetail, RunStep, currentOf, runBoard, stepPerson, wentOut } from "./process-run";

export interface ProcessRunDialogData {
  run: ProcessRunDetail;
  /** The record the process runs on, as its row is titled. */
  title: string;
}

/**
 * One run of a process drawn as the process is drawn in the designer: every step in its place, the
 * ones the run reached in the color of where they stand, the arrows it went along drawn in full.
 * A click on a step shows every time it was entered, with the decision, the comment and the error.
 */
@Component({
  selector: "app-process-run-dialog",
  standalone: false,
  templateUrl: "./process-run-dialog.html",
  styleUrl: "./process-run-dialog.css",
})
export class ProcessRunDialog implements AfterViewInit {
  readonly board = computed(() => runBoard(this.data.run));
  readonly drawn = computed(() => layout(this.board().process));
  readonly look = STEP_LOOK;
  /** The key of the step shown beside the board. */
  readonly selected = signal<string | null>(null);
  readonly selectedHistory = computed<RunStep[]>(() => {
    const key = this.selected();
    return key ? this.board().history.get(key) ?? [] : [];
  });
  readonly selectedNode = computed(() => this.drawn().nodes.find((node) => node.id === this.selected()) ?? null);

  private readonly wrap = viewChild<ElementRef<HTMLElement>>("wrap");

  constructor(
    @Inject(MAT_DIALOG_DATA) readonly data: ProcessRunDialogData,
    private dialogRef: MatDialogRef<ProcessRunDialog>,
    private translate: Translate,
    private language: Language
  ) {
    // the step the run waits on, or the one that failed, is the one the user most likely looks for
    const waiting = [...this.board().history.entries()].find(([, history]) =>
      ["ACTIVE", "ERROR"].includes(currentOf(history)?.status ?? ""));
    this.selected.set(waiting?.[0] ?? null);
  }

  ngAfterViewInit(): void {
    setTimeout(() =>
      this.wrap()?.nativeElement.querySelector(".node.selected")?.scrollIntoView({ block: "center", inline: "center" }));
  }

  close(): void {
    this.dialogRef.close();
  }

  select(node: BpmNode): void {
    if (node.kind === "step") {
      this.selected.set(node.id);
    }
  }

  current(node: BpmNode): RunStep | null {
    return node.kind === "step" ? currentOf(this.board().history.get(node.id)) : null;
  }

  reached(node: BpmNode): boolean {
    if (node.kind === "start") {
      return true;
    }
    if (node.kind === "end") {
      return wentOut(node.step!, currentOf(this.board().history.get(node.step!.key)), node.branch);
    }
    return this.board().history.has(node.id);
  }

  forward(edge: BpmEdge): boolean {
    return this.board().forwards.has(edge.id);
  }

  /** The top line of a box: where the step stands. */
  stateText(node: BpmNode): string {
    const current = this.current(node);
    return this.translate.get(current ? "ui.processRun.status." + current.status : "ui.processRun.notReached");
  }

  /** Whom the step was with in the run, or, before the run reached it, whom it is given to. */
  who(node: BpmNode): string {
    const current = this.current(node);
    return current ? stepPerson(current) : this.board().planned.get(node.id) ?? "";
  }

  /** The bottom line of a box: whom the step is with, or else what kind of step it is. */
  subText(node: BpmNode): string {
    return this.who(node) || this.typeLabel(node);
  }

  taken(edge: BpmEdge): boolean {
    if (edge.to.startsWith("end:")) {
      const node = this.drawn().nodes.find((one) => one.id === edge.to);
      return !!node && this.reached(node);
    }
    return this.board().taken.has(edge.id);
  }

  typeIcon(node: BpmNode): string {
    return this.board().unknownType.has(node.id) ? "fa-solid fa-gear" : this.look[node.step!.type].icon;
  }

  typeLabel(node: BpmNode): string {
    return this.translate.get(this.board().unknownType.has(node.id) ? "ui.processRun.step" : this.look[node.step!.type].label);
  }

  typeClass(node: BpmNode): string {
    return this.board().unknownType.has(node.id) ? "UNKNOWN" : node.step!.type;
  }

  endText(branch?: string): string {
    return this.translate.get(branch === "reject" ? "ui.bpm.endRejected" : branch === "accept" ? "ui.bpm.endAccepted" : "ui.bpm.end");
  }

  time(value: string | null): string {
    return value ? formatDateTime(value, this.language.current()) : "";
  }

  person(step: RunStep): string {
    return stepPerson(step);
  }
}
