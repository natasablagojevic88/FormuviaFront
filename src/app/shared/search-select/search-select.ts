import { Component, computed, ElementRef, forwardRef, input, signal, viewChild } from "@angular/core";
import { ConnectedPosition } from "@angular/cdk/overlay";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";

export interface SelectOption {
  value: string;
  label: string;
}

export type SelectAppearance = "field" | "compact" | "dark";

let nextId = 0;

// The list can be large (e.g. every partner); at most this many items are drawn, while the search goes through all of them.
const MAX_SHOWN = 200;

// The search ignores case and diacritics: "sifra" finds "Šifra", "dorde" finds "Đorđe".
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

@Component({
  selector: "app-search-select",
  standalone: false,
  templateUrl: "./search-select.html",
  styleUrl: "./search-select.css",
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchSelect), multi: true }],
  host: {
    "[class.appearance-field]": "appearance() === 'field'",
    "[class.appearance-compact]": "appearance() === 'compact'",
    "[class.appearance-dark]": "appearance() === 'dark'",
    "[class.centered]": "centered()",
    "[class.open]": "open()",
  },
})
export class SearchSelect implements ControlValueAccessor {
  readonly options = input<SelectOption[]>([]);
  readonly placeholder = input("");
  readonly ariaLabel = input("");
  readonly appearance = input<SelectAppearance>("field");
  readonly icon = input("");
  /** false: the chosen value cannot be cleared (a list where empty makes no sense). */
  readonly clearable = input(true);
  readonly centered = input(false);

  readonly value = signal("");
  readonly open = signal(false);
  readonly query = signal("");
  readonly activeIndex = signal(0);
  readonly disabled = signal(false);
  readonly panelWidth = signal(0);
  readonly listId = `search-select-${nextId++}`;

  readonly selectedLabel = computed(() => {
    const selected = this.options().find((option) => option.value === this.value());
    return selected ? this.labelOf(selected) : "";
  });
  readonly filtered = computed(() => {
    const query = normalize(this.query().trim());
    return query ? this.options().filter((option) => normalize(this.labelOf(option)).includes(query)) : this.options();
  });
  /** Items that are drawn: the first MAX_SHOWN matches, plus the selected value when it falls outside them. */
  readonly shown = computed(() => {
    const filtered = this.filtered();
    if (filtered.length <= MAX_SHOWN) {
      return filtered;
    }
    const first = filtered.slice(0, MAX_SHOWN);
    const selected = filtered.find((option) => option.value === this.value());
    return selected && !first.includes(selected) ? [selected, ...first] : first;
  });
  /** How many matches are not drawn; the user is then told to narrow the search. */
  readonly hiddenCount = computed(() => Math.max(this.filtered().length - this.shown().length, 0));
  readonly maxShown = MAX_SHOWN;

  readonly positions: ConnectedPosition[] = [
    { originX: "start", originY: "bottom", overlayX: "start", overlayY: "top", offsetY: 6 },
    { originX: "start", originY: "top", overlayX: "start", overlayY: "bottom", offsetY: -6 },
    { originX: "end", originY: "bottom", overlayX: "end", overlayY: "top", offsetY: 6 },
    { originX: "end", originY: "top", overlayX: "end", overlayY: "bottom", offsetY: -6 },
  ];

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>("search");
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private host: ElementRef<HTMLElement>) {}

  writeValue(value: unknown): void {
    this.value.set(value === null || value === undefined ? "" : String(value));
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  /**
   * The x in the field: back to no value, without opening the list. The field is given back as
   * null and not as an empty text: the value of such a field is an id or a kind on the server, and
   * an empty text is read there as a wrong value, not as no value.
   */
  clear(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (this.disabled()) {
      return;
    }
    this.value.set("");
    this.onChange(null);
    this.onTouched();
  }

  toggle(): void {
    if (this.open()) {
      this.close();
    } else {
      this.openPanel();
    }
  }

  openPanel(query = ""): void {
    if (this.disabled()) {
      return;
    }
    this.panelWidth.set(this.host.nativeElement.getBoundingClientRect().width);
    this.query.set(query);
    const selected = this.shown().findIndex((option) => option.value === this.value());
    this.activeIndex.set(Math.max(selected, 0));
    this.open.set(true);
  }

  onAttached(): void {
    setTimeout(() => {
      const search = this.searchInput()?.nativeElement;
      search?.focus();
      search?.setSelectionRange(search.value.length, search.value.length);
      this.scrollToActive();
    });
  }

  close(focusTrigger = true): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.onTouched();
    if (focusTrigger) {
      this.trigger().nativeElement.focus();
    }
  }

  /** A record without a name is shown by its value, so the row is not blank. */
  labelOf(option: SelectOption): string {
    return option.label || String(option.value ?? "");
  }

  select(option: SelectOption): void {
    if (option.value !== this.value()) {
      this.value.set(option.value);
      this.onChange(option.value);
    }
    this.close();
  }

  onQuery(query: string): void {
    this.query.set(query);
    this.activeIndex.set(0);
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.openPanel();
    } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing on a closed field opens the list at once and starts the search
      event.preventDefault();
      this.openPanel(event.key);
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    const count = this.shown().length;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.moveActive(count ? (this.activeIndex() + 1) % count : 0);
        break;
      case "ArrowUp":
        event.preventDefault();
        this.moveActive(count ? (this.activeIndex() - 1 + count) % count : 0);
        break;
      case "Enter": {
        event.preventDefault();
        const option = this.shown()[this.activeIndex()];
        if (option) {
          this.select(option);
        }
        break;
      }
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        this.close();
        break;
      case "Tab":
        this.close(false);
        break;
    }
  }

  optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  private moveActive(index: number): void {
    this.activeIndex.set(index);
    this.scrollToActive();
  }

  private scrollToActive(): void {
    setTimeout(() => document.getElementById(this.optionId(this.activeIndex()))?.scrollIntoView({ block: "nearest" }));
  }
}
