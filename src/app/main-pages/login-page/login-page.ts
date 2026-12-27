import { HttpErrorResponse } from "@angular/common/http";
import { Component, signal } from "@angular/core";
import { SendRequest } from "../../services/send-request";
import { Router } from "@angular/router";
import { ApiRoute } from "../../shared/ApiRoute";
import { Notify } from "../../services/notify";
import { Session } from "../../services/session";
import { Translate } from "../../services/translate";
import { environment } from "../../../environments/environment";

/** The header by which the server says that a code was sent and has to be entered (LoginServiceImpl.USE_MFA_HEADER). */
const USE_MFA_HEADER = "Use-Mfa";

@Component({
  selector: "app-login-page",
  standalone: false,
  templateUrl: "./login-page.html",
  styleUrl: "./login-page.css",
})
export class LoginPage {
  username = "";
  password = "";
  /** The code from the mail, asked for only when the sign in is confirmed by one. */
  code = "";

  /** The password was right and the code from the mail is waited for. */
  readonly codeStep = signal(false);
  readonly sending = signal(false);

  /**
   * The licence and the source of this version, offered under the sign in card as well, because
   * article 13 of the AGPL speaks of every user interacting with the application over a network -
   * and whoever is reading this page has not signed in yet, so the menu is not there to carry it.
   */
  readonly licenceUrl = "https://www.gnu.org/licenses/agpl-3.0.html";
  readonly sourceUrl = environment.sourceUrl;

  constructor(public sendRequest: SendRequest,
    public router: Router,
    private session: Session,
    private notify: Notify,
    private translate: Translate
  ) {}

  /** The first step. Sent again from the second one, it brings a new code. */
  async onSubmit(): Promise<void> {
    if (this.sending()) {
      return;
    }
    this.sending.set(true);
    try {
      const answer = await this.sendRequest.postResponse(ApiRoute.login, { username: this.username, password: this.password });
      if (answer.headers.get(USE_MFA_HEADER) === "true") {
        if (this.codeStep()) {
          this.notify.success(this.translate.get("ui.login.codeSentAgain"));
        }
        this.code = "";
        this.codeStep.set(true);
        return;
      }
      await this.enter();
    } finally {
      this.sending.set(false);
    }
  }

  async submitCode(): Promise<void> {
    // copied from a mail, the code easily brings a space along
    const code = this.code.replace(/\s/g, "");
    if (!code || this.sending()) {
      return;
    }
    this.sending.set(true);
    try {
      await this.sendRequest.post(ApiRoute.loginCode, { code }, { notifyError: false });
      await this.enter();
    } catch (error) {
      const response = error as HttpErrorResponse;
      if (response?.status === 401) {
        // the time or the attempts for the code have run out: "your session has expired" would say nothing to someone who has none yet
        this.back();
        this.notify.error(this.translate.get("ui.login.codeExpired"));
      } else {
        this.notify.error(response?.error?.message || this.translate.get("ui.unexpectedError"));
      }
    } finally {
      this.sending.set(false);
    }
  }

  back(): void {
    this.code = "";
    this.password = "";
    this.codeStep.set(false);
  }

  private async enter(): Promise<void> {
    await this.session.load();
    this.password = "";
    this.router.navigate(["/"]);
  }
}
