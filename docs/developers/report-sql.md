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

A parameter that carries an `id` is declared in the report as `java.lang.Object` and cast in its query, the same way as everywhere else:

```sql
select * from invoice where partner = cast($P{partner} as uuid)
```

The language of the person running the report is handed over as `REPORT_LOCALE`, so texts of a resource bundle in the report (`$R{...}`) and the formats of dates and numbers follow the language of the application.

### A Jasper report over one record

A report tied to a table in the [Model](/model#reports) is made over the record it is chosen on. Its `.jasper` file must declare a parameter **`id` of type `java.lang.Object`**, or it is refused. Formuvia hands it the `id` of the record:

```sql
select i.number, i.date, i.amount, p.name as partner
from invoice i
left join partner p on p.id = i.partner
where i.id = cast($P{id} as uuid)
```

The items of the invoice come from the subtable through `parent`, in the same query or in a subreport that gets `$P{id}` passed on:

```sql
select s.product, s.quantity, s.price, s.amount
from invoice_item s
where s.parent = cast($P{id} as uuid)
order by s.product
```

