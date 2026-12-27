# Reports

**Reports** are what Formuvia makes out of what is in the database: a list of data, a job over that data, or a document handed over as a PDF. They are reached through *Administration / Reports*.

A report always belongs to a **group**. The group is there for two reasons: it keeps the reports tidy, and it says who may read what is in it — a group carries one role, and only a user with that role gets the reports of that group.

## Groups

The list shows the name of the group, the role that goes with it and its icon. It is the same list as everywhere in Formuvia: search, sorting, pages, Excel export, and ⋯ on the row with *Reports*, *History* and *Delete*. The name of a group can also be changed straight in the list — *Quick edit* in the toolbar, or a double click on the cell; the icon cell opens the same picker as the form.

### Adding a group

*Add* asks for:

- **Name** — what people read above the reports of the group. Two groups cannot carry the same name; Formuvia says so when a name is taken.
- **Role** — the role that may read the reports of the group. Roles are kept in [Users and roles](/administration#roles).
- **Icon** — optional, chosen from a searchable list: the picture that stands beside the group in the menu, where its reports are offered.

The name and the role are required. Picking the role is the whole of the access rule: whoever has that role gets the reports of the group, whoever does not never sees them.

![The New group dialog for reports](/screenshots/en/report-group-dialog.png)

### Editing and deleting a group

⋯ → *Edit* opens the same form; the name, the role and the icon can be changed whenever, and changing the role changes who gets the reports from that moment on. ⋯ → *Delete* removes the group together with the reports in it.

## Reports of a group

⋯ → **Reports** on a group opens the reports of that group. *Back* in the header leads to the list of groups again, exactly as it was left — the same page, the same filters and sorting, with the group gone into still marked.

The list shows the type, the name and the description of every report of the group. *Add* and *Edit* open its form, and ⋯ on the row holds *Parameters*, *Jobs*, *History* and *Delete*, and for a report that returns JSON also *REST API* ([below](#reading-a-json-report-from-the-outside-rest-api)). The name, the description and the query itself can also be changed straight in the list, the same way as in the groups; for a longer query the form is the more comfortable place.

### What a report can be

The **type** decides what the report does, and the form follows it:

| | |
|---|---|
| **SELECT query** | one `SELECT`; the report shows the rows it returns |
| **SELECT query that returns JSON** | one `SELECT` that returns one JSON value; the report shows it as a tree |
| **UPDATE query or procedure** | one `CALL`, `UPDATE`, `INSERT` or `DELETE`; the report does the job and reports how it went |
| **Jasper report** | a report compiled in Jaspersoft Studio (`.jasper`), handed over as a PDF |

### Adding a report

- **Name** — what people read in the list of the group. Two reports of the same group cannot carry the same name.
- **Type** — one of the four above, and it is chosen here, as the report is added. A saved report only shows its type: it keeps either a query or a file, and the one is not swapped for the other afterwards.
- **Icon** — the picture that stands beside the report in the menu, picked from the same searchable list as the icon of a group. It can be left empty.
- **Description** — optional, a line about what the report is for.
- **Query** — asked for by every type but the Jasper report. It is read as it is saved: it has to be a single statement, of the kind the type allows, and nothing may stand after the semicolon. A query that cannot be read at all, one of the wrong kind, or a second statement smuggled in after the first — each is refused with an explanation.
- **File of the report** — asked for only by a Jasper report, and required for a new one: the report compiled in Jaspersoft Studio, with the `.jasper` extension. A file of another extension is said to be wrong on the spot; the one that is taken goes to the server the moment it is chosen and is read as the report is saved, so a file that is not a compiled report is refused then.

A Jasper report has no query, and the other types keep no file. Editing a Jasper report without choosing a file keeps the one it holds — the form says so — and a new file takes the place of the old one.

![The New report dialog](/screenshots/en/report-dialog.png)

How to write the query of a JSON report — gathering the rows with `json_agg`, nested objects, and what to do when there is no data — is in [Report queries](/developers/report-sql#a-json-report).

## Parameters of a report

⋯ → **Parameters** on a report opens the parameters of that report in a window over the list of reports. *Add* is in the head of the window; *Close* leaves you on the reports of the group, with that report still marked.

A parameter is what the report asks for before it runs: the date to look from, a customer, a branch. In the query it stands as `:code`, where the value itself would otherwise stand:

```sql
select * from invoice where date >= :date_from and customer = :customer
```

The list shows the order, the data type, the code, the name and whether the value is required. *Add* and *Edit* open the form, ⋯ on the row holds *History* and *Delete*, and everything can be changed straight in the list as well.

- **Code** — what the parameter stands under in the query, without the colon. For a query report only small letters, digits and underscore are allowed, and it must begin with a letter — the same rule as for the code of a column in the Model; and the code has to really stand in the query, because a parameter that does not appear in it could never be filled in. For a Jasper report the code is the name of a parameter of the `.jasper` file instead, written exactly as it stands there, capital letters included; a parameter the compiled report does not declare is refused. Two parameters of one report cannot carry the same code.
- **Name** — what the person running the report reads above the field.
- **Data type** — what kind of value is asked for: text, number, date, yes/no. A file cannot be asked for, and neither can a link to a record: such a value is not handed over as an identifier. A parameter that picks a record out of a codebook is therefore asked for as text, and the query says what it is (see [Report queries](/developers/report-sql#a-record-of-a-codebook-as-a-parameter)).
- **Order** — the order in which the parameters are asked for. The first free number is offered, and two parameters of one report cannot share it.
- **Optional** — the report can be run without that value.
- **Default value (SQL)** — a `SELECT` query with exactly one column; its value is offered in the field when the report is asked for, for example `select now()`. It can be left empty.
- **List of values (SQL)** — a `SELECT` query with exactly two columns: the first is the value that gets used, the second is the text seen in the list, for example `select id, name from partner order by name`. Empty means a free entry.

Both queries are read as they are saved, by the same rule as for a column in the Model: they have to be a `SELECT`, without `*`, with exactly one and exactly two columns.

A parameter the user may leave empty, a parameter that picks a record of a codebook, an order of the rows the user chooses, and the parameters of a Jasper report each need a little care in the query. All of it, with examples, is in [Report queries](/developers/report-sql#parameters).

## Jobs: a report that runs by itself

A report does not have to wait for somebody to ask for it. In the row menu of a report stands *Jobs*, and it opens the jobs of that report in a window over the list of reports: every job says when the report runs and what happens to it when it does. *Close* leaves you on the reports of the group. How those jobs have been faring — every one of them, over every report — is read on the [Jobs](/jobs) page, and a job can be run by hand from there.

![The jobs of a report, in a window over the reports of the group](/screenshots/en/report-jobs.png)

*Add* in the head of the window opens the form of a job. The first thing chosen is what the job does, and the form then asks only for what that kind of job needs:

- **Send by mail** — the report goes to one or more addresses. It asks for the address it goes to, the subject, the body, and whether the report stands **in the mail itself** or goes along with it **as a file**. A Jasper report cannot stand in the mail itself, so for it only the file is offered. A JSON report in the mail itself is its JSON, as the query gave it.
- **Write into a file** — the report is written into a file on the server. It asks for the folder and the name of the file; the folder has to be one the server may write into.

The **name of the file** is written with its extension (`invoices.xlsx`, `invoices.json`): the file gets exactly that name, as the file itself and as the attachment of a mail.
- **Only run** — the report does its work over the data and nothing comes back. Only a report of the *UPDATE query or procedure* kind can be run that way, and a report of that kind cannot do anything else.
- **Send to RabbitMQ** — offered only for a JSON report: its JSON goes as one message to a RabbitMQ server, for another system to take it from there. It asks for the server, the exchange and the routing key, and may carry a reply queue and a message type; see [Sending to RabbitMQ](#sending-to-rabbitmq) below.

Whenever a file is made — as the file itself or as the attachment of a mail — the **kind of file** is chosen: *Excel*, or *CSV* where the sign between two columns is given as the **separator**. It is only asked for then, and only for a report of the *SELECT query* kind: a Jasper document is always drawn as a PDF, a JSON report is written as its JSON, a report that stands in the mail itself goes out in the body, and a job that only runs the report makes nothing, so in all of them there is no kind of file to choose. In a CSV file a value that holds the separator, a quote or a line break is written in quotes, the way Excel does it, so it stays in its column.

The rest is the same for every job:

- **Name** — the job stands in the scheduler under it, so two jobs cannot share it. It is given when the job is entered and is not changed afterwards: the scheduler keeps the job under the name it was given, and a renamed job would stay there under the old name and keep running beside the new one. A job that needs another name is switched off and entered anew.
- **Body** — the text that goes with the report, written in the editor: bold, italic, a heading, a list, a link, alignment. It is sent as HTML, and whoever already has HTML of their own switches to the `HTML` view and writes it there.
- **Mail server** — the one entered under [Administration / Mail servers](/administration#mail-servers). A job that sends the report by mail cannot be saved without it, and every other job asks for it too, because the word about an error goes out through it.
- **Address for errors** — where word is sent when the job does not go through. Left empty, the error is only written down; filled in, the mail server has to be chosen as well, or there is nothing for that word to go through.
- **Role** — the role tied to the job.
- **On** — only a job that is on is scheduled; switching it off stops the job without deleting it.
- **Only when there is data** — the job is left out when the query of the report gives no rows. It is offered only for a report of the *SELECT query* kind, because only such a report has rows to count.

A job that is not wanted for a while is switched off by **On** and stays as it is; *Delete* in the row menu removes it for good and takes it out of the scheduler at the same time.

### When it runs

Under the fields of the job stands the schedule, and it is read from top to bottom: minutes, hours, day of the month, month, day of the week, year. Every one of the six is set in one of three ways:

- **Any** — every value of that unit. Minutes at *any* mean every minute while the hours are at *any* too; the moment an hour is chosen they mean the **top of that hour**, because a job set to 8 h is meant to run at 8, not sixty times between 8 and 9.
- **Every n-th** — a step: every 5 minutes, every 6 hours, every 3 months. The step is counted from the beginning of the bigger unit, so a step of 5 over the minutes means 0, 5, 10 and so on to 55, and it starts again at the top of every hour.
- **Pick** — only the values ticked. Minutes and hours are ticked as numbers, the month and the day of the week by name. Beside the ticks stand the usual choices — *All*, *None*, *Every quarter of an hour*, *Working days*, *Weekend* and so on — and they replace what is ticked, they do not add to it.

A unit shows what it is set to beside its name, so the whole schedule is read without opening anything. The day of the week has no step: it is either every day of the week or the days ticked.

**The day of the month and the day of the week cannot be set together.** A job either runs on days of the month (the 1st and the 15th) or on days of the week (every Monday) — the scheduler takes only one of the two. So the moment one of them is set, the other stays at *any* and says why; letting the first one go gives the other one back.

At the bottom stands the expression the schedule comes down to, the way the scheduler reads it:

```
0 */5 8,16 ? * 2,6 *
```

Read from the left: at second 0, every 5 minutes, at 8 and at 16 hours, on no particular day of the month, every month, on Monday and Friday, every year. The `?` stands where a day is left to the other field.

![The schedule in the form of a job, with the expression at the bottom](/screenshots/en/job-schedule.png)

### Running a job from the outside

A job is also run by somebody who is not in the application at all. *Webhook* in the row menu of the job opens its **keys**: with a key, another program — the one that makes the data, a scheduler of its own, a button in a third application — runs this job whenever it needs to, without logging in.

The dialog says how the call is made, and it holds for every key of that job: `POST` to the address of the key, with the key in the header as `Authorization: Bearer <key>`, and no body. Every key has an address of its own, so one key is taken away without touching the others, and beside each stands a note of what it is for. The whole of it, together with what a run from the outside means, is on the [Jobs](/jobs#running-a-job-from-the-outside) page.

## Sending to RabbitMQ

A system that wants the data of a report as messages gives you two names: the **exchange** the message is sent to and the **routing key** by which that exchange passes it on into a queue. That system makes its exchange and its queue and ties them together; Formuvia makes nothing on the RabbitMQ server, it only sends. The server itself is entered once, under [Administration / RabbitMQ servers](/administration#rabbitmq-servers), and every job that sends there picks it from the list.

![A job that sends the JSON of a report to RabbitMQ](/screenshots/en/job-rabbit.png)

Two fields of the job are optional, and you fill them in only when the receiver asks for them:

- **Reply queue** — the queue the receiver sends its answer to. The receiver tells you its name, or you agree on it together.
- **Message type** — a short name of what kind of message this is, e.g. `invoice.daily`. A receiver that gets several kinds of messages in the same queue tells them apart by it, without reading them.

Left empty, the message goes without them. Each can be at most 255 characters long.

Every run sends **one message**: the JSON of the report, exactly as the query gave it. Along with it go:

| What | Value |
|---|---|
| Content type | `application/json`, encoded as UTF-8 |
| Kept | on disk: the message survives a restart of RabbitMQ |
| Message id | the id of the run, so the receiver can tell when the same message has come twice |
| Correlation id | also the id of the run, so an answer can be matched to the message it answers |
| Reply to (reply_to) | the *Reply queue* of the job, if one is written in |
| Type | the *Message type* of the job, if one is written in |
| Time | when it was sent |
| Sender (app id) | `formuvia` |

A run counts as done only when RabbitMQ has confirmed that the message **is in a queue**. It does not go through when:

- the RabbitMQ server cannot be reached;
- the exchange does not exist on the server;
- the exchange exists, but no queue takes messages with that routing key — without this check RabbitMQ would drop the message without a word;
- a *Reply queue* is written in, but there is no such queue on the server — the message is then not sent, because the answer would be lost;
- RabbitMQ does not confirm the message within five seconds;
- the report fails: the JSON is not valid, there is more than one row, or the query breaks.

When the report returns no row, or returns `NULL`, there is **nothing new to send**: no message goes out and the run counts as done. A report that sends only what has not been sent yet is built on that; how is told for developers under [Sending only what is new](/developers/report-sql#sending-only-what-is-new).

Such a run stands among the [runs of the job](/jobs#every-run-of-a-job) with its error, and word of it goes to the *Address for errors*. The mail server of this job is there only for that word.

What the receiver does with the message afterwards is up to it: Formuvia's part is over once the message is in its queue. Formuvia does not wait for an answer either, even when a reply queue is given; where the answer goes and who reads it you agree with the receiver.

## Running a report

Every report is in the menu, under the name and the icon of its group, with its own icon beside it when one was chosen: whoever has the role of the group sees its reports there, and nobody else does. The page of a report has two sides: what the report asks for on the left, what came back on the right.

On the left stand the parameters, in the order they were given. A parameter with a default is already filled in with it, a parameter with a list of values is chosen from that list, a date is picked from the calendar, and yes/no is chosen as yes or no. A parameter that may not be left out carries a red star, and until every one of them is filled in the button stays off; one marked *Optional* can be left empty and is then sent as nothing.

*Show* then runs the report, and what the button says follows the kind of the report:

- **SELECT query** — the rows the query returns appear on the right. They all come at once: there are no pages, and the order is the one the query itself gives. Under a column of decimal numbers stands its sum, over all the rows that came back. *Export to Excel* gives the same rows as an `.xlsx` file; the file is made on the server, out of the same values of the parameters.
- **UPDATE query or procedure** — the button says *Run*, and the report does its work over the data. There is nothing to show, so the right side only says that the report has been run.
- **SELECT query that returns JSON** — the JSON appears on the right as a tree. An object or array opens and closes with a click on the arrow before it; a closed one says how much it holds (*3 items*, *5 fields*), an open array keeps the number of its items beside its bracket, and at first the top and the level under it are open. *Open all* and *Close all* (the two double arrows, when the space is narrow) do it everywhere at once. *Text* shows the same JSON as indented text with numbered lines. The keys stand in the order the query wrote them and every number as the database wrote it, so `184500.00` stays `184500.00`. *Copy* puts the indented JSON on the clipboard and *Download* saves it as a `.json` file named after the report. A very long array shows its first 200 items and *Show more* adds the next ones; a JSON larger than 2 MB is shown only as text.
- **Jasper report** — the server fills the compiled `.jasper` file with the values entered and makes a PDF out of it; the document opens on the right in the same reader as everywhere in Formuvia, with paging, zoom, printing and saving of its own. *Show* again makes the report over the new values, and the document that comes back takes the place of the one on the right.

On a phone the two sides go one under another: first what the report asks for, then what came back, and every row of the answer is a card with the name of the column beside each value. A PDF and a JSON stand under the parameters the same way, as tall as the screen allows, and the buttons above the JSON keep only their icons.

![The page of a report: the parameters on the left, the answer on the right](/screenshots/en/report-run.png)

![A JSON report: the invoices of a period as a tree](/screenshots/en/report-json.png)

## Reading a JSON report from the outside (REST API)

A report of the **SELECT query that returns JSON** type can also be read by another system — a web shop, a portal, a program of a partner — without logging in. ⋯ → *REST API* on the row of such a report opens its **keys**; the other types of report do not have this item.

The dialog says how the call is made, and it holds for every key of that report:

| | |
|---|---|
| **Request** | `POST` to the address of the key |
| **Header** | `Authorization: Bearer <key>` |
| **Body** | a JSON object with the code of each parameter and its value, written as text, e.g. `{"date_from":"2026-01-01"}`; a parameter that is not sent stays empty |
| **Answer** | the JSON the report makes, the same one its page shows |

*Copy the whole call* gives the call ready for the terminal, with every parameter of the report in the body and `VALUE` in place of each value:

```bash
curl -X POST -H "Authorization: Bearer <key>" -H "Content-Type: application/json" -d '{"date_from":"VALUE"}' https://your-server/api/execute/rest-api/<address of the key>
```

The roles of the report are not asked for: no user is logged in, so the key itself is the permission. That is why a key is given only to the system that needs that report, and taken away as soon as it no longer does — from that moment its calls are refused, while the other keys keep working. A key can also carry the certificate of the server that calls with it, the same way as the key of a job (see [A certificate with the key](/jobs#a-certificate-with-the-key)); such a key is let through only when the call comes with that certificate. Every refused call — a wrong address, a wrong key, a missing or another certificate — gets the same answer, so it does not tell which of them was wrong.

How the other system makes the call, with examples, answers and errors, is on its own page: [Connecting another system](/rest-api).

## A report over one record is something else

The reports on this page stand on their own: they are chosen from the menu and made over whatever the report itself reads from the database.

A report made over **one record of one table** — an invoice out of the invoice that is open, a card of the customer being looked at — is not set here. It is put on the table itself, in the Model; see [Reports of a table](/model#reports).
