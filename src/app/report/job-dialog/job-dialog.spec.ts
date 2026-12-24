import { vi } from "vitest";

import { JobDialog, JobDialogData } from "./job-dialog";
import { ApiRoute } from "../../shared/ApiRoute";
import { DatabaseColumn } from "../../shared/database-table";

const JOB_TYPES: DatabaseColumn = {
  fieldName: "jobType", description: "Kind of job", columnType: "STRING" as never,
  listOfValues: ["SEND_MAIL", "EXECUTE", "EXPORT_FILE", "IMPORT_FILE", "RABBITMQ_SEND"]
    .map((value) => ({ value, option: value })),
};
const MAIL_SERVERS: DatabaseColumn = {
  fieldName: "smtpId", description: "Mail server", columnType: "UUID" as never,
  listOfValues: [{ value: "s1", option: "Office" }],
};

/** The dialog with the server answered here; nothing leaves the test. */
function open(data: Partial<JobDialogData>) {
  const get = vi.fn(() => Promise.resolve([]));
  const post = vi.fn((url: string, body: object) => Promise.resolve(
    url === ApiRoute.rabbitmqServerTable ? { list: [{ id: "q1", name: "Accounting" }] } : { id: "j1", ...body }));
  const close = vi.fn();
  const dialog = new JobDialog({ columns: [JOB_TYPES, MAIL_SERVERS], ...data }, { close } as never,
    { get, post } as never, { get: (key: string) => key } as never);
  dialog.ngOnInit();
  return { dialog, post, close };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

const kinds = (dialog: JobDialog) => dialog.jobTypeOptions().map((option) => option.value);

describe("a job that sends to RabbitMQ", () => {
  it("is offered only for a JSON report", () => {
    expect(kinds(open({ reportId: "r1", reportType: "JSON" }).dialog)).toContain("RABBITMQ_SEND");
    expect(kinds(open({ reportId: "r1", reportType: "SQL" }).dialog)).not.toContain("RABBITMQ_SEND");
    expect(kinds(open({ reportId: "r1", reportType: "JASPER" }).dialog)).not.toContain("RABBITMQ_SEND");
  });

  it("reads the servers when the column brings none, and needs the server, the exchange and the routing key", async () => {
    const { dialog, post } = open({ reportId: "r1", reportType: "JSON" });
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.rabbitmqServerTable, expect.anything());
    expect(dialog.rabbitOptions()).toEqual([{ value: "q1", label: "Accounting" }]);

    dialog.job.name = "Invoices to accounting";
    dialog.jobTypeChanged("RABBITMQ_SEND");
    expect(dialog.canSave()).toBe(false);
    dialog.job.rabbitServerId = "q1";
    dialog.job.rabbitExchange = "accounting";
    expect(dialog.canSave()).toBe(false);
    dialog.job.rabbitRoute = "invoice.created";
    expect(dialog.canSave()).toBe(true);
  });

  it("sends nothing of a mail or a file, and another kind of job sends nothing of RabbitMQ", async () => {
    const { dialog, post } = open({ reportId: "r1", reportType: "JSON" });
    await flush();
    dialog.job.name = "Invoices to accounting";
    dialog.jobTypeChanged("SEND_MAIL");
    Object.assign(dialog.job, { receive: "ana@example.com", mailSubject: "Invoices", fileName: "invoices.json" });
    dialog.outputTypeChanged("ATTACHMENT");
    dialog.jobTypeChanged("RABBITMQ_SEND");
    Object.assign(dialog.job, {
      rabbitServerId: "q1", rabbitExchange: " accounting ", rabbitRoute: "invoice.created",
      rabbitReplyTo: " accounting.reply ", rabbitType: "   ",
    });
    dialog.save();
    await flush();
    expect(post).toHaveBeenLastCalledWith(ApiRoute.reportJob, expect.objectContaining({
      jobType: "RABBITMQ_SEND", rabbitServerId: "q1", rabbitExchange: "accounting", rabbitRoute: "invoice.created",
      rabbitReplyTo: "accounting.reply", rabbitType: null,
      receive: null, mailSubject: null, jobOutputType: null, fileName: null, filePath: null,
    }));

    const other = open({ reportId: "r1", reportType: "JSON" });
    await flush();
    other.dialog.job.name = "Invoices to a file";
    other.dialog.jobTypeChanged("RABBITMQ_SEND");
    Object.assign(other.dialog.job, {
      rabbitServerId: "q1", rabbitExchange: "accounting", rabbitRoute: "x", rabbitReplyTo: "r", rabbitType: "t",
    });
    other.dialog.jobTypeChanged("EXPORT_FILE");
    Object.assign(other.dialog.job, { filePath: "/srv/export", fileName: "invoices.json" });
    other.dialog.save();
    await flush();
    expect(other.post).toHaveBeenLastCalledWith(ApiRoute.reportJob, expect.objectContaining({
      rabbitServerId: null, rabbitExchange: null, rabbitRoute: null, rabbitReplyTo: null, rabbitType: null,
    }));
  });
});
