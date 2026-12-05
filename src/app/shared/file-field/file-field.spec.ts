import { ComponentFixture, TestBed } from "@angular/core/testing";
import { MatDialog } from "@angular/material/dialog";
import { vi } from "vitest";

import { FileField } from "./file-field";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { TranslatePipe } from "../translate-pipe";

const URL = "/api/bpm-process-execute/download-file/t1/invoice_pdf";

describe("FileField", () => {
  let fixture: ComponentFixture<FileField>;
  let page: HTMLElement;
  const download = vi.fn();

  /** The stored PDF of a record, as a field of a task gets it. */
  async function show(readOnly: boolean, url: string | null = URL): Promise<void> {
    download.mockReset().mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      declarations: [FileField, TranslatePipe],
      providers: [
        { provide: SendRequest, useValue: { download } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: Translate, useValue: { get: (key: string) => key } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(FileField);
    fixture.componentRef.setInput("readOnly", readOnly);
    fixture.componentRef.setInput("downloadUrl", url);
    fixture.componentInstance.writeValue({ id: "f1", fileName: "invoice.pdf", mimeType: "application/pdf" });
    fixture.detectChanges();
    page = fixture.nativeElement as HTMLElement;
  }

  it("only shows a file that is read, with the eye and the download, and nothing to change it", async () => {
    await show(true);
    expect(page.querySelector(".ff-name")?.textContent).toContain("invoice.pdf");
    expect(page.querySelector(".ff-button")).toBeNull();
    expect(page.querySelector("input[type=file]")).toBeNull();
    expect(page.querySelector(".ff-clear")).toBeNull();
    expect(page.querySelector(".fa-eye")).not.toBeNull();
    page.querySelector(".fa-download")!.closest("button")!.click();
    expect(download).toHaveBeenCalledWith(URL);
  });

  it("offers a new file and taking the old one out when it is filled in", async () => {
    await show(false);
    expect(page.querySelector(".ff-button")).not.toBeNull();
    expect(page.querySelector(".ff-clear")).not.toBeNull();
  });

  it("offers no download without a place to download from", async () => {
    await show(true, null);
    expect(page.querySelector(".fa-download")).toBeNull();
    expect(page.querySelector(".ff-name")?.textContent).toContain("invoice.pdf");
  });
});
