# Model: menus and tables

**Model** is where Formuvia's own structure lives. What you add here becomes a menu item on the left and, for a table, a real table in the database.

You reach it from *Administration / Model*. It is a tree, and the tree is the application.

::: warning
Everything on this page changes the database. Adding a table creates it; deleting a table drops it with everything in it. Read [Deleting](#deleting) before you use ⋯ → *Delete*.
:::

## How the tree is built

The root is **Model**. Under it the rules are fixed:

- under the root go **menus** — a menu only groups things in the navigation, it has no data of its own
- under a menu go **tables**
- under a table go **subtables** — a table whose records belong to a record of the table above it

A subtable is what makes *Related tables* appear in the ⋯ menu of a row: open a customer and you get to that customer's orders. The chain can be as deep as you need.

Each row of the tree has a **+** button that adds the right kind of child — *Add menu*, *Add table* or *Add subtable*, depending on where you are — and a ⋯ button with *Edit*, *Delete*, *Form design* and *[Processes](/processes)*, *[REST API](#working-with-a-table-from-the-outside-rest-api)* and *[RabbitMQ queues](#rabbitmq-queues)* (tables only), *Import from a folder* (only a table straight under a menu) and *History*.

![The model tree with the ⋯ menu of a table open](/screenshots/en/model-tree.png)

## Adding a menu

A menu needs only a **name** and an **icon**. The name is what people see in the navigation; the icon is picked from a searchable list.

![The Add menu dialog](/screenshots/en/model-add-menu.png)

## Adding a table

A table needs more, because a table is real.

### Name and code

**Name** is what people read. **Code** is the name of the table in the database: lowercase letters, digits and underscore, starting with a letter, up to 56 characters.

Choose the code carefully — once the table exists in the database it cannot be renamed, and the field is locked from then on.

### Who may do what

A table has four roles, and they are separate on purpose:

| | |
|---|---|
| **View role** | may open the table and read it |
| **Add role** | may enter new records |
| **Edit role** | may change existing records |
| **Delete role** | may delete records |

Someone can be allowed to enter orders without being allowed to delete them. The roles themselves are managed in [Users and roles](/administration#roles).

### The entry dialog

The last part describes the form for entering data into this table — how wide it is and how many places it has for fields:

- **Dialog width** in pixels, at least 400
- **Columns in the dialog** — 1 to 12
- **Rows in the dialog** — at least 1

A preview under the fields shows the grid as you change the numbers. You are not placing any fields yet; that is [Form design](/form-design). Here you only decide how big the form is.

::: tip
If the table already has fields, the grid cannot be made smaller than what those fields occupy. Formuvia tells you the smallest number that still fits. Move or delete the fields first, then shrink the grid.
:::

The table is created in the database the moment you save.

![The Add table dialog, with the entry dialog, the preview of its grid and the four roles](/screenshots/en/model-add-table.png)

### Procedures

At the bottom of the dialog stands **Procedures**: procedures of the database that can be run over one record of this table. A procedure is work the database does by itself — recalculating a document, closing a period, numbering an invoice — and Formuvia only sets it off and shows the result.

This part appears once the table is saved. **Add a procedure** asks for three things:

- **Name** — what the user will see in the ⋯ menu of the list. Give it a name that says what it does: *Recalculate*, *Close*.
- **Icon** — the picture that stands beside that name in the menu, chosen the same way as the icon of a table. Left empty, the procedure gets the gears.
- **Procedure of the database** — chosen from the procedures the database holds. Only a procedure that takes **one parameter, the identifier of the record**, can be used here; Formuvia refuses a name the database does not know.

How to write such a procedure, with examples, is in [Procedures and triggers](/developers/procedures-triggers#procedures-of-a-table).

Click a procedure in the list to change it, or the basket to take it off the table. Taking it off removes only the entry in Formuvia — the procedure itself stays in the database.

Who may run it follows the table: the same role that may **change** a record may run a procedure over it, because that is what a procedure does. It is offered in two places: the ⋯ menu of the list, and the tab next to *Save* in the entry dialog. How it is run is in [Working with tables](/tables#what-else-a-row-can-do).

### Triggers

Under the procedures stands **Triggers**: functions of the database that the database itself runs whenever a row of this table is written. Nothing in Formuvia sets them off — there is no button and no menu entry for them. A trigger is for what has to happen every single time, no matter who writes the row or from where: writing a sum into a header, stamping a record, refusing a value the form cannot check on its own.

This part appears once the table is saved. **Add a trigger** asks for a name, the moment, the event and the function, and lets you narrow it with a condition:

- **Name** — the name the trigger gets in the database: lowercase letters, digits and underscore, starting with a letter. It cannot be changed afterwards; to rename it, delete it and add it again. Two names are taken: `create_audit` and `table_listen` stand on every table for the history and for reporting a change, so Formuvia refuses them.
- **When** — *Before the write* or *After the write*. Before, the function still has the row in its hands and can change or refuse it; after, the row is already written and the function works around it. There is nothing in between, and when two triggers stand on the same moment the database decides in which order they run — so do not build on that order.
- **On** — what sets it off: an insert, an update, both, a delete, or any of the three.
- **Function of the database** — chosen from the functions the database holds that **return `trigger`**. Such a function takes no parameters and works over `NEW` and `OLD`. A name the database does not know is refused.
- **Condition** — optional, written over `NEW` and `OLD` without `WHEN`, for example `NEW.amount <> OLD.amount`. Left empty, the trigger runs over every row.

How to write the function of a trigger, with examples (numbering, sums from a subtable, refusing a change), is in [Procedures and triggers](/developers/procedures-triggers#triggers).

Click a trigger in the list to change it, or the basket to take it off the table. Taking a trigger off **drops it from the database as well** — that is the difference from a procedure, where only the entry in Formuvia goes. The function itself stays in the database either way.

What a trigger writes is in the record straight away: the entry dialog is filled in again after saving, so a value the database put there stands in the form and in the list without anyone asking for it.

### Reports

The last part is **Reports**: reports of JasperReports tied to this table, each one made over a single record of it.

This part appears once the table is saved. **Add a report** asks for two things:

- **Name of the report** — what the user reads over the record. It is unique within the table.
- **File of the report** — a report compiled by Jaspersoft Studio, the one with the `.jasper` extension; the source `.jrxml` is not taken. The file is read the moment it is sent, and it is accepted only if it is really a compiled report and if it takes a parameter **`id` of type `String`** — that parameter is the record the report is made over. Anything else is refused, with the reason. The identifier is handed over as text, so the query of the report turns it into a `uuid`: `where id = $P{id}::uuid`.

Click a report in the list to change it. Changing only the name keeps the file as it is; choosing a new file replaces it. The basket takes the report off the table and the file of the report goes with it.

The report is then offered in the ⋯ menu of every row of that table, under its name: choosing it makes the report over that record and opens the finished PDF in the reader inside the application. It is offered to anyone who may read the table, since making a report changes nothing. The tab next to *Save* in the entry dialog offers the same ones as *Save and print*: the record is stored and the report is made over it at once. See [What else a row can do](/tables#what-else-a-row-can-do).

::: tip
Leave the font out of the report and it gets the one the server offers, which has š, đ, č, ć and ž in it. A report that names a font of its own needs that same font on the server; if it is not there, making the report fails and says which font is missing.
:::

## Import from a folder

A table can take its data from files as well as from people. ⋯ → **Import from a folder** on a table opens the jobs that do it, in a window over the tree: each one looks into a folder on the server at the time it is given, takes the filled-in [entry templates](/tables#the-entry-template) of this table it finds there, and writes their rows into the table. Whoever makes the data — another program, a colleague, an export from an old system — only has to leave the file in that folder.

The item stands only on a table straight under a menu. A subtable does not have it: its rows belong to a record of the table above it, and a file left in a folder cannot say which record that is.

### How it goes

The window says it above the list, under *How the import works*, and it is the same four steps every time:

1. **Fill in the template.** It is downloaded from the list of the table with *Template* and filled in the usual way. Download it again after the form design changes, or the import will not recognise its columns.
2. **Put the file into the folder of the job.** Only `.xlsx` files are taken. When the job has a file name, only the files whose name begins with it are taken: with `konta`, both `konta.xlsx` and `konta-march.xlsx` go in, `accounts.xlsx` does not.
3. **The job imports it** — at the time set in its timetable, at once with ▶ on the [Jobs](/jobs) page, or when another program calls its webhook.
4. **Check the outcome.** A file that went in is moved into a folder called `backup` inside the folder of the job; a file that did not go in is moved into `error`. Either way it is no longer in the folder, so the next run does not take it again.

Every file goes in **as a whole**, just like with *Import* in the list: if one row is not accepted, nothing from that file is written. The other files of the same run are not held back by it. A run in which any file did not go in is marked *Failed*, its error lists those files, and it goes to the address for errors of the job.

The error of the job says which file, not which row. To see the row and what is wrong with it, import that same file by hand with *Import* in the list of the table — the message there says it — then fix the file and copy it back into the folder of the job.

::: tip
The page opens with the four steps unfolded while the table has no job yet, and folded once it has one, so the list gets the room. Click the heading to open or fold them; the page remembers the choice.
:::

### The form of an import job

*Add* opens a shorter form than the one of a report: an import job only imports, so its kind is not chosen, and nothing about mail or the kind of file is asked.

- **Name** — the job stands in the scheduler under it, and it cannot be changed afterwards, exactly as with the [jobs of a report](/reports#jobs-a-report-that-runs-by-itself).
- **Folder** — the folder **on the server**, written in full, for example `/var/formuvia/import/konta`. Not a folder on your own computer: the job runs on the server and looks there. The server has to be allowed to read the folder and to write into it, because it makes `backup` and `error` inside it by itself.
- **File name** — not required. Only the files whose name begins with it are imported; left empty, every `.xlsx` in the folder is.
- **Mail server** and **Address for errors** — where word goes when a run does not go through; without them the error is only written down.
- **Role**, **On** and the **timetable** — the same as for any other job; see [When it runs](/reports#when-it-runs).

The job writes the rows without asking for the add role of the table: it is the administrator who makes the job, and from then on anyone who can put a file into the folder brings data into the table. Choose the folder with that in mind.

The webhook keys of an import job are in the row menu, under *Webhook*, the same as for the job of a report ([Running a job from the outside](/jobs#running-a-job-from-the-outside)).

## Working with a table from the outside (REST API)

Another system — a web shop, a portal, a program of a partner — can add, change and delete the records of a table without logging in. ⋯ → **REST API** on a table opens its **keys**, in a window over the tree.

Every key says **what it may do**: add records, change records, delete records, in any mix, but at least one. It is chosen when the key is made and can be changed later with the switches on the key itself; the change holds from the next call on. Give each system a key that may do only what it needs: a shop that only sends orders gets a key that may only add.

![The REST API keys of a table, with what each key may do and its calls](/screenshots/en/model-rest-api.png)

The window says how the calls are made, and they hold for every key of that table:

| | |
|---|---|
| **Header** | `Authorization: Bearer <key>` |
| **Add** | `POST` to the address of the key; the body is a JSON object with the code of each column and its value, written as text, e.g. `{"number":"2026-001","amount":"1250.00"}`. A record of a subtable also names the record above it in `parent`. |
| **Change** | `PUT` to the same address; the body has the `id` of the record and only the columns that change. A column that is not sent keeps its value; one sent as `null` is emptied. |
| **Delete** | `DELETE` to the address of the key with the `id` of the record at its end |
| **Answer** | adding and changing answer with the record as it was saved, with every column — the `id` of a new record is there; deleting answers with nothing |

For every call the key may make there is a button that copies it whole, ready for the terminal, with every column of the table in the body and `VALUE` in place of each value:

```bash
curl -X POST -H "Authorization: Bearer <key>" -H "Content-Type: application/json" -d '{"number":"VALUE","amount":"VALUE"}' https://your-server/api/execute/rest-api/<address of the key>
```

A record is saved the same way as from its [entry dialog](/tables#through-the-form): required fields and the conditions of the fields are checked, and a record on which a process is still running cannot be changed or deleted. A **file** field cannot be filled this way, because a file is uploaded only by someone who is logged in; when a record is changed, the file it has stays as it is.

The roles of the table are not asked for: no user is logged in, so the key itself is the permission. In the [history](/tables#what-else-a-row-can-do) of such a record the change has no user, only the address it came from. A key is taken away with the bin on it, and from that moment its calls are refused, while the other keys keep working. A key can also carry the certificate of the server that calls with it, the same way as the key of a job (see [A certificate with the key](/jobs#a-certificate-with-the-key)). Every refused call — a wrong address, a wrong key, a missing or another certificate — gets the same answer; a key that is right but may not do what was asked is told so.

Everything the programmer of the other system needs — every call with an example, how values are written, the answers and the errors — is on its own page: [Connecting another system](/rest-api).

## RabbitMQ queues

A table can be tied to queues on a [RabbitMQ server](/administration#rabbitmq-servers). ⋯ → **RabbitMQ queues** on a table opens its links, in a window over the tree. Each link gives the table a queue of its own, into which another system sends its messages.

![The RabbitMQ queues of a table](/screenshots/en/model-rabbit.png)

*Add* opens the form of a link:

![The form of a new RabbitMQ link](/screenshots/en/model-rabbit-link.png)

| Field | What it is |
|---|---|
| **RabbitMQ server** | The server the queue is made on, one of those in *Administration → RabbitMQ servers*. |
| **Queue** | Name of the queue on that server, for example `formuvia.payment`. One queue of a server belongs to one link only: for another table, or for messages of another kind, add another link with another queue. |
| **Exchange** | Name of the exchange the other system sends to, for example `bank.payment`. One exchange of a server also belongs to one link only. |
| **Routing key** | The key that binds the queue to the exchange, for example `payment`. Only a message sent to the exchange with exactly this key lands in the queue; a message with another key does not reach it at all. |
| **What the link is for** | Not required — who sends to this queue and what for. |
| **A message may add / change / delete records** | What a message from this queue may do with the records of the table, at least one. |
| **Active** | On for a new link. Off, the link is no longer used: its queue and exchange are deleted on the server, together with the messages still in the queue, and what is sent meanwhile is not kept. Switched on again, the queue and the exchange are made anew, empty. |

Right after *Save*, Formuvia makes on the server what is missing: the queue, when there is none of that name yet, and the exchange, as a `direct` exchange; then it binds the queue to the exchange with the routing key. A queue or an exchange that already exists is used as it is. The window does not wait for the server, so a server that cannot be reached, or that refuses — an exchange of that name that is not `direct`, a user of the server that may not make queues — is only written to the log of the application. The user Formuvia logs in with needs the *configure*, *write* and *read* permissions on the virtual host.

The server, the queue, the exchange and the routing key **cannot be changed** once the link is saved, because the queue and the exchange are already made under those names; the form shows them locked. For another queue, add a new link. What the link is for, what a message may do and whether the link is active can be changed at any time.

::: warning Deleting a link, or switching it off, deletes on the server too
Deleting a link, or switching it off, deletes its **queue and its exchange on the RabbitMQ server**, together with the messages still waiting in the queue and anything else bound to that exchange. The same happens to every link of a table when the table is deleted. Write the name of an exchange that belongs to someone else only if it may go away with the link.
:::

### The message {#rabbitmq-message}

Formuvia reads the messages by itself, one after another, and writes each into the table right away. Messages that arrive while Formuvia is not running wait in the queue and are read when it starts.

| In the message | What it is |
|---|---|
| **type** | `INSERT`, `UPDATE` or `DELETE`, in capital letters. The link has to allow that action. |
| **body** | JSON with the columns of the record, written the same way as in the [REST API](/rest-api). `UPDATE` needs the `id` and the columns that change, `DELETE` only the `id`. |
| **message_id** or **correlation_id** | Not required. Your mark of the message; it comes back in the answer, so you know what the answer belongs to. |
| **reply_to** | Not required. The queue the answer goes to. That queue has to exist; Formuvia does not make it. |

For example, a message of type `INSERT`:

```json
{"number": "2026-001", "amount": "1250.00"}
```

With `reply_to`, the answer has the whole record, with its `id`:

```json
{
  "success": true,
  "errorMessage": null,
  "body": {"id": "0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f", "number": "2026-001", "amount": 1250.00}
}
```

When the record cannot be written, `success` is `false`, `errorMessage` says why, for example *Required field: Number*, and `body` is empty. Such a message is **not returned to the queue**: correct it and send it again. After a delete, `body` is empty too.

Every message is kept in the database, in the table `rabbit_log`, with its content, the time and the error, also when `reply_to` was not sent.

## Editing

⋯ → *Edit* opens the same form. The name, the description, the icon, the roles and the size of the entry dialog can all be changed at any time.

The **code cannot** — the table exists in the database under that name.

## Deleting

⋯ → *Delete* on a table **deletes the table from the database together with every record in it**. It cannot be undone, and Formuvia says so before doing it. The queues and exchanges of its [RabbitMQ links](#rabbitmq-queues) are deleted on the RabbitMQ server with it.

A menu that still has items under it cannot be deleted; delete what is inside it first.

## History

⋯ → *History* shows the changes to that node of the model — who added the table, who changed its roles, who widened its dialog and when. The same history every ordinary record has.

## What comes next

A table exists now, but it has no fields yet. Open ⋯ → **Form design** and put them in.
