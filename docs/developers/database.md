# Your tables in the database

Every table built in [Model](/model) is a real PostgreSQL table, so it can be read and written with plain SQL. This page tells what Formuvia creates, so your queries, functions and procedures hit the right names. It also lists every place in Formuvia where SQL is written.

The examples use an invoice table with its items and a codebook of partners:

| In the Model | Table code | Fields (column names) |
|---|---|---|
| table *Partners* (a codebook) | `partner` | `code`, `name`, `payment_days` |
| table *Invoices* | `invoice` | `number`, `date`, `due_date`, `partner` (link to *Partners*), `base`, `rate`, `tax`, `amount`, `paid`, `status` |
| subtable *Items* under *Invoices* | `invoice_item` | `product`, `quantity`, `price`, `amount` |

## What Formuvia creates

- **The table** is named by the **code** of the table in the Model (`invoice`). The code cannot be changed after the table is created.
- **`id`** is the primary key: `uuid`, filled by the database with `uuidv7()`, so an `insert` of your own may leave it out.
- **A subtable** gets one more column, `parent uuid not null`, with a foreign key to the `id` of the table above it and an index. Rows of `invoice_item` belong to an invoice through `parent`.
- **Every field** is a column named by its **column name** from Form design (`due_date`). The type follows the data type of the field:

| Data type of the field | Column type |
|---|---|
| Text | `varchar(n)`, with the length set on the field |
| Long text | `text` |
| Whole number | `integer` or `bigint` |
| Decimal number | `numeric(p, s)`, with the length and the decimals set on the field |
| Date / date and time / time | `date` / `timestamp` / `time` |
| Yes / No | `boolean` |
| Link to a codebook | `uuid`, foreign key to the `id` of the codebook table (`fk_invoice_partner`) |
| File | `uuid`, foreign key to `model_file`, the table holding the name and type of every uploaded file |

A **link to a codebook** therefore stores the `id` of the record, never its label. To show the label, join the codebook:

```sql
select i.number, i.date, p.name as partner, i.amount
from invoice i
left join partner p on p.id = i.partner
where not i.paid
order by i.due_date;
```

A subtable is joined through `parent`:

```sql
select i.number, count(s.id) as items, sum(s.amount) as total
from invoice i
left join invoice_item s on s.parent = i.id
group by i.id, i.number;
```

## Triggers Formuvia puts on every table

Two triggers stand on every model table, and Formuvia refuses a trigger of yours with either name:

- **`create_audit`** writes every insert, update and delete into the table **`track`**, which the *History* panel reads. One row per change has these columns:
  - `table_name`, `data_id` (the `id` of the record) and `action`;
  - `old_data` and `new_data`, the whole row before and after, as JSON kept in `text` columns (cast them with `::jsonb` to read a field);
  - `date_time`, `app_user` and `ip_address`, filled in by the database from the settings the server sets at the start of every transaction (`app.app_user_id`, `app.ip_address`).

  An update that changes nothing is not written.
- **`table_listen`** sends `pg_notify('listen_<table>')`, so the server learns that the table changed. Lists of values that come from it are then read again.

Changes made by your own SQL go through the same triggers: they show up in the history, with the user of the operation that ran your SQL.

```sql
-- the amount of one invoice through time
select t.date_time, t.action,
       t.old_data::jsonb ->> 'amount' as was,
       t.new_data::jsonb ->> 'amount' as became
from track t
where t.table_name = 'invoice'
  and t.data_id = '0193f8a2-0000-7000-8000-000000000001'
order by t.date_time;
```

## Where your functions live

Formuvia offers in its pickers only the functions and procedures of the **current schema** of its connection, the one its tables are in. Formuvia's own helper functions (`create_audit`, `table_listen` and the like) are kept in a separate schema, so they never appear in those lists.

The pickers also show only routines of the right kind: a procedure for *Procedure*, a function returning `trigger` for a trigger, a function returning `json` for a field. A routine you have just created shows up the next time the picker opens.

## Every place where SQL is written

| Where | What is written | What it gets | What it gives back | Details |
|---|---|---|---|---|
| Form design: *Default value (SQL)* | `SELECT` with one column | in a subtable `:parent`, otherwise nothing | the value of a new record's field | [SQL in a form](/developers/form-sql#default-value) |
| Form design: *List of values (SQL)* | `SELECT` with two columns | nothing | value and label | [SQL in a form](/developers/form-sql#list-of-values) |
| Form design: *Value worked out by the database* | function `json → json` | the record as typed in | changed fields | [SQL in a form](/developers/form-sql#a-function-behind-a-field) |
| Model: *Procedures* | procedure | `id` of the record | – | [Procedures and triggers](/developers/procedures-triggers#procedures-of-a-table) |
| Model: *Triggers* | function `returns trigger` + condition | `NEW`, `OLD` | the row, or `null` | [Procedures and triggers](/developers/procedures-triggers#triggers) |
| Process: start / end procedure | procedure | `id` of the run | – | [Processes in SQL](/developers/processes-sql) |
| Process: *Procedure* step, procedure after a task | procedure | `id` of the step | – | [Processes in SQL](/developers/processes-sql) |
| Process: *Entry condition (SQL)* | `SELECT` with one `boolean` | `:column` of the record | enter or skip | [Processes in SQL](/developers/processes-sql#entry-condition) |
| Process: subject and text of a notification | text with `#column#` | the record | – | [Processes in SQL](/developers/processes-sql#fields-of-the-record-in-a-notification) |
| Report: *SELECT query* | `SELECT` with `:parameters` | values of the parameters | the rows | [Report queries](/developers/report-sql) |
| Report: *SELECT query that returns JSON* | `SELECT` with `:parameters` giving one row with one JSON value | values of the parameters | the JSON | [Report queries](/developers/report-sql#a-json-report) |
| Report: *UPDATE query or procedure* | one `CALL`, `UPDATE`, `INSERT` or `DELETE` with `:parameters` | values of the parameters | – | [Report queries](/developers/report-sql#a-report-that-changes-data) |
| Model: *Reports* (Jasper over a record) | query inside the `.jasper` | `$P{id}`, the `id` of the record | the PDF | [Report queries](/developers/report-sql#a-jasper-report-over-one-record) |
| Report: *Jasper report* | query inside the `.jasper` | `$P{code}` of the parameters | the PDF | [Report queries](/developers/report-sql#jasper-reports) |
| Report parameter: default value, list of values | as in Form design | nothing | – | [Report queries](/developers/report-sql#default-value-and-list-of-values-of-a-parameter) |

Any of these places can also call another system over HTTP, with the `http` extension of PostgreSQL. Where that is safe and where it is not is in [Calling another system from SQL](/developers/http-from-sql).

Every query written into a field of Formuvia is checked when it is saved: it must be a single `SELECT`, `select *` is refused, and the number of columns must be exactly right. A report query is checked more loosely: it must be one statement of the kind its type allows, and `select *` is fine there.

Formuvia reads each of these queries with its own SQL parser before the database sees it, to check it and to put the `:parameters` in. That parser takes a bare `number` for a word of SQL, although PostgreSQL does not. A column named `number` is therefore written with its table in front, `i.number`, or in double quotes, `"number"`. Otherwise the query is refused as invalid, even though it runs in `psql`.
