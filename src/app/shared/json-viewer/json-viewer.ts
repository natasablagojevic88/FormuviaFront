import { Component, computed, effect, input, signal } from "@angular/core";
import { Language } from "../../services/language";
import { Notify } from "../../services/notify";
import { Translate } from "../../services/translate";
import { JsonNode, containers, formatJson, literal, openAtStart, parseJson } from "./json-tree";

/** Above this size only the text is shown: a tree of that many boxes would hold the browser up. */
export const TREE_LIMIT = 2 * 1024 * 1024;
/** How many children of an object or array are drawn at first, and how many more each click adds. */
export const CHILDREN_STEP = 200;

/**
 * A JSON document to read, not to change: as a tree whose objects and arrays open and close, or as
 * indented text with line numbers. Keys keep their order and numbers the text they came with, so
 * what is shown, copied and downloaded is exactly what the server sent, only laid out.
 */
@Component({
  selector: "app-json-viewer",
  standalone: false,
  templateUrl: "./json-viewer.html",
  styleUrl: "./json-viewer.css",
})
export class JsonViewer {
  /** The JSON as it came from the server. */
  readonly text = input("");
  /** Name of the downloaded file, without .json. */
  readonly fileName = input("data");

  readonly mode = signal<"tree" | "text">("tree");
  /** The paths of the objects and arrays that are open. */
  readonly open = signal<Set<string>>(new Set());
  /** How many children each object or array shows, by its path, once more than CHILDREN_STEP were asked for. */
  readonly shownCount = signal<Map<string, number>>(new Map());

  readonly tooBig = computed(() => this.text().length > TREE_LIMIT);
  /** The tree, or null when the text cannot be read (then it is shown as it came). */
  readonly root = computed<JsonNode | null>(() => {
    try {
      return parseJson(this.text());
    } catch {
      return null;
    }
  });
  readonly formatted = computed(() => {
    const root = this.root();
    return root ? formatJson(root) : this.text();
  });
  readonly lines = computed(() => this.formatted().split("\n"));
  readonly showTree = computed(() => this.mode() === "tree" && !!this.root() && !this.tooBig());

  /** Size and, for an array or object at the top, how many items it holds: the line under the document. */
  readonly summary = computed(() => {
    const size = new Blob([this.text()]).size;
    const sizeText = size < 1024 ? `${size} B` : `${(size / 1024).toLocaleString(this.language.current(), { maximumFractionDigits: 1 })} KB`;
    const root = this.root();
    return root && (root.kind === "array" || root.kind === "object")
      ? `${sizeText} · ${this.countText(root)}` : sizeText;
  });

  readonly literal = literal;

  constructor(private notify: Notify, private translate: Translate, private language: Language) {
    // a new document opens the way every document opens: the top and the level under it
    effect(() => {
      const root = this.root();
      this.open.set(root ? openAtStart(root) : new Set());
      this.shownCount.set(new Map());
    });
  }

  isOpen(node: JsonNode): boolean {
    return this.open().has(node.path);
  }

  toggle(node: JsonNode): void {
    const open = new Set(this.open());
    if (open.has(node.path)) {
      open.delete(node.path);
    } else {
      open.add(node.path);
    }
    this.open.set(open);
  }

  openAll(): void {
    const root = this.root();
    if (root) {
      this.open.set(new Set(containers(root).map((node) => node.path)));
    }
  }

  closeAll(): void {
    this.open.set(new Set());
  }

  /** The children drawn now: a long array is drawn a part at a time. */
  visibleChildren(node: JsonNode): JsonNode[] {
    return node.children.slice(0, this.shownCount().get(node.path) ?? CHILDREN_STEP);
  }

  hiddenCount(node: JsonNode): number {
    return node.children.length - this.visibleChildren(node).length;
  }

  showMore(node: JsonNode): void {
    const counts = new Map(this.shownCount());
    counts.set(node.path, this.visibleChildren(node).length + CHILDREN_STEP);
    this.shownCount.set(counts);
  }

  /** "3 items" under an array, "5 fields" under an object: what a closed one holds. */
  countText(node: JsonNode): string {
    const one = node.children.length === 1;
    const key = node.kind === "array" ? (one ? "ui.jsonViewer.item" : "ui.jsonViewer.items")
      : (one ? "ui.jsonViewer.field" : "ui.jsonViewer.fields");
    return this.translate.get(key).replace("{0}", node.children.length.toLocaleString(this.language.current()));
  }

  isContainer(node: JsonNode): boolean {
    return node.kind === "object" || node.kind === "array";
  }

  copy(): void {
    navigator.clipboard.writeText(this.formatted())
      .then(() => this.notify.success(this.translate.get("ui.jsonViewer.copied")));
  }

  download(): void {
    const url = URL.createObjectURL(new Blob([this.formatted()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${this.fileName() || "data"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
