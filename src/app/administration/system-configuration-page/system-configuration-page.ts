import { Component, OnInit, signal, viewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { firstValueFrom } from "rxjs";
import { Notify } from "../../services/notify";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { ConfirmDialog, ConfirmDialogData } from "../../shared/confirm-dialog/confirm-dialog";
import { DatabaseTable } from "../../shared/database-table";
import { HtmlEditor } from "../../shared/html-editor/html-editor";
import { SelectOption } from "../../shared/search-select/search-select";

/** The place in the mail the server puts the code in (SystemConfigurationServiceImpl.CODE_TO_REPLACE). */
export const CODE_MARK = "#CODE#";

const SMTP_PAGE_SIZE = 500;
/** How many times a code may be tried, offered when it is switched on for the first time. */
const DEFAULT_ATTEMPTS = 5;

interface SystemConfiguration {
  id?: string | null;
  /** Signing in asks for a code sent by mail, after the password. */
  useMfa: boolean;
  smtpId?: string | null;
  mfaMailSubject?: string | null;
  mfaMailBody?: string | null;
  /** How many times one code may be tried before a new one has to be sent. */
  maxCount?: number | null;
}

@Component({
  selector: "app-system-configuration-page",
  standalone: false,
  templateUrl: "./system-configuration-page.html",
  styleUrl: "./system-configuration-page.css",
})
export class SystemConfigurationPage implements OnInit {
  readonly codeMark = CODE_MARK;
  configuration: SystemConfiguration = { useMfa: false };

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly smtps = signal<SelectOption[]>([]);
  /** The code is asked for already; switching it on is confirmed first. */
  private savedMfa = false;

  private readonly editor = viewChild(HtmlEditor);

  constructor(
    private sendRequest: SendRequest,
    private notify: Notify,
    private translate: Translate,
    private dialog: MatDialog
  ) {}

  async ngOnInit(): Promise<void> {
    const [configuration, smtps] = await Promise.all([
      this.sendRequest.get(ApiRoute.systemConfiguration) as Promise<SystemConfiguration>,
      this.sendRequest.post(ApiRoute.smtpTable, { pageIndex: 0, pageSize: SMTP_PAGE_SIZE, filters: [], orders: [] }) as
        Promise<DatabaseTable<{ id: string; name: string }>>,
    ]);
    this.smtps.set((smtps?.list ?? []).map((smtp) => ({ value: smtp.id, label: smtp.name })));
    this.show(configuration);
    // left loading when the settings cannot be read: an empty form saved over them would wipe them out
    this.loading.set(false);
  }

  private show(configuration: SystemConfiguration): void {
    this.configuration = { ...configuration, useMfa: !!configuration.useMfa };
    this.savedMfa = this.configuration.useMfa;
  }

  /** Switched on for the first time, the mail is offered already written, with the code in its place. */
  mfaChanged(on: boolean): void {
    this.configuration.useMfa = on;
    if (!on) {
      return;
    }
    this.configuration.maxCount ||= DEFAULT_ATTEMPTS;
    this.configuration.mfaMailSubject ||= this.translate.get("ui.systemConfiguration.defaultSubject");
    this.configuration.mfaMailBody ||= this.translate.get("ui.systemConfiguration.defaultBody");
  }

  insertCode(): void {
    this.editor()?.insertText(CODE_MARK);
  }

  /** The mail is written, but the place for the code is not in it. */
  get codeMissing(): boolean {
    return !!this.configuration.mfaMailBody?.trim() && !this.configuration.mfaMailBody.includes(CODE_MARK);
  }

  canSave(): boolean {
    if (this.loading() || this.saving()) {
      return false;
    }
    const { useMfa, smtpId, mfaMailSubject, mfaMailBody, maxCount } = this.configuration;
    return !useMfa || (!!smtpId && !!mfaMailSubject?.trim() && !!mfaMailBody?.includes(CODE_MARK)
      && Number.isInteger(maxCount) && maxCount! >= 1);
  }

  async save(): Promise<void> {
    if (!this.canSave()) {
      return;
    }
    this.saving.set(true);
    try {
      if (this.configuration.useMfa && !this.savedMfa && !(await this.confirmMfa())) {
        return;
      }
      const { id, useMfa, smtpId, mfaMailSubject, mfaMailBody, maxCount } = this.configuration;
      this.show(await this.sendRequest.post(ApiRoute.systemConfiguration, {
        id: id || null,
        useMfa,
        smtpId: useMfa ? smtpId : null,
        mfaMailSubject: useMfa ? mfaMailSubject : null,
        mfaMailBody: useMfa ? mfaMailBody : null,
        maxCount: useMfa ? maxCount : null,
      }));
      this.notify.success(this.translate.get("ui.saved"));
    } finally {
      this.saving.set(false);
    }
  }

  /** A mail that does not arrive would keep everyone out, the administrator as well. */
  private async confirmMfa(): Promise<boolean> {
    const data: ConfirmDialogData = {
      title: this.translate.get("ui.systemConfiguration.confirmTitle"),
      message: this.translate.get("ui.systemConfiguration.confirm"),
      confirmText: this.translate.get("ui.systemConfiguration.confirmButton"),
    };
    return !!(await firstValueFrom(this.dialog.open(ConfirmDialog, { width: "500px", data }).afterClosed()));
  }
}
