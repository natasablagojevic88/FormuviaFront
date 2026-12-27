# Administration

The screens under *Administration* decide who gets into Formuvia and what they may do once inside — **Users** and **Roles** — and hold the settings of the application itself, such as the **mail servers** it sends through, the **RabbitMQ servers** it connects to the **translations** of its names and the **system settings**. [Schema transfer](/schema-transfer), also here, has a page of its own.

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

## System settings

*Administration / System settings* holds what applies to the whole application and every user. For now that is one thing: the **sign-in code by mail**.

With *Ask for a code at every sign-in* on, the right password is no longer enough: a mail with a code goes to the address of the user, and the user is let in only after entering it. Four things are asked for:

- **Mail server** — the server the code is sent through, one of those under [Mail servers](#mail-servers).
- **Attempts allowed** — how many times one code may be entered. After that it is no longer taken, and the user signs in again and gets a new one.
- **Subject of the mail**.
- **Text of the mail** — written as in any mail, with formatting. `#CODE#` marks the place where the code will stand; *Insert the code* puts it where the cursor is. The text cannot be saved without it. It is the same for all users, whatever language they work in.

A ready text is offered the first time the switch is turned on, so usually only the server has to be chosen.

![The sign-in code in the system settings](/screenshots/en/system-settings.png)

::: warning Before you switch it on
- **Every user needs a mail address**, under [Users](#users). Whoever has none cannot sign in. The first account, `admin`, is created without one.
- **Try the mail server** with *Test mail* first. If the mail does not arrive, nobody can sign in, administrators included.
- **Stay signed in** and try signing in from another browser. If something is wrong, you can still switch it off.
:::

Switching the code off also clears everything entered with it.

## Schema transfer

*Administration / Schema transfer* moves what you built — menus, tables, reports, jobs — from one installation of Formuvia into another, through one file. The export and the import are described on their own page: [Schema transfer](/schema-transfer).

## Changing your own password

Anyone can change their own password without an administrator: click your name at the bottom of the menu and choose **Change password**. The new password is entered twice and the two must match.

## Sessions

Signing in sets a session that is refreshed while you work. When it does expire, Formuvia takes you back to the sign-in page; anything already saved is safe.

How long a session lasts is a server setting, chosen during installation.
