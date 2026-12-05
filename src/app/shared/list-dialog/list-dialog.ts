import { Component, computed, input, output } from "@angular/core";
import { Language } from "../../services/language";
import { GuidePage, guideUrl } from "../guide-pages";

/**
 * The frame of a dialog that holds a list: the title of what the list belongs to, the link to the
 * guide and Add in the head, the list (and a short guide, if any) in the body, Close at the bottom.
 *
 * It is for the lists reached from the row menu of another list (the parameters and the jobs of a
 * report, the import jobs of a table): the user stays where they were and closes the list to go on
 * (asked for: modals over pages). The body is as tall as the dialog allows, so the table keeps its
 * paging at the bottom of the dialog instead of growing it.
 */
@Component({
  selector: "app-list-dialog",
  standalone: false,
  templateUrl: "./list-dialog.html",
  styleUrl: "./list-dialog.css",
})
export class ListDialog {
  readonly title = input("");
  readonly subtitle = input("");
  /** The page of the user guide about this list; without it the head has no link to the guide. */
  readonly guide = input<GuidePage | null>(null);
  /** Without it the head has no Add. */
  readonly canAdd = input(true);

  readonly add = output<void>();
  readonly closed = output<void>();

  readonly guideHref = computed(() => {
    const page = this.guide();
    return page ? guideUrl(page, this.language.current()) : null;
  });

  constructor(private language: Language) {}
}
