import { HttpHeaders, HttpResponse } from "@angular/common/http";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { Router } from "@angular/router";
import { vi } from "vitest";

import { LoginPage } from "./login-page";
import { SendRequest } from "../../services/send-request";
import { Notify } from "../../services/notify";
import { Session } from "../../services/session";
import { ApiRoute } from "../../shared/ApiRoute";
import { TranslatePipe } from "../../shared/translate-pipe";

describe("LoginPage", () => {
  let fixture: ComponentFixture<LoginPage>;
  // nothing reaches the server: the calls are answered here
  const post = vi.fn();
  const postResponse = vi.fn();
  const load = vi.fn();
  const navigate = vi.fn();
  const success = vi.fn();
  const error = vi.fn();

  beforeEach(async () => {
    post.mockReset().mockResolvedValue(undefined);
    postResponse.mockReset().mockResolvedValue(new HttpResponse({ status: 204 }));
    load.mockReset().mockResolvedValue({ id: "u1", username: "admin" });
    navigate.mockReset().mockResolvedValue(true);
    success.mockReset();
    error.mockReset();
    await TestBed.configureTestingModule({
      // only the pipe of the shared module: the rest of it is not on this page
      declarations: [LoginPage, TranslatePipe],
      imports: [FormsModule, MatFormFieldModule, MatInputModule],
      providers: [
        { provide: SendRequest, useValue: { post, postResponse } },
        { provide: Session, useValue: { load } },
        { provide: Notify, useValue: { success, error } },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
  });

  it("signs in with what was typed, reads the session and opens the home page", async () => {
    const page = fixture.nativeElement as HTMLElement;
    const [username, password] = Array.from(page.querySelectorAll("input")) as HTMLInputElement[];
    username.value = "admin";
    username.dispatchEvent(new Event("input"));
    password.value = "secret";
    password.dispatchEvent(new Event("input"));
    (page.querySelector("button[type=submit]") as HTMLButtonElement).click();
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(["/"]));

    expect(postResponse).toHaveBeenCalledWith(ApiRoute.login, { username: "admin", password: "secret" });
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.invocationCallOrder[0]).toBeLessThan(navigate.mock.invocationCallOrder[0]);
  });

  it("goes on only once the server has let the user in", async () => {
    postResponse.mockReturnValue(new Promise(() => undefined));
    fixture.componentInstance.onSubmit();
    await fixture.whenStable();
    expect(load).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("offers the licence and the source before signing in", () => {
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(links).toContain("https://www.gnu.org/licenses/agpl-3.0.html");
    expect(links).toContain(fixture.componentInstance.sourceUrl);
  });

  /** The password was right and the server asks for the code from the mail. */
  async function waitForCode(): Promise<LoginPage> {
    const page = fixture.componentInstance;
    page.username = "admin";
    page.password = "secret";
    postResponse.mockResolvedValue(new HttpResponse({ status: 204, headers: new HttpHeaders({ "Use-Mfa": "true" }) }));
    await page.onSubmit();
    await fixture.whenStable();
    return page;
  }

  it("asks for the code from the mail before it lets the user in", async () => {
    const page = await waitForCode();
    expect(load).not.toHaveBeenCalled();
    const input = (fixture.nativeElement as HTMLElement).querySelector("input[name=code]") as HTMLInputElement;
    expect(input.autocomplete).toBe("one-time-code");

    page.code = " 0471 8293 ";
    await page.submitCode();
    expect(post).toHaveBeenLastCalledWith(ApiRoute.loginCode, { code: "04718293" }, { notifyError: false });
    expect(load).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(["/"]);
  });

  it("stays on the code when it is wrong, with what the server said", async () => {
    const page = await waitForCode();
    page.code = "1";
    post.mockRejectedValue({ status: 400, error: { message: "Wrong code" } });
    await page.submitCode();
    expect(error).toHaveBeenCalledWith("Wrong code");
    expect(page.codeStep()).toBe(true);
    expect(page.sending()).toBe(false);
  });

  it("goes back to the password when the time for the code has run out", async () => {
    const page = await waitForCode();
    page.code = "1";
    post.mockRejectedValue({ status: 401 });
    await page.submitCode();
    expect(page.codeStep()).toBe(false);
    expect(page.password).toBe("");
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("sends a new code with the same username and password", async () => {
    const page = await waitForCode();
    page.code = "1";
    await page.onSubmit();
    expect(postResponse).toHaveBeenLastCalledWith(ApiRoute.login, { username: "admin", password: "secret" });
    expect(page.codeStep()).toBe(true);
    expect(page.code).toBe("");
    expect(success).toHaveBeenCalledTimes(1);
  });
});
