// Takes the screenshots of the user guide (docs/public/screenshots/{en,sr}) in headless Chrome.
//
// The front must be running (npm start); the back is not needed: every call to it is answered here
// with made-up data, so no real record ever ends up in the guide and every shot shows the same thing
// in both languages. Labels of the built-in tables come from the resource bundles of the back
// (../Formuvia/resources), as the server would send them.
//
//   node scripts/docs-screenshots.mjs [--url http://localhost:4200] [--only table,roles] [--out dir]
//
// Desktop shots are 1280x800 at 1.5x, phone shots 390x760 at 2x; a dialog is cut out of the screen.

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const at = process.argv.indexOf("--" + name);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const FRONT = arg("url", "http://localhost:4200").replace(/\/$/, "");
const OUT = arg("out", join(ROOT, "docs/public/screenshots"));
const ONLY = arg("only", "").split(",").filter(Boolean);
const API = "http://localhost:8080/Formuvia";
const PORT = 9571;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ texts of the server */

const LANGS = { en: { tag: "en-US", bundle: "en_US" }, sr: { tag: "sr-Latn-RS", bundle: "sr_Latn_RS" } };

function readBundle(group, suffix) {
  const file = join(ROOT, "../Formuvia/resources", `resource_bundle_${group}_${suffix}.properties`);
  const texts = {};
  for (const line of readFileSync(file, "latin1").split(/\r?\n/)) {
    const at = line.indexOf("=");
    if (at > 0 && !line.startsWith("#")) {
      texts[line.slice(0, at).trim()] = line.slice(at + 1).trim()
        .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
  }
  return texts;
}

/* ------------------------------------------------------------------ made-up data */

function data(lang) {
  const bundle = Object.assign({}, ...["dto", "menu", "enum", "common"].map((group) => readBundle(group, LANGS[lang].bundle)));
  const text = (key) => bundle[key] ?? key;
  const tr = (en, sr) => (lang === "en" ? en : sr);

  /** A built-in table as the server sends it: names from the bundle, hidden fields only in allColumns. */
  const table = (dto, fields, list, extra = {}) => {
    const columns = fields.map(([fieldName, columnType, flags = ""]) => ({
      fieldName, columnType, description: text(`${dto}.${fieldName}`),
      ...(flags.includes("h") ? { hidden: true } : {}),
      ...(flags.includes("r") ? { editable: false } : {}),
    }));
    // the other fields of the DTO are only in allColumns, which is where the dialogs take their labels
    const known = new Set(columns.map((one) => one.fieldName));
    const rest = Object.keys(bundle).filter((key) => key.startsWith(dto + ".") && key !== dto + ".title")
      .map((key) => key.slice(dto.length + 1)).filter((field) => !known.has(field))
      .map((fieldName) => ({ fieldName, columnType: "STRING", description: text(`${dto}.${fieldName}`), hidden: true }));
    return {
      name: text(`${dto}.title`), column: columns.filter((one) => !one.hidden), allColumns: [...columns, ...rest],
      list, total: extra.total ?? list.length, numberOfPages: 1, hasAdd: true, hasUpdate: true, hasDelete: true, ...extra,
    };
  };

  const roles = [
    ["admin", tr("Everything in the application", "Sve u aplikaciji")],
    ["invoice_view", tr("Looks up invoices", "Pregled faktura")],
    ["invoice_edit", tr("Enters and changes invoices", "Unos i izmena faktura")],
    ["partner_view", tr("Looks up partners", "Pregled partnera")],
    ["partner_edit", tr("Enters and changes partners", "Unos i izmena partnera")],
    ["sales_reports", tr("Sales reports", "Izveštaji prodaje")],
    ["procurement", tr("Approves purchases", "Odobrava nabavke")],
  ].map(([code, description], i) => ({ id: "role" + i, code, description }));

  const people = [
    ["ana", "Ana", "Petrović"], ["marko", "Marko", "Jovanović"], ["jelena", "Jelena", "Nikolić"],
    ["nikola", "Nikola", "Stojanović"], ["milica", "Milica", "Ilić"], ["stefan", "Stefan", "Đorđević"],
  ];
  const users = people.map(([username, name, surname], i) => ({
    id: "user" + i, username, name, surname, email: `${username}@example.com`, active: i !== 4,
  }));

  const menu = [
    { icon: "fa-solid fa-gear", name: text("menu.administration"), children: [
      { icon: "fa-solid fa-users", name: text("menu.users"), url: "/users", children: [] },
      { icon: "fa-solid fa-user-shield", name: text("menu.roles"), url: "/roles", children: [] },
      { icon: "fa-solid fa-people-group", name: text("menu.bpmGroups"), url: "/bpm-group", children: [] },
      { icon: "fa-solid fa-sitemap", name: text("menu.model"), url: "/model", children: [] },
      { icon: "fa-solid fa-file-invoice", name: text("menu.reports"), url: "/report-group", children: [] },
      { icon: "fa-solid fa-envelope", name: text("menu.smtp"), url: "/smtp", children: [] },
      { icon: "fa-solid fa-right-left", name: text("menu.rabbitServer"), url: "/rabbitmq-server", children: [] },
      { icon: "fa-solid fa-language", name: text("menu.translation"), url: "/translation", children: [] },
      { icon: "fa-solid fa-sliders", name: text("menu.systemConfiguration"), url: "/system-configuration", children: [] },
      { icon: "fa-solid fa-box-open", name: text("menu.schemaTransfer"), url: "/schema-transfer", children: [] },
    ] },
    { icon: "fa-solid fa-calculator", name: tr("Accounting", "Knjigovodstvo"), children: [
      { icon: "fa-solid fa-file-invoice-dollar", name: tr("Invoices", "Fakture"), url: "/preview/model/m1", children: [] },
      { icon: "fa-solid fa-handshake", name: tr("Partners", "Partneri"), url: "/preview/model/m2", children: [] },
    ] },
    { icon: "fa-solid fa-chart-line", name: tr("Sales reports", "Izveštaji prodaje"), children: [
      { icon: "fa-solid fa-table", name: tr("Turnover by partner", "Promet po partneru"), url: "/report/preview/r1", children: [] },
    ] },
    { icon: "fa-solid fa-list-check", name: text("menu.tasks"), url: "/task/list", children: [] },
    { icon: "fa-solid fa-clock", name: text("menu.jobs"), url: "/job/list", children: [] },
    { icon: "fa-solid fa-bell", name: text("menu.notifications"), url: "/notification", children: [] },
  ];

  const partners = ["Alfa d.o.o.", "Beta Trade", tr("Gamma Engineering", "Gama Inženjering"), tr("Delta Logistics", "Delta Logistika"),
    "Epsilon Soft", "Zeta Market", tr("Eta Construction", "Eta Gradnja"), "Theta Pharm"];
  const invoiceColumns = [
    { fieldName: "number", description: tr("Number", "Broj"), columnType: "STRING", inDescription: true },
    { fieldName: "date", description: tr("Date", "Datum"), columnType: "LOCALDATE" },
    { fieldName: "partner", description: tr("Partner", "Partner"), columnType: "STRING", inDescription: true },
    { fieldName: "amount", description: tr("Amount", "Iznos"), columnType: "BIGDECIMAL", length: 2 },
    { fieldName: "paid", description: tr("Paid", "Plaćeno"), columnType: "BOOLEAN" },
  ];
  const amounts = [184500, 36200.5, 1250000, 74900, 412300, 9800, 865000, 151750];
  const invoices = {
    name: tr("Invoices", "Fakture"), description: tr("Invoices sent to partners", "Fakture poslate partnerima"),
    column: invoiceColumns, allColumns: [{ fieldName: "id", description: "Id", columnType: "UUID" }, ...invoiceColumns],
    list: partners.map((partner, i) => ({
      id: "inv" + i, number: `2026-${100 + i}`, date: `2026-11-${String(28 - i * 3).padStart(2, "0")}`,
      partner, amount: amounts[i], paid: i % 3 !== 1,
    })),
    total: 37, numberOfPages: 4, hasAdd: true, hasUpdate: true, hasDelete: true, saveUrl: "/preview/update/m1",
    totalColumns: { amount: 2984450.5 },
    procedures: [{ id: "pr1", name: tr("Recalculate", "Preračunaj"), icon: "fa-solid fa-calculator" }],
    jaspers: [{ id: "j1", name: tr("Invoice", "Faktura") }],
    processes: [{ value: "p1", option: tr("Invoice approval", "Odobrenje fakture") }],
  };

  const history = [
    { appUserUsername: "marko", appUserName: "Marko", appUserSurname: "Jovanović", action: text("TrackAction.UPDATE"), time: "2026-12-02T14:12:00",
      changes: [{ fieldName: tr("Paid", "Plaćeno"), columnType: "BOOLEAN", oldData: false, newData: true }] },
    { appUserUsername: "ana", appUserName: "Ana", appUserSurname: "Petrović", action: text("TrackAction.UPDATE"), time: "2026-11-29T09:41:00",
      changes: [
        { fieldName: tr("Amount", "Iznos"), columnType: "BIGDECIMAL", oldData: "182000", newData: "184500" },
        { fieldName: tr("Date", "Datum"), columnType: "LOCALDATE", oldData: "2026-11-27", newData: "2026-11-28" },
      ] },
    { appUserUsername: "ana", appUserName: "Ana", appUserSurname: "Petrović", action: text("TrackAction.INSERT"), time: "2026-11-28T16:05:00",
      changes: [
        { fieldName: tr("Number", "Broj"), columnType: "STRING", newData: "2026-100" },
        { fieldName: tr("Partner", "Partner"), columnType: "STRING", newData: "Alfa d.o.o." },
        { fieldName: tr("Amount", "Iznos"), columnType: "BIGDECIMAL", newData: "182000" },
      ] },
  ];

  const groups = [
    { id: "g1", name: tr("Procurement", "Nabavka") },
    { id: "g2", name: tr("Management", "Uprava") },
    { id: "g3", name: tr("Accounting", "Knjigovodstvo") },
  ];

  const smtps = [
    { id: "s1", name: tr("Company mail", "Firmina pošta"), sender: "formuvia@example.com", host: "smtp.example.com", port: 587, auth: true },
    { id: "s2", name: tr("Notifications", "Obaveštenja"), sender: "noreply@example.com", host: "mail.example.com", port: 465, auth: true },
  ];

  /** The tree of the Model: menus with their tables, under the root the server names. */
  const node = (id, type, name, code, icon, children = []) => ({ id, type, name, code, icon, children,
    ...(type === "TABLE" ? { dialogWidth: 800, columnNumber: 2, rowNumber: 5, previewRoleId: "role1", addRoleId: "role2", updateRoleId: "role2", deleteRoleId: "role0" } : {}) });
  const tree = { name: text("model.root"), children: [
    node("menu1", "MENU", tr("Accounting", "Knjigovodstvo"), null, "fa-solid fa-calculator", [
      node("m1", "TABLE", tr("Invoices", "Fakture"), "invoice", "fa-solid fa-file-invoice-dollar"),
      node("m2", "TABLE", tr("Partners", "Partneri"), "partner", "fa-solid fa-handshake"),
    ]),
    node("menu2", "MENU", tr("Procurement", "Nabavka"), null, "fa-solid fa-cart-shopping", [
      node("m3", "TABLE", tr("Purchase requests", "Zahtevi za nabavku"), "purchase_request", "fa-solid fa-file-signature", [
        node("m4", "TABLE", tr("Items", "Stavke"), "purchase_item", "fa-solid fa-list"),
      ]),
    ]),
  ] };

  const column = (code, name, columnType, rowIndex, columnIndex, extra = {}) => ({
    id: "c-" + code, modelId: "m1", code, name, columnType, nullable: true, showInTable: true, showable: true, editable: true,
    textArea: false, inDescriptionForCodebook: false, rowIndex, columnIndex, colspan: 1, conditions: [], ...extra });
  const columns = [
    column("number", tr("Number", "Broj"), "STRING", 1, 1, { length: 20, nullable: false, inDescriptionForCodebook: true }),
    column("date", tr("Date", "Datum"), "LOCALDATE", 1, 2, { nullable: false }),
    column("partner", tr("Partner", "Partner"), "UUID", 2, 1, { codebookId: "m2", nullable: false }),
    column("amount", tr("Amount", "Iznos"), "BIGDECIMAL", 2, 2, { length: 2 }),
    column("paid", tr("Paid", "Plaćeno"), "BOOLEAN", 3, 1),
    column("note", tr("Note", "Napomena"), "STRING", 4, 1, { colspan: 2, textArea: true, showInTable: false }),
  ];

  const D = (id, name, type, children = [], extra = {}) => ({ id, name, type, isAcceptEnd: false, isRejectEnd: false, atLeastEnter: 1,
    receiveNotification: [], changeColumns: [], children, ...extra });
  const process = { id: "p1", modelId: "m1", name: tr("Invoice approval", "Odobrenje fakture"), smtpId: "s1", items: [
    D("i1", tr("Check the invoice", "Provera fakture"), "TASK", [
      D("i2", tr("Approval by the director", "Odobrenje direktora"), "TASK", [
        D("i3", tr("Mark as approved", "Označi kao odobrenu"), "EXECUTE_PROCEDURE", [], { previousAccept: true, procedure: "invoice_approved", isAcceptEnd: true }),
      ], { previousAccept: true, bpmGroupId: "g2", isRejectEnd: true, changeColumns: [{ modelColumnId: "c-note" }] }),
      D("i4", tr("Back to accounting", "Vraćanje knjigovodstvu"), "SEND_NOTIFICATION", [], { previousAccept: false, bpmGroupId: "g3",
        mailSubject: tr("Invoice returned", "Faktura vraćena"), mailBody: "<p>…</p>", isAcceptEnd: true }),
    ], { bpmGroupId: "g3", changeColumns: [{ modelColumnId: "c-amount" }, { modelColumnId: "c-note" }] }),
  ] };

  const reportGroups = [
    { id: "g1", name: tr("Sales reports", "Izveštaji prodaje"), roleId: "role5", roleCode: "sales_reports", icon: "fa-solid fa-chart-line" },
    { id: "g2", name: tr("Finance", "Finansije"), roleId: "role2", roleCode: "invoice_edit", icon: "fa-solid fa-coins" },
  ];
  const reportType = (value) => ({ value, option: text("ReportType." + value) });
  const reports = [
    { id: "r1", reportGroupId: "g1", type: "SQL", name: tr("Turnover by partner", "Promet po partneru"), description: tr("Invoiced amount per partner in a period", "Fakturisano po partneru u periodu") },
    { id: "r2", reportGroupId: "g1", type: "JASPER", name: tr("Monthly sales", "Mesečna prodaja"), description: tr("PDF for the management", "PDF za upravu") },
    { id: "r3", reportGroupId: "g1", type: "EXECUTE", name: tr("Close the month", "Zatvaranje meseca"), description: tr("Marks the invoices of a month as closed", "Označava fakture meseca kao zatvorene") },
  ];

  return {
    groups, smtps, tree, columns, process, reportGroups, reports,
    reportGroupTable: table("ReportGroupDTO", [["id", "UUID", "h"], ["name", "STRING"], ["roleId", "UUID", "h"], ["roleCode", "STRING"], ["icon", "STRING"]], reportGroups),
    reportTable: (() => {
      const t = table("ReportDTO", [["id", "UUID", "h"], ["reportGroupId", "UUID", "h"], ["type", "STRING", "r"], ["name", "STRING"], ["description", "STRING"]], reports);
      t.column.concat(t.allColumns).filter((one) => one.fieldName === "type").forEach((one) => (one.listOfValues = ["SQL", "JSON", "EXECUTE", "JASPER"].map(reportType)));
      return t;
    })(),
    // twenty notifications of Ana, enough for the list to need its own scroll
    notifications: table("NotificationDTO", [["id", "UUID", "h"], ["seen", "BOOLEAN"], ["notificationDate", "LOCALDATETIME"], ["title", "STRING"], ["body", "STRING"], ["url", "STRING"]],
      Array.from({ length: 20 }, (_, i) => ({
        id: "n" + i, seen: i > 1, notificationDate: `2026-12-${String(5 - Math.floor(i / 5)).padStart(2, "0")}T${String(17 - (i % 5) * 2).padStart(2, "0")}:15:00`,
        title: i % 3 ? tr("New task", "Novi zadatak") : tr("Job failed", "Posao nije prošao"),
        body: i % 3 ? tr("You have a new task: Approve the invoice", "Imate nov zadatak: Odobrenje fakture") : tr("Import of partners did not go through", "Uvoz partnera nije prošao"),
        url: i % 3 ? "task/t" + i : "",
      })), { total: 20 }),
    // the jobs of the report Turnover by partner, the same two the Jobs page shows for it
    jobTable: (() => {
      const t = table("JobItemDTO", [["id", "UUID", "h"], ["name", "STRING"], ["active", "BOOLEAN"]], [
        { id: "jb1", name: tr("Daily turnover to the management", "Dnevni promet upravi"), active: true },
        { id: "jb4", name: tr("Unpaid invoices to accounting", "Neplaćene fakture knjigovodstvu"), active: false },
      ]);
      t.allColumns.filter((one) => one.fieldName === "jobType").forEach((one) => (one.listOfValues =
        ["SEND_MAIL", "EXECUTE", "EXPORT_FILE", "RABBITMQ_SEND"].map((value) => ({ value, option: text("JobType." + value) }))));
      return t;
    })(),
    // the same reports with the first one a JSON report, for the job that sends it to RabbitMQ
    jsonReportTable: (() => {
      const t = table("ReportDTO", [["id", "UUID", "h"], ["reportGroupId", "UUID", "h"], ["type", "STRING", "r"], ["name", "STRING"], ["description", "STRING"]],
        reports.map((one, i) => (i ? one : { ...one, type: "JSON", name: tr("Unsent invoices", "Neposlate fakture"), description: tr("Invoices not yet sent to accounting, as JSON", "Fakture koje još nisu poslate knjigovodstvu, kao JSON") })));
      t.column.concat(t.allColumns).filter((one) => one.fieldName === "type").forEach((one) => (one.listOfValues = ["SQL", "JSON", "EXECUTE", "JASPER"].map(reportType)));
      return t;
    })(),
    groupTable: table("BpmGroupDTO", [["id", "UUID", "hr"], ["name", "STRING"]], groups, { className: "BpmGroupDTO" }),
    rabbitServerTable: table("RabbitServerDTO", [["id", "UUID", "h"], ["name", "STRING"], ["host", "STRING"], ["port", "INTEGER"], ["virtualHost", "STRING"], ["username", "STRING"]],
      [{ id: "q1", name: tr("Accounting", "Knjigovodstvo"), host: "rabbitmq.example.com", port: 5671, virtualHost: "/", username: "formuvia" }]),
    // a queue on the server of accounting that brings invoices into the table
    modelRabbitTable: table("ModelRabbitDTO", [["id", "UUID", "h"], ["rabbitServerId", "UUID", "h"], ["rabbitServerName", "STRING"],
      ["modelId", "UUID", "h"], ["modelName", "STRING", "h"], ["queue", "STRING"], ["exchange", "STRING"], ["route", "STRING"],
      ["description", "STRING"], ["canInsert", "BOOLEAN"], ["canUpdate", "BOOLEAN"], ["canDelete", "BOOLEAN"], ["active", "BOOLEAN"]],
      [{ id: "mr1", rabbitServerId: "q1", rabbitServerName: tr("Accounting", "Knjigovodstvo"), modelId: "m1", modelName: tr("Invoices", "Fakture"),
        queue: tr("formuvia.invoice", "formuvia.faktura"), exchange: tr("accounting.invoice", "knjigovodstvo.faktura"), route: tr("invoice", "faktura"),
        description: tr("Invoices from the accounting program", "Fakture iz knjigovodstvenog programa"), canInsert: true, canUpdate: true, canDelete: false, active: true }]),
    // names of the invoices table in every language, and one text of the application itself
    translationTable: table("TranslationDTO", [["id", "UUID", "h"], ["code", "STRING"], ["eng", "STRING"], ["srLatn", "STRING"], ["srCyr", "STRING"]], [
      { id: "t1", code: tr("Invoice date", "Datum fakture"), eng: "Invoice date", srLatn: "Datum fakture", srCyr: "Датум фактуре" },
      { id: "t2", code: tr("Amount", "Iznos"), eng: "Amount", srLatn: "Iznos", srCyr: "Износ" },
      { id: "t3", code: tr("Invoices", "Fakture"), eng: "Invoices", srLatn: "Fakture", srCyr: "Фактуре" },
      { id: "t4", code: "menu.smtp", eng: "Outgoing mail", srLatn: "Odlazna pošta", srCyr: "Одлазна пошта" },
    ]),
    smtpTable: table("SmtpDTO", [["id", "UUID", "h"], ["name", "STRING"], ["sender", "STRING"], ["host", "STRING"], ["port", "INTEGER"], ["auth", "BOOLEAN"]], smtps, { className: "SmtpDTO" }),
    processTable: table("BpmModelDTO", [["id", "UUID", "h"], ["name", "STRING"]], [{ id: "p1", name: process.name }]),
    reportInfo: {
      title: reports[0].name, description: reports[0].description, reportType: "SQL", parameters: [
        { code: "date_from", name: tr("From", "Od"), type: "LOCALDATE", nullable: false, defaultValue: "2026-11-01" },
        { code: "date_to", name: tr("To", "Do"), type: "LOCALDATE", nullable: false, defaultValue: "2026-11-30" },
      ],
    },
    reportResult: {
      columns: [
        { code: "partner", name: tr("Partner", "Partner"), columnType: "STRING" },
        { code: "invoices", name: tr("Invoices", "Broj faktura"), columnType: "LONG" },
        { code: "amount", name: tr("Amount", "Iznos"), columnType: "BIGDECIMAL" },
      ],
      list: partners.map((partner, i) => ({ partner, invoices: [6, 2, 9, 4, 5, 1, 7, 3][i], amount: amounts[i] * 3.2 })),
    },
    jobs: [
      { name: tr("Daily turnover to the management", "Dnevni promet upravi"), active: true, previousFire: "2026-12-04T07:00:00", nextFire: "2026-12-05T07:00:00",
        status: "SUCCESS", lastEndDate: "2026-12-04T07:00:04", jobId: "jb1", reportId: "r1" },
      { name: tr("Import of partners", "Uvoz partnera"), active: true, previousFire: "2026-12-04T06:00:00", nextFire: "2026-12-05T06:00:00",
        status: "FAIL", lastEndDate: "2026-12-04T06:00:02", errorText: tr("The file partners.xlsx was not found", "Fajl partneri.xlsx nije pronađen"), jobId: "jb2", modelId: "m2" },
      { name: tr("Monthly sales PDF", "Mesečna prodaja u PDF-u"), active: true, previousFire: "2026-12-01T08:00:00", nextFire: "2027-01-01T08:00:00",
        status: "SUCCESS", lastEndDate: "2026-12-01T08:00:12", jobId: "jb3", reportId: "r2" },
      { name: tr("Unpaid invoices to accounting", "Neplaćene fakture knjigovodstvu"), active: false, previousFire: "2026-11-28T09:00:00", nextFire: null,
        status: "SUCCESS", lastEndDate: "2026-11-28T09:00:03", jobId: "jb4", reportId: "r1" },
    ],
    // the keys of the first job: one handed to the invoicing system with its own (made-up) certificate, one without
    webhooks: {
      list: [
        { id: "wk1", bearerToken: "Zq8xT3vNw1LmR6pYc2HdK9sFa4JbE7uG0iVoXy5WtQe", description: tr("Invoicing system", "Sistem za fakturisanje"),
          useCertificate: true, certificate: "MIIBfDCCASGgAwIBAgIIMGupHLJd9TkwCgYIKoZIzj0EAwMwMTEQMA4GA1UEChMHRXhhbXBsZTEdMBsGA1UEAxMURm9ybXV2aWEgVGVzdCBDYWxsZXIwIBcNMjYxMjA2MTUxNDQzWhgPMjEyNjExMTIxNTE0NDNaMDExEDAOBgNVBAoTB0V4YW1wbGUxHTAbBgNVBAMTFEZvcm11dmlhIFRlc3QgQ2FsbGVyMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE2OwDUKu7qR873niESRo7w0BO/AvqFBFYwx8i1VOV4hPfL3+jl6TcWFCGn3U3hm0ig2ehxnQCmNTI76ZDe1TiXaMhMB8wHQYDVR0OBBYEFN175Q1acFgFSlSuijEjenQWgxtyMAoGCCqGSM49BAMDA0kAMEYCIQCNRPgMnajFTr3duu5YgJsPExqS2VSvkRRccxgHItAdWAIhALXxlgWNv6Ci+SguQzwqF1ojU4VUcGpI1eHl6mwEFT+p" },
        { id: "wk2", bearerToken: "Lm4Pq9sTz2XcV7bN1kRw6HyJd3FgA8uE0oIi5WeQtYr", description: tr("Night check", "Noćna provera"),
          useCertificate: false, certificate: null },
      ],
    },
    // the REST API keys of the invoices: a web shop that may only add, and an accounting program that may do everything
    restApiKeys: [
      { id: "rk1", bearerToken: "Hc7Wm2Qx9LpT4vNa6KsZ1bRd8YfE3uJ0gOiXy5PtVwq", description: tr("Web shop", "Veb prodavnica"),
        useCertificate: false, certificate: null, canInsert: true, canUpdate: false, canDelete: false },
      { id: "rk2", bearerToken: "Ub3Nk8Rt1ZqW6xMc9LpD2hFs7GaE4vJ0yOiTn5KwQe", description: tr("Accounting program", "Knjigovodstveni program"),
        useCertificate: false, certificate: null, canInsert: true, canUpdate: true, canDelete: true },
    ],
    // the start page: what waits for Ana, the jobs she sees, and the records she changed lately
    home: {
      tasks: [
        { id: "t1", taskName: tr("Approve the invoice", "Odobrenje fakture"), enterTime: "2026-12-04T09:15:00", isAssignedByMe: true },
        { id: "t2", taskName: tr("Approve the invoice", "Odobrenje fakture"), enterTime: "2026-12-04T08:40:00", isAssignedByMe: false },
        { id: "t3", taskName: tr("Check a new partner", "Provera novog partnera"), enterTime: "2026-12-03T16:05:00", isAssignedByMe: false },
      ],
      jobs: [
        { name: tr("Daily turnover to the management", "Dnevni promet upravi"), status: "SUCCESS", lastEndDate: "2026-12-04T07:00:04" },
        { name: tr("Import of partners", "Uvoz partnera"), status: "FAIL", lastEndDate: "2026-12-04T06:00:02" },
        { name: tr("Monthly sales PDF", "Mesečna prodaja u PDF-u"), status: "SUCCESS", lastEndDate: "2026-12-01T08:00:12" },
      ],
      tracks: [
        { id: "inv0", modelId: "m1", name: tr("Invoices", "Fakture"), action: "UPDATE", changeTime: "2026-12-04T10:12:00" },
        { id: "inv1", modelId: "m1", name: tr("Invoices", "Fakture"), action: "INSERT", changeTime: "2026-12-04T09:58:00" },
        { id: "p3", modelId: "m2", name: tr("Partners", "Partneri"), action: "UPDATE", changeTime: "2026-12-03T15:20:00" },
        { id: "inv7", modelId: "m1", name: tr("Invoices", "Fakture"), action: "DELETE", changeTime: "2026-12-03T11:02:00" },
        { id: "p5", modelId: "m2", name: tr("Partners", "Partneri"), action: "INSERT", changeTime: "2026-12-02T14:47:00" },
      ],
    },
    session: { id: "user0", username: "admin", name: "Ana", surname: "Petrović", menu },
    // a report of the JSON kind: the invoices of a period with their partner and items, as its query would build them
    jsonSession: { id: "user0", username: "admin", name: "Ana", surname: "Petrović", menu: menu.map((item) => item.children?.some((one) => one.url === "/report/preview/r1")
      ? { ...item, children: [...item.children, { icon: "fa-solid fa-code", name: tr("Invoices as JSON", "Fakture kao JSON"), url: "/report/preview/r4", children: [] }] }
      : item) },
    jsonInfo: {
      title: tr("Invoices as JSON", "Fakture kao JSON"), description: tr("Invoices of a period with their partner and items", "Fakture perioda sa partnerom i stavkama"), reportType: "JSON", parameters: [
        { code: "date_from", name: tr("From", "Od"), type: "LOCALDATE", nullable: false, defaultValue: "2026-11-01" },
        { code: "date_to", name: tr("To", "Do"), type: "LOCALDATE", nullable: false, defaultValue: "2026-11-30" },
      ],
    },
    // written out by hand, so the amounts keep their two decimals as the database writes them
    jsonResult: (() => {
      const k = (en, sr) => JSON.stringify(tr(en, sr));
      const products = [tr("Consulting", "Konsalting"), tr("License", "Licenca"), tr("Support", "Podrška")];
      return "[" + [0, 1, 2].map((i) => "{"
        + `${k("number", "broj")}:"2026-${100 + i}",`
        + `${k("date", "datum")}:"2026-11-${String(28 - i * 3).padStart(2, "0")}",`
        + `"partner":{${k("code", "sifra")}:"P-00${i + 1}",${k("name", "naziv")}:${JSON.stringify(partners[i])}},`
        + `${k("amount", "iznos")}:${amounts[i].toFixed(2)},`
        + `${k("paid", "placeno")}:${i === 1},`
        + `${k("note", "napomena")}:null,`
        + `${k("items", "stavke")}:[` + products.map((product, j) => `{${k("product", "proizvod")}:${JSON.stringify(product)},${k("quantity", "kolicina")}:${j + 1},${k("amount", "iznos")}:${(amounts[i] / 6 * (j + 1)).toFixed(2)}}`).join(",") + "]"
        + "}").join(",") + "]";
    })(),
    roles: table("RoleDTO", [["id", "UUID", "hr"], ["code", "STRING"], ["description", "STRING"]], roles, { className: "RoleDTO", saveUrl: "/role" }),
    users: table("AppUserDTO", [["id", "UUID", "hr"], ["username", "STRING"], ["name", "STRING"], ["surname", "STRING"], ["email", "STRING"], ["active", "BOOLEAN"]],
      users, { className: "AppUserDTO" }),
    allRoles: roles,
    invoices,
    history,
    text, tr,
  };
}

/* ------------------------------------------------------------------ the shots */

/**
 * Each shot: the route, what to do on it, and what to cut out. "dialog" cuts out the open dialog,
 * a selector cuts out that element, nothing takes the whole screen.
 */
/** Opens every node of the Model tree, a level at a time. */
const EXPAND_TREE = ["js", `(async () => { for (let i = 0; i < 4; i++) {
  document.querySelectorAll(".node .toggle:not(.hidden)").forEach((toggle) => { if (!toggle.querySelector(".open")) toggle.click(); });
  await new Promise((resolve) => setTimeout(resolve, 300)); } })()`];

// A record of the invoices as its entry form and its task get it from the server.
const invoiceForm = (d) => ({
  parentCodebook: {},
  fields: [
    { code: "id", name: "id", columnType: "UUID", value: "inv0" },
    { code: "number", name: d.tr("Number", "Broj"), columnType: "STRING", nullable: false, value: "2026-100", rowIndex: 1, columnIndex: 1, colspan: 1 },
    { code: "date", name: d.tr("Date", "Datum"), columnType: "LOCALDATE", nullable: false, value: "2026-11-28", rowIndex: 1, columnIndex: 2, colspan: 1 },
    { code: "partner", name: "Partner", columnType: "CODEBOOK", modelId: "m2", nullable: false, value: "a", rowIndex: 2, columnIndex: 1, colspan: 1,
      listOfValues: [{ value: "a", option: "P-001 Alfa d.o.o." }, { value: "b", option: "P-002 Beta Trade" }] },
    { code: "amount", name: d.tr("Amount", "Iznos"), columnType: "BIGDECIMAL", length: 2, nullable: true, value: 184500, rowIndex: 2, columnIndex: 2, colspan: 1 },
    { code: "document", name: d.tr("Document", "Dokument"), columnType: "FILE", nullable: true, value: null, rowIndex: 3, columnIndex: 1, colspan: 1 },
    { code: "paid", name: d.tr("Paid", "Plaćeno"), columnType: "BOOLEAN", nullable: true, value: false, rowIndex: 3, columnIndex: 2, colspan: 1 },
    { code: "note", name: d.tr("Note", "Napomena"), columnType: "STRING", textArea: true, nullable: true, value: "", rowIndex: 4, columnIndex: 1, colspan: 2 },
  ].map((field) => ({ editable: true, showable: true, ...field })),
});

// One run of the approval: checked by accounting, now waiting for the director.
const invoiceRun = (d) => ({ id: "e1", modelId: "p1", modelName: d.tr("Invoice approval", "Odobrenje fakture"), executeTime: "2026-12-04T09:10:00", endTime: null, active: true });
const invoiceRunSteps = (d) => {
  const item = (id, name, type, extra = {}) => ({ id, name, type, ...extra });
  return { ...invoiceRun(d), items: [{
    id: "s1", status: "ACCEPT", enterTime: "2026-12-04T09:10:00", endTime: "2026-12-04T09:40:00", taskUserName: "Ana", taskUserSurname: "Petrović",
    taskGroupName: d.tr("Accounting", "Knjigovodstvo"), item: item("i1", d.tr("Check the invoice", "Provera fakture"), "TASK"), children: [
      { id: "s2", status: "ACTIVE", enterTime: "2026-12-04T09:40:00", endTime: null, previousAccepted: true, taskUserName: "Marko", taskUserSurname: "Jovanović",
        item: item("i2", d.tr("Approval of the director", "Odobrenje direktora"), "TASK", { isRejectEnd: true }), children: [
          { previousAccepted: true, item: item("i3", d.tr("Notify accounting", "Obaveštenje knjigovodstvu"), "SEND_NOTIFICATION", { isAcceptEnd: true }), children: [] }] },
      { previousAccepted: false, item: item("i4", d.tr("Return to the sender", "Vraćanje pošiljaocu"), "SEND_NOTIFICATION", { isAcceptEnd: true }), children: [] }],
  }] };
};

const SHOTS = [
  // a fresh installation: nothing waits yet; the first steps of an administrator are always open
  { name: "home-first-steps", route: "/", routes: { "GET /api/home": {} }, height: 1000 },
  { name: "home", route: "/", height: 1480 },
  { name: "phone-home", route: "/", phone: true, height: 760 },
  { name: "roles", route: "/roles", act: [["click", "app-page-guide summary"]] },
  { name: "language", route: "/", act: [["click", "app-header app-search-select.language .trigger"]], clip: { x: 760, y: 0, width: 520, height: 330 } },
  { name: "change-password", route: "/", act: [["click", ".user-button"]], clip: "dialog" },
  { name: "table", route: "/preview/model/m1" },
  { name: "advanced-search", route: "/preview/model/m1", clip: "dialog", act: (d) => [["click", ".toolbar .advanced-button"],
    ["pick", ".criterion app-search-select", 0, d.tr("Amount", "Iznos")], ["pick", ".criterion app-search-select", 1, d.tr("greater than", "veće od")],
    ["type", ".criterion input.fd-input", "100000"]] },
  { name: "history-panel", route: "/preview/model/m1", act: [["click", ".more-button"], ["click", ".row-menu button:has(.fa-clock-rotate-left)"]] },
  { name: "record-form", route: "/preview/model/m1", act: [["click", ".edit-button"]], clip: "dialog", tall: true,
    routes: (d) => ({ "GET /api/preview/form/m1/inv0": invoiceForm(d) }) },
  // a task given to the user: the amount, the paid mark and the note can be filled in, the rest only reads
  { name: "task", route: "/task/t1", height: 1240,
    routes: (d) => ({ "GET /api/bpm-process-execute/show-task/t1": { taskName: d.tr("Check the invoice", "Provera fakture"), isAssigned: true,
      taskGroup: d.tr("Accounting", "Knjigovodstvo"), form: { ...invoiceForm(d), fields: invoiceForm(d).fields.map((field) => ({ ...field, editable: ["amount", "paid", "note"].includes(field.code) })) } },
      "GET /api/bpm-process-execute/all-users": d.users.list }) },
  { name: "process-run", route: "/preview/model/m1", clip: "dialog", tall: true,
    routes: (d) => ({ "GET /api/model/process/list/m1/inv0": [invoiceRun(d)], "GET /api/model/process/list/e1": invoiceRunSteps(d) }),
    act: [["click", ".more-button"], ["click", ".row-menu button:has(.fa-code-branch)"], ["click", "app-process-panel .run"]] },
  { name: "phone-table", route: "/users", phone: true },
  { name: "user-dialog", route: "/users", act: [["click", ".edit-button"]], clip: "dialog", tall: true },
  { name: "process-group-dialog", route: "/bpm-group", act: [["click", ".add-button"]], clip: "dialog", tall: true },
  { name: "mail-server-dialog", route: "/smtp", act: [["click", ".add-button"]], clip: "dialog", tall: true },
  { name: "rabbit-server-dialog", route: "/rabbitmq-server", act: [["click", ".add-button"]], clip: "dialog", tall: true },
  { name: "translation-dialog", route: "/translation", act: [["click", ".edit-button"]], clip: "dialog", tall: true },
  // the sign-in code switched on, with the mail the application offers
  { name: "system-settings", route: "/system-configuration", height: 1440,
    routes: { "GET /api/system-configuration": { id: null, useMfa: false } },
    act: [["click", "app-system-configuration-page .switch input"],
      ["js", `const c = ng.getComponent(document.querySelector('app-system-configuration-page'));
        c.configuration.smtpId = 's1'; ng.applyChanges(c)`]] },
  // the second step of signing in, over an empty session
  { name: "login-code", route: "/login", clip: ".login-card", pad: 0,
    act: [["js", `const c = ng.getComponent(document.querySelector('app-login-page'));
        c.username = 'ana.petrovic'; c.codeStep.set(true); ng.applyChanges(c)`], ["wait", 800]] },
  { name: "schema-transfer", route: "/schema-transfer", height: 1290 },
  { name: "schema-transfer-routines", route: "/schema-transfer", clip: "dialog", tall: true,
    act: [["click", ".export-button"], ["click", ".routines input:not(:disabled)"]] },
  { name: "model-tree", route: "/model", act: [EXPAND_TREE, ["click", ".node:has(.node-icon.table) .more-button"]] },
  { name: "model-add-menu", route: "/model", act: [["click", ".node:has(.node-icon.root) .add-child"]], clip: "dialog" },
  { name: "model-add-table", route: "/model", act: [EXPAND_TREE, ["click", ".node:has(.node-icon.menu) .add-child"]], clip: "dialog", height: 1300 },
  { name: "form-design-canvas", route: "/model/columns/m1" },
  { name: "form-design-field", route: "/model/columns/m1", act: [["click", "button.empty"]], clip: "dialog", tall: true },
  { name: "process-designer", route: "/model/bpm/m1/design/p1", act: [["click", ".node.step"]] },
  { name: "report-group-dialog", route: "/report-group", act: [["click", ".add-button"]], clip: "dialog", tall: true },
  { name: "report-dialog", route: "/report-group/g1", act: [["click", ".add-button"]], clip: "dialog", tall: true },
  // only the schedule of the job, down to the expression it makes
  // the jobs of a report open over the reports of the group, from the row menu
  { name: "report-jobs", route: "/report-group/g1", clip: "dialog",
    act: [["click", ".more-button"], ["click", ".row-menu button:has(.fa-clock-rotate-left)"]] },
  { name: "job-schedule", route: "/report-group/g1", height: 1400, clip: "app-cron-picker", pad: 24,
    act: [["click", ".more-button"], ["click", ".row-menu button:has(.fa-clock-rotate-left)"],
      ["click", "app-list-dialog .add-button"], ["js", "document.querySelector('app-cron-picker')?.scrollIntoView({ block: 'center' })"]] },
  // a job that sends a JSON report to RabbitMQ, filled in the way the receiver gave it
  { name: "job-rabbit", route: "/report-group/g1", clip: "dialog", tall: true,
    routes: (d) => ({ "POST /api/report/table/g1": d.jsonReportTable, "GET /api/report/r1": d.jsonReportTable.list[0] }),
    act: [["click", ".more-button"], ["click", ".row-menu button:has(.fa-clock-rotate-left)"], ["click", "app-list-dialog .add-button"],
      ["js", `const c = ng.getComponent(document.querySelector('app-job-dialog'));
        const en = localStorage.getItem('formuvia.language') === 'en-US';
        c.job.name = en ? 'Unsent invoices to accounting' : 'Neposlate fakture knjigovodstvu';
        c.jobTypeChanged('RABBITMQ_SEND');
        Object.assign(c.job, { jobType: 'RABBITMQ_SEND', rabbitServerId: 'q1',
          rabbitExchange: en ? 'accounting' : 'knjigovodstvo', rabbitRoute: en ? 'invoice.created' : 'faktura.nova',
          rabbitType: en ? 'invoice.daily' : 'faktura.dnevna' });
        ng.applyChanges(c)`]] },
  { name: "report-run", route: "/report/preview/r1", act: [["click", ".run-button, button.primary, .params button[type=submit]"]] },
  // the first invoice opened down to its partner and items, the other two as they open at first
  { name: "report-json", route: "/report/preview/r4", height: 900,
    routes: (d) => ({ "GET /api/session": d.jsonSession, "GET /api/report/preview/r4": d.jsonInfo, "POST /api/report/preview/r4/json": { raw: d.jsonResult } }),
    act: [["click", ".run-button"], ["click", "app-json-viewer .jv-count"], ["click", "app-json-viewer .jv-count"]] },
  { name: "jobs", route: "/job/list" },
  // the keys of a job, with the frame of a new key and its own certificate switched on
  { name: "webhook-keys", route: "/job/list", clip: "dialog", tall: true,
    routes: (d) => ({ "GET /api/webhook/list/jobs/jb1": d.webhooks.list }),
    act: [["click", "button:has(.fa-link)"], ["click", ".new-key .switch"]] },
  // a key that carries its own certificate: the mark, the fingerprint and what is done with it
  { name: "webhook-key-certificate", route: "/job/list", clip: "dialog", tall: true,
    routes: (d) => ({ "GET /api/webhook/list/jobs/jb1": d.webhooks.list }),
    act: [["click", "button:has(.fa-link)"], ["js", "document.querySelector('.key')?.scrollIntoView({ block: 'start' })"]] },
  // the REST API keys of a table: how each call is made, and what each key may do
  { name: "model-rest-api", route: "/model", clip: "dialog", tall: true,
    routes: (d) => ({ "GET /api/rest-api/list/models/m1": d.restApiKeys }),
    act: [EXPAND_TREE, ["click", ".node:has(.node-icon.table) .more-button"], ["click", ".row-menu button:has(.fa-plug)"],
      ["js", "document.querySelector('.keys')?.scrollIntoView({ block: 'start' })"]] },
  // the RabbitMQ queues of a table, and the form of a new link filled in
  { name: "model-rabbit", route: "/model", clip: "dialog", tall: true,
    routes: (d) => ({ "POST /api/model/rabbitmq/list/m1": d.modelRabbitTable }),
    act: [EXPAND_TREE, ["click", ".node:has(.node-icon.table) .more-button"], ["click", ".row-menu button:has(.fa-right-left)"]] },
  { name: "model-rabbit-link", route: "/model", clip: "dialog", tall: true,
    routes: (d) => ({ "POST /api/model/rabbitmq/list/m1": d.modelRabbitTable }),
    act: [EXPAND_TREE, ["click", ".node:has(.node-icon.table) .more-button"], ["click", ".row-menu button:has(.fa-right-left)"],
      ["click", "app-list-dialog .add-button"],
      ["js", `const c = ng.getComponent(document.querySelector('app-model-rabbit-link-dialog'));
        const en = localStorage.getItem('formuvia.language') === 'en-US';
        Object.assign(c.link, { rabbitServerId: 'q1', queue: en ? 'formuvia.payment' : 'formuvia.uplata',
          exchange: en ? 'bank.payment' : 'banka.uplata', route: en ? 'payment' : 'uplata',
          description: en ? 'Payments from the bank' : 'Uplate iz banke', canUpdate: true });
        ng.applyChanges(c)`]] },
];

/* ------------------------------------------------------------------ chrome */

const PROFILE = mkdtempSync(join(tmpdir(), "formuvia-shots-"));
const chrome = spawn("google-chrome", ["--headless=new", `--remote-debugging-port=${PORT}`, "--no-first-run",
  "--hide-scrollbars", `--user-data-dir=${PROFILE}`, "about:blank"], { stdio: "ignore" });
let ws;
for (let i = 0; i < 60 && !ws; i++) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((target) => target.type === "page");
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  await sleep(250);
}
if (ws.readyState !== 1) await new Promise((resolve) => ws.addEventListener("open", resolve));
let sequence = 0;
const waiting = new Map();
const send = (method, params = {}) => new Promise((resolve) => {
  const n = ++sequence;
  waiting.set(n, resolve);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;

let mock = data("en");
/** Answers of the shot being taken, in place of the usual ones (shot.routes). */
let shotRoutes = {};
const unknown = new Set();

function answer(method, path, body) {
  const d = mock;
  const routes = {
    "GET /api/session": d.session,
    "GET /api/notification/count": 2,
    "POST /api/role/table": d.roles,
    "POST /api/appuser/table": d.users,
    "GET /api/appuser/all-roles": d.allRoles,
    "POST /api/preview/model/m1": d.invoices,
    "GET /api/preview/history/m1/inv0": d.history,
    "GET /api/appuser/user0": { ...d.users.list[0], userRoles: d.allRoles.filter((role) => ["invoice_view", "invoice_edit", "partner_view", "sales_reports"].includes(role.code)), allRoles: d.allRoles },
    "POST /api/bpm-group/table": d.groupTable,
    "GET /api/bpm-group/all-users": d.users.list,
    "POST /api/smtp/table": d.smtpTable,
    "POST /api/rabbitmq-server/table": d.rabbitServerTable,
    "POST /api/translation/table": d.translationTable,
    "GET /api/translation/t1": d.translationTable.list[0],
    "GET /api/export-schema/routines": [
      { name: "invoice_approved", type: "PROCEDURE", used: true },
      { name: "invoice_number_next", type: "FUNCTION", used: false },
      { name: "invoice_total", type: "FUNCTION", used: true },
      { name: "partner_balance", type: "FUNCTION", used: false },
      { name: "turnover_by_month", type: "FUNCTION", used: false },
      { name: "remove_old_drafts", type: "PROCEDURE", used: false },
    ],
    "GET /api/model/tree": d.tree,
    "GET /api/model/m1": d.tree.children[0].children[0],
    "GET /api/model-column/list/m1": d.columns,
    "GET /api/model/list-of-values/m1": [{ value: "m2", option: d.tr("Partners", "Partneri") }],
    "POST /api/bpm-model/m1/table": d.processTable,
    "GET /api/bpm-model/all-groups": d.groups,
    "GET /api/function/PROCEDURE": ["invoice_approved", "invoice_recalculate"],
    "GET /api/bpm-model/p1": d.process,
    "POST /api/report-group/table": d.reportGroupTable,
    "GET /api/report-group/g1": d.reportGroups[0],
    "POST /api/report/table/g1": d.reportTable,
    "GET /api/report/r1": d.reports[0],
    "POST /api/report/job/table/r1": d.jobTable,
    "GET /api/report/preview/r1": d.reportInfo,
    "POST /api/report/preview/r1/table": d.reportResult,
    "GET /api/job/list": d.jobs,
    "GET /api/home": d.home,
    "POST /api/notification/list/all": d.notifications,
    // what a single shot answers differently
    ...shotRoutes,
  };
  const key = `${method} ${path}`;
  if (key in routes) return routes[key];
  unknown.add(key + (body ? " " + body.slice(0, 120) : ""));
  return [];
}

ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    waiting.get(message.id)(message.result ?? message);
    waiting.delete(message.id);
    return;
  }
  if (message.method === "Fetch.requestPaused") {
    const { requestId, request } = message.params;
    const origin = new URL(FRONT).origin;
    const headers = [["Access-Control-Allow-Origin", origin], ["Access-Control-Allow-Credentials", "true"],
      ["Access-Control-Allow-Headers", "Content-Type, X-Language"], ["Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"],
      ["Content-Type", "application/json"]].map(([name, value]) => ({ name, value }));
    const path = new URL(request.url).pathname.replace(/^\/Formuvia/, "");
    const answered = request.method === "OPTIONS" ? "" : answer(request.method, path, request.postData);
    // { raw } is sent as it is written: JSON.stringify would drop the decimals of 184500.00
    const body = request.method === "OPTIONS" ? "" : typeof answered?.raw === "string" ? answered.raw : JSON.stringify(answered);
    send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(body).toString("base64") });
  }
  if (message.method === "Runtime.exceptionThrown") {
    console.warn("page error:", message.params.exceptionDetails?.exception?.description?.split("\n")[0]);
  }
});

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setBlockedURLs", { urls: ["*websocket*", "ws://*"] });
await send("Fetch.enable", { patterns: [{ urlPattern: API + "/*" }] });

async function act([kind, ...args]) {
  if (kind === "click") {
    await js(`document.querySelector(${JSON.stringify(args[0])})?.click()`);
  } else if (kind === "pick") {
    // a search-select: open the n-th one, then choose the option that says the text
    const [selector, index, label] = args;
    await js(`[...document.querySelectorAll(${JSON.stringify(selector)})][${index}]?.querySelector(".trigger")?.click()`);
    await sleep(400);
    await js(`[...document.querySelectorAll(".option")].find((el) => el.textContent.trim() === ${JSON.stringify(label)})?.click()`);
  } else if (kind === "type") {
    await js(`(() => { const el = document.querySelector(${JSON.stringify(args[0])}); el.value = ${JSON.stringify(args[1])}; el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  } else if (kind === "js") {
    await js(args[0]);
  } else if (kind === "wait") {
    await sleep(args[0]);
    return;
  }
  await sleep(700);
}

async function shoot(shot, file) {
  let clip;
  const target = shot.clip === "dialog" ? ".mat-mdc-dialog-surface" : shot.clip;
  if (target && typeof target === "object") {
    clip = { ...target, scale: 1 };
  } else if (target) {
    const box = await js(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(target)})].pop()?.getBoundingClientRect() ?? null)`);
    const r = JSON.parse(box ?? "null");
    if (r) {
      const pad = shot.pad ?? 16;
      clip = { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2, scale: 1 };
    }
  }
  const shot2 = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip } : {}), captureBeyondViewport: false });
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(shot2.data, "base64"));
}

let setup = null;
for (const lang of Object.keys(LANGS).filter((one) => !arg("lang") || one === arg("lang"))) {
  mock = data(lang);
  if (setup) {
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: setup });
  }
  ({ identifier: setup } = await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `try { localStorage.setItem("formuvia.language", "${LANGS[lang].tag}"); localStorage.setItem("formuvia-theme", "light"); } catch (e) {}`,
  }));
  for (const shot of SHOTS.filter((one) => !ONLY.length || ONLY.includes(one.name))) {
    const [width, height, scale] = shot.phone ? [390, 760, 2] : [1280, shot.height ?? (shot.tall ? 1000 : 800), 1.5];
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: !!shot.phone });
    shotRoutes = (typeof shot.routes === "function" ? shot.routes(mock) : shot.routes) ?? {};
    await send("Page.navigate", { url: "about:blank" });
    await send("Page.navigate", { url: `${FRONT}/#${shot.route}` });
    await sleep(3500);
    for (const step of (typeof shot.act === "function" ? shot.act(mock) : shot.act) ?? []) {
      await act(step);
    }
    await sleep(shot.settle ?? 800);
    await shoot(shot, join(OUT, lang, shot.name + ".png"));
    console.log(lang, shot.name);
  }
}

if (unknown.size) {
  console.log("\nCalls answered with an empty list:\n  " + [...unknown].join("\n  "));
}
// Browser.close shuts down every process of Chrome, which killing the launcher script would not
const closed = new Promise((resolve) => chrome.once("exit", resolve));
send("Browser.close");
await Promise.race([closed, sleep(5000)]);
await sleep(500);
try {
  rmSync(PROFILE, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
} catch {
  console.warn("could not remove " + PROFILE);
}
process.exit(0);
