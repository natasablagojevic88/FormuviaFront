# Report queries

How a report is set up, run and scheduled is in [Reports](/reports). This page is about the SQL in it. The examples use the tables from [Your tables in the database](/developers/database).

## A SELECT report

The query is **one** `SELECT`. Nothing may stand after the semicolon, and `select *` is allowed. The rows it returns are shown all at once, without pages, in the order the query gives. So write the `order by` yourself.

```sql
select i.number, i.date, p.name as partner, i.amount, i.paid
from invoice i
left join partner p on p.id = i.partner
where i.date between :date_from and :date_to
order by i.date, i.number
```

**Names of the columns.** The heading of a column is the name the query gives it. Before it is shown, the name is looked up in the translations of the server, the same as an [error message](/developers/procedures-triggers#an-error-the-user-understands). An alias that is a key in the texts of the installation is therefore shown translated into the language of the application, and any other alias is shown as written. A name with capital letters or spaces has to be in double quotes:

```sql
select p.name as "Partner", sum(i.amount) as "Turnover"
from invoice i
join partner p on p.id = i.partner
group by p.name
order by 2 desc
```

**Types of the columns.** A date, a time and a number are shown as such. Under a column of decimal numbers (`numeric`) stands its sum; a whole number gets none.

## Parameters

A parameter stands in the query as `:code`, where a value would otherwise stand. The code is the code of a parameter of the report. Formuvia replaces every `:code` with a placeholder of a prepared statement and binds the value with the type of the parameter. The value is therefore never pasted into the SQL, and nobody can slip SQL of their own in through it.

The same parameter may stand in the query more than once.

### An optional parameter

An empty value on its own tells the database nothing about its type. A parameter the user may leave empty has to be written with its type said out loud:

```sql
select * from invoice
where (cast(:date_from as date) is null or date >= :date_from)
  and (cast(:partner as uuid) is null or partner = cast(:partner as uuid))
```

Written that way the report runs both with a value and without one. Without the `cast` the database refuses the query the moment the field is left empty.

### A record of a codebook as a parameter

A parameter cannot be a link to a record, so a partner is asked for as **text**. Its list of values gives the `id`, and in the query it is said what it is:

```sql
-- list of values of the parameter "partner"
select id, name from partner order by name
```

```sql
-- in the query
where i.partner = cast(:partner as uuid)
```

### Order chosen by the user

A parameter is a **value**, never a name of a column. `order by :sort` is valid SQL, but it sorts every row by the same value. It changes nothing and gives no error. The same goes for `order by :sort` with a number: `order by 2` means "the second column" only when the number is written into the query itself.

Choose the order with `case` instead, one `case` per column, because each `case` gives one type. With a text parameter `sort` whose list of values is `select 'date', 'By date' union all select 'amount', 'By amount' union all select 'partner', 'By partner'`:

```sql
select i.number, i.date, p.name as partner, i.amount
from invoice i
left join partner p on p.id = i.partner
order by
  case when :sort = 'date'    then i.date   end desc,
  case when :sort = 'amount'  then i.amount end desc,
  case when :sort = 'partner' then p.name   end,
  i.number
```

The last column (`i.number`) gives the order when no choice matches.

### Default value and list of values of a parameter

They follow the same rules as in [Form design](/developers/form-sql#rules-for-both-queries):
- a `SELECT` with one column for the default value;
- two columns for the list of values: the value and the text;
- no `select *`.

A default fills the field when the report is opened:

```sql
select date_trunc('month', current_date)::date
```

## A report from a function

The work of a report can live in a function of the database that returns rows (`returns table (...)`). The report then reads the function in `from`, the same as a table, and the parameters are its arguments:

```sql
create function turnover_by_partner(date_from date, date_to date)
returns table (partner text, invoices bigint, turnover numeric)
language sql stable as $$
  select p.name, count(*), sum(i.amount)
  from invoice i
  join partner p on p.id = i.partner
  where i.date between date_from and date_to
  group by p.name
$$;
```

```sql
select * from turnover_by_partner(:date_from, :date_to)
order by turnover desc
```

The function goes in `from`, not in the list of the `select`. Written as `select turnover_by_partner(...)`, it returns one column that holds every row as a single value, such as `(Alfa,6,184500.00)`. The `select` list is the place for a function that returns **one** value, such as the JSON of a [JSON report](#a-json-report).

A parameter is bound with its own type: a whole number as `integer` or `bigint`, a decimal number as `numeric`, a date as `date`. PostgreSQL looks a function up by the types of its arguments. If the type of a parameter is not the type of the argument, PostgreSQL does not find the function, so the query casts the value:

```sql
select * from invoices_of_year(cast(:year as integer))
```

## A JSON report

The query is **one** `SELECT` that returns **one row with one value**: the JSON itself. The value may be of the type `json` or `jsonb`, or text that holds JSON. The shape of the JSON is up to the query. Formuvia does not build anything out of the rows: it checks that the value is JSON and shows it as it came, with the keys in the order the query wrote them and every number as the database wrote it.

Rows are gathered into one value with `json_agg`, and each row is made into an object with `json_build_object`:

```sql
select coalesce(json_agg(json_build_object(
         'number',  i.number,
         'date',    i.date,
         'partner', p.name,
         'amount',  i.amount) order by i.date, i.number), '[]'::json)
from invoice i
left join partner p on p.id = i.partner
where i.date between :date_from and :date_to
```

**`coalesce(..., '[]')` is not optional.** Over no rows `json_agg` gives `NULL`, not an empty array, and a report that gives `NULL` stops with *The report returned no row*. With `coalesce` the same report gives `[]`. The one place to leave it out is a report [that sends only what is new](#sending-only-what-is-new).

**Nested JSON** is made by putting a `json_build_object` or a subquery inside another one. An invoice with its partner as an object and its items as an array:

```sql
select coalesce(json_agg(json_build_object(
         'number',  i.number,
         'partner', json_build_object('code', p.code, 'name', p.name),
         'items',   (select coalesce(json_agg(json_build_object(
                              'product',  s.product,
                              'quantity', s.quantity,
                              'amount',   s.amount) order by s.product), '[]'::json)
                     from invoice_item s
                     where s.parent = i.id)) order by i.number), '[]'::json)
from invoice i
left join partner p on p.id = i.partner
where i.partner = cast(:partner as uuid)
```

The JSON does not have to be an array. One object with a summary is a single row on its own, because `count` and `sum` gather the rows themselves:

```sql
select json_build_object(
         'from',   cast(:date_from as date),
         'count',  count(*),
         'total',  coalesce(sum(i.amount), 0))
from invoice i
where i.date >= :date_from
```

Parameters work as in a [SELECT report](#parameters).

**When the report stops:**

| What the query returned | What the user sees |
|---|---|
| no row, or `NULL` | *The report returned no row* |
| more than one row, e.g. `select row_to_json(i) from invoice i` | *The JSON report must return one row: gather the rows into one value with json_agg* |
| text that is not JSON, or text with something after the value | *The report did not return valid JSON (line:column)*, with the line and column where reading stopped |

A second column is not read: only the first column of the row is the JSON. On the page `jsonb_pretty` is not needed, because the page lays the JSON out itself; it changes nothing but the spaces. A [job](/reports#jobs-a-report-that-runs-by-itself) writes the JSON into the file or the mail exactly as the query gave it, so for a file that a person reads, `jsonb_pretty(...)` around the value gives it lines and indentation. It takes `jsonb`, though, and `jsonb` keeps the keys of an object in an order of its own (shorter keys first), not in the order the query wrote them.

## Sending only what is new

A [job that sends to RabbitMQ](/reports#sending-to-rabbitmq) can send only the invoices that have not gone out yet: the function of the report takes them, marks them as sent and returns them as JSON, all in one statement. The table needs a column that says when a row was sent, here `sent_at` (date and time), empty for a row that has not gone out.

```sql
create or replace function invoices_to_send()
returns json
language sql as $$
  with sent as (
    update invoice
       set sent_at = now()
     where sent_at is null
    returning id, number, date, partner, amount
  )
  select json_agg(json_build_object(
           'id',      s.id,
           'number',  s.number,
           'date',    s.date,
           'partner', p.name,
           'amount',  s.amount) order by s.date, s.number)
  from sent s
  left join partner p on p.id = s.partner
$$;
```

The query of the JSON report is then only:

```sql
select invoices_to_send()
```

What makes it work:

- **No `coalesce` here.** With nothing new, `json_agg` gives `NULL`, and for a RabbitMQ job that means there is nothing to send: no message goes out and the run counts as done. With `'[]'` the receiver would get an empty message every run.
- **The marks and the message are one transaction.** The RabbitMQ job runs the report and sends the message before anything is committed. When the message does not reach a queue, the run fails and the `update` is rolled back: `sent_at` stays empty, and the next run sends the same invoices.
- **The function is not `stable`.** A function that changes rows has to stay `volatile`, which is what it is when nothing is written.
- **Two runs at once never take the same invoice.** The second `update` waits for the rows the first one locked, and then sees that `sent_at` is no longer empty.

::: warning Only for the RabbitMQ job
Every run of this report marks the invoices it returns, whoever runs it:

- **Running it on the report page** marks them, and they never go to RabbitMQ. Such a report is not run by hand; it is enough not to give its group to anybody who does not need it.
- **A job that sends by mail or writes into a file** commits the report before the mail or the file is made, so a mail that does not go out leaves the invoices marked and unsent. Only the RabbitMQ job keeps the marks and the message together.
- **The REST API of the report** marks them too, for whoever calls it.
:::

**One rare case is left:** RabbitMQ confirms the message, and the commit after it fails — the database goes down in that very moment. The message is then out, the marks are rolled back, and the next run sends the same invoices again, in a new message with a new id. A receiver that must not book an invoice twice recognizes it by its `id`.

## A report that changes data

A report of the type **UPDATE query or procedure** holds one `CALL`, `UPDATE`, `INSERT` or `DELETE`. It takes parameters the same way, and it runs in one transaction. As a [job](/reports#jobs-a-report-that-runs-by-itself) it runs on a schedule, which makes it the place for closing a period, cleaning up or recalculating at night:

```sql
call invoice_close_month(cast(:month as date))
```

```sql
update invoice
   set status = 'OVERDUE'
 where not paid
   and due_date < current_date
   and status <> 'OVERDUE'
```

## Jasper reports

A Jasper report keeps its query in the `.jasper` file, compiled in Jaspersoft Studio. The code of a parameter in Formuvia is the name of a parameter of the report, written exactly as it stands there, capital letters included. A parameter the compiled report does not declare is refused, and the parameters JasperReports sets by itself do not count.

A parameter of a report from a [report group](/reports) that carries an `id` is declared in the report as `java.lang.Object` and cast in its query, the same way as everywhere else:

```sql
select * from invoice where partner = cast($P{partner} as uuid)
```

The language of the person running the report is handed over as `REPORT_LOCALE`, so texts of a resource bundle in the report (`$R{...}`) and the formats of dates and numbers follow the language of the application.

### A Jasper report over one record

A report tied to a table in the [Model](/model#reports) is made over the record it is chosen on. Its `.jasper` file must declare a parameter **`id` of type `java.lang.String`**, or it is refused. Formuvia hands it the `id` of the record, and the query turns the text into a `uuid`:

```sql
select i.number, i.date, i.amount, p.name as partner
from invoice i
left join partner p on p.id = i.partner
where i.id = $P{id}::uuid
```

The items of the invoice come from the subtable through `parent`, in the same query or in a subreport that gets `$P{id}` passed on:

```sql
select s.product, s.quantity, s.price, s.amount
from invoice_item s
where s.parent = $P{id}::uuid
order by s.product
```

