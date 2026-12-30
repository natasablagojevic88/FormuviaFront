# Schema transfer: export and import

What you built in Formuvia can be moved to another installation: for example from the one where you try things out to the one people work in. *Administration / Schema transfer* has both sides of it: the **export** takes everything out into one JSON file, and the **import** builds it from that file in a new, empty installation.

In short:

1. In the installation you built in, press **Export the schema** and keep the file.
2. Prepare the other installation: an empty database with [a schema of the same name](#before-the-import).
3. There, on the same screen, [choose the file and import it](#import).
4. Do what the file [does not carry](#after-the-import): users, processes, keys.

Only what you built is moved. The records entered in the tables are not; for a copy of everything, records included, make a [backup of the database](/install/docker#backup).

## Export

**Export the schema** downloads the file; nothing in the application is changed.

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

## Import

The import builds everything from the file in another installation of Formuvia. It is meant for a new one, where no menu, table, report or job was made yet. If the database already has a menu or a table, the import is refused.

### Before the import

Check that:

- the database uses a schema of the same name, as described above;
- the PostgreSQL extensions your functions use are installed, for example [`http`](/developers/http-from-sql). They are not in the file.

### The import itself

On *Administration / Schema transfer* of the new installation, press **Choose the file**, pick the exported file and press **Import the schema**. When it is done, press **Reload the page** to see the new menus. If the import stops, the message says at which part of the file, at which record and why, and nothing in the database is changed. After a successful import the server deletes its copy of the file.

### After the import

- **Jobs that were active in the other installation start running at once.** If they should not, switch them off there before the export.
- Roles that already exist here, such as `admin`, are kept; the others are added. Make the users and give them their roles.
- Make the REST API and webhook keys, the RabbitMQ queues of the tables and the processes anew. If a function has a REST API key written in it, put the new one in.
- A [condition](/form-design) that compares a field with one record of a codebook has to be set again, because the records are not in the file.
