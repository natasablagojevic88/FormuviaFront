# Administration

The screens under *Administration* decide who gets into Formuvia and what they may do once inside — **Users** and **Roles** — and hold the settings of the application itself, such as the **mail servers** it sends through, the **RabbitMQ servers** it connects to and the **translations** of its names.

Users, roles and process user groups are ordinary table screens, so everything in [Working with tables](/tables) — filtering, sorting, history, Excel export — applies to them as well.

## Roles

A role is a name for a permission. It has a **code**, which is what the application checks against, and a **description**, which is what people read when assigning it.

Two roles exist from the start:

| | |
|---|---|
| `admin` | administration — implicitly holds every other role |
| `user` | an ordinary user |

You add your own as the application grows. In [Model](/model) each table gets four separate roles — view, add, edit, delete — and those are chosen from this list, so it pays to name them after what they allow: `invoice_view`, `invoice_edit`.

::: warning Deleting a role
Deleting a role also removes it from every user who has it. Formuvia says so before doing it.
:::

## Users

A user has sign-in and contact details and a set of roles.

**Add** opens the form for a new account. When you **edit** an existing one, the password field behaves differently from the rest: **leave it empty and the current password is kept**. Fill it in only when you really mean to set a new one.

Passwords are never sent back to the browser, not even to an administrator — the field is always empty when the form opens.

### Assigning roles

At the bottom of the user form the roles appear as chips. Add one from the list, remove one with the × on its chip. A user can have as many as they need.

What a user sees follows directly from this: the menu is built from their roles, and so is what they may do inside each table. Someone with `invoice_view` but not `invoice_delete` opens invoices and finds no *Delete* in the ⋯ menu.

Since `admin` implicitly holds every role, an administrator sees everything, and you do not need to assign them anything else.

![The Edit user dialog with the role chips](/screenshots/en/user-dialog.png)

## Process user groups

*Administration / Process user groups* keeps groups of users for the steps of [processes](/processes). It is an ordinary table screen, so searching, sorting, pages, history and Excel export work on it as everywhere else.

**Add** asks for the **name** of the group, which two groups cannot share, and its **users**: they appear as chips, added from the list under them and taken out with the × on the chip. The list offers only users who are switched on and not in the group yet; one user can be in as many groups as needed. A user who is switched off later stays in the group, crossed out, until you take them out.

Deleting a group only takes its users out of it; the users themselves stay.

In the [process designer](/processes) a task can be given to a group instead of one user, and a notification can go to a group instead of chosen users.

![The New group dialog for process user groups](/screenshots/en/process-group-dialog.png)

## Mail servers

*Administration / Mail servers* keeps the servers the application sends mail through: the test mail from the row menu, and everything a [job of a report](/reports#jobs-a-report-that-runs-by-itself) sends by itself — the report, and the word about a job that did not go through. It is an ordinary table screen, so searching, sorting, pages, history and Excel export work on it as everywhere else.

*Add* asks for:

- **Name** — what the server is called inside Formuvia. Two servers cannot carry the same name.
- **Sender** — the address the mail goes out from, for example `info@firma.rs`.
- **Server** — the address of the mail server, for example `smtp.gmail.com`.
- **Port** — the number the server listens on: usually 25 without protection, 587 for STARTTLS and 465 for SSL/TLS.
- **Security** — how the connection is protected: *No protection*, *STARTTLS* or *SSL/TLS*.
- **Sign in** — switch it on when the server asks for a user. The **username** and the **password** are then asked for as well.

The password is written only: it never comes back out of the server, so the field is empty every time the form is opened. Left empty while editing, the stored password stays as it is; it has to be entered when a server starts signing in. Switching *Sign in* off clears both the username and the password.

![The New mail server dialog](/screenshots/en/mail-server-dialog.png)

### Trying a server out

The ⋯ menu of a row holds **Test mail**. It asks for one address and the application sends a single mail through that server. If the mail arrives, the settings are right.

If the server does not take it, the red message carries what the server itself said — most often it comes down to a wrong port, the wrong kind of protection, or a username and a password the server did not accept. Every try is written down on the server, the ones that worked as well as the ones that did not, together with the reason.

## RabbitMQ servers

*Administration / RabbitMQ servers* keeps the RabbitMQ servers Formuvia connects to. RabbitMQ is a message broker: one system leaves a message in it, and another one picks it up when it is ready. It is an ordinary table screen, so searching, sorting, pages, history and Excel export work on it as everywhere else.

*Add* asks for what the administrator of RabbitMQ gives:

- **Name** — what the server is called inside Formuvia. Two servers cannot carry the same name.
- **Server** — the address of the server, for example `rabbitmq.example.com`, or `localhost` when it runs on the same machine.
- **Encrypted connection (TLS)** — switch it on when the server is reached over the network and accepts encrypted connections. Without it, the user, the password and every message travel as plain text.
- **Port** — usually 5672, and 5671 with an encrypted connection. The switch above changes the usual port by itself; a port written in by hand stays as it is.
- **Virtual host** — the part of the server the user works in; `/` when the server has only the default one.
- **Username** and **Password** — the user made for Formuvia on the RabbitMQ server.

The password is written only: it never comes back out of the server, so the field is empty every time the form is opened. Left empty while editing, the stored password stays as it is; a new server needs one.

![The New RabbitMQ server dialog](/screenshots/en/rabbit-server-dialog.png)

**Check the connection** in the ⋯ menu of a server's row asks whether the connection Formuvia holds to that server works: a green message says it does, a red one that it does not. It is the quickest way to know, before a job that sends there fails, that the server is down or that its address or user is wrong. Jobs that send to the server are described under [Sending to RabbitMQ](/reports#sending-to-rabbitmq), and the queues tables have on it under [RabbitMQ queues](/model#rabbitmq-queues).

## Translations

*Administration / Translations* keeps your own texts for the names in Formuvia, in every language of the application. A table, a column or a report has one name; here that name gets its text in English, Serbian Latin and Serbian Cyrillic, and every user sees it in the language they chose. It is an ordinary table screen, so searching, sorting, pages, history and Excel export work on it as everywhere else.

*Add* asks for:

- **Key** — the text exactly as it stands where it is used, for example the name of a column, `Invoice date`. Capital letters and spaces count: `Invoice date` and `invoice date` are two keys. Two translations cannot have the same key.
- **English**, **Serbian (Latin)** and **Serbian (Cyrillic)** — the text in each language. A language left empty shows what the application already has for that key; for a name of your own that is the name itself.

**Write from Latin**, above the Cyrillic field, writes the Serbian Latin text in Cyrillic, letter by letter. Read it before saving: a foreign word or a name such as Excel is written in Cyrillic too.

![The Edit translation dialog](/screenshots/en/translation-dialog.png)

What is translated this way: the names of tables and menus from the [Model](/model), the columns in tables and forms, the values of code lists, reports with their descriptions and parameters, the steps of processes, the menu of the application and its messages.

A text is looked for in this order, and the first one found is shown:

1. a translation on this screen;
2. the folder of translation files of the installation, if it has one (set during installation);
3. the texts the application comes with;
4. the key itself.

A key of the application itself, such as `menu.smtp` for *Mail servers* in the menu, can be written here too, and its text then replaces the one the application comes with. The keys are in the translation files of the server; a developer can tell you which one a text has.

A saved translation reaches every server of the installation within a few seconds. A screen that is already open shows it once it is loaded again, and the menu after the page is reloaded. Deleting a translation brings back the text of the application.

## Schema transfer

*Administration / Schema transfer* takes what you built in Formuvia out into one JSON file. **Export the schema** downloads it; nothing in the application is changed.

![The Schema transfer screen](/screenshots/en/schema-transfer.png)

In the file are:

- the menus and tables of the [Model](/model), with their forms, conditions, documents, procedures and triggers;
- the report groups and the [reports](/reports), with their parameters and Jasper files;
- the jobs with their schedule;
- the roles, the mail servers and the RabbitMQ servers with their passwords, and the translations.

Not in the file are the records entered in the tables, the users, the [processes](/processes) and the groups of users for them, the REST API and webhook keys, and the [RabbitMQ queues](/model#rabbitmq-queues) of the tables. The keys and the queues tie one installation to other systems, so they are made anew on the other one.

### Functions and procedures

The functions and procedures the model uses are always in the file: the function a column calls when its value changes, the procedures of a table and the functions of its triggers. If the database has others, **Export the schema** first shows them all. The ones the model uses are ticked and locked; tick the others you want to take along. Formuvia does not know which functions are called inside SQL — in the query of a report, a default value, a list of values or another function — so choose those yourself. **Export** then downloads the file.

![Choosing the functions and procedures](/screenshots/en/schema-transfer-routines.png)

The other database must use **a schema of the same name** as this one. The definitions of the functions are written out with the name of the schema they come from (`formuvia.partner_balance`), and a function can also mention it in its own SQL. The name of the database itself may differ. To see the name of the schema, run `SELECT current_schema();` over the connection Formuvia uses.

::: warning Keep the file as you would a backup of the database
It holds the passwords of your mail and RabbitMQ servers, readable by anyone who opens it. Do not send it around, do not put it in a public place, and delete it when you no longer need it.
:::

### Importing into another installation

The import builds everything from the file in another installation of Formuvia. It is meant for a new one, where no menu, table, report or job was made yet.

Before the import, check that:

- the database uses a schema of the same name, as described above;
- the PostgreSQL extensions your functions use are installed, for example [`http`](/developers/http-from-sql). They are not in the file.

Then, on *Administration / Schema transfer* of the new installation, press **Choose the file**, pick the exported file and press **Import the schema**. When it is done, press **Reload the page** to see the new menus. If the import stops, the message says at which part of the file, at which record and why.

After the import:

- **Jobs that were active in the other installation start running at once.** If they should not, switch them off there before the export.
- Roles that already exist here, such as `admin`, are kept; the others are added. Make the users and give them their roles.
- Make the REST API and webhook keys, the RabbitMQ queues of the tables and the processes anew. If a function has a REST API key written in it, put the new one in.
- A [condition](/form-design) that compares a field with one record of a codebook has to be set again, because the records are not in the file.

## Changing your own password

Anyone can change their own password without an administrator: click your name at the bottom of the menu and choose **Change password**. The new password is entered twice and the two must match.

## Sessions

Signing in sets a session that is refreshed while you work. When it does expire, Formuvia takes you back to the sign-in page; anything already saved is safe.

How long a session lasts is a server setting, chosen during installation.
