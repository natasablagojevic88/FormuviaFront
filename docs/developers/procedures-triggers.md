# Procedures and triggers

Both are added to a table in the [Model](/model#procedures), and both are written in the database first. Formuvia only offers what the database already holds. The examples use the tables from [Your tables in the database](/developers/database).

## Procedures of a table

A procedure of a table is work over **one record** that someone sets off by hand: recalculating a document, closing it, sending it on. In the application it stands in the ⋯ menu of the row and next to *Save* in the entry dialog. It is offered to whoever may **change** records of the table.

The server calls it like this, with the `id` of the record:

```sql
call your_procedure(?)
```

The contract:

- It is a **procedure** (`create procedure`), not a function. Only procedures are offered.
- It takes **one parameter of type `uuid`**: the `id` of the record.
- It lives in the schema of Formuvia's tables (see [Where your functions live](/developers/database#where-your-functions-live)).
- It runs in one transaction. If it raises an error, nothing it did stays, and the person sees the message.
- While a process runs on the record or on a record above it, the procedures of the table cannot be run over it: the process alone changes the record.

The amount of an invoice from its items:

```sql
create or replace procedure invoice_recalculate(p_id uuid)
language plpgsql
as $$
begin
  update invoice i
     set amount = coalesce((select sum(s.amount)
                            from invoice_item s
                            where s.parent = i.id), 0)
   where i.id = p_id;
end;
$$;
```

Marking an invoice as paid, refused when there is nothing to pay:

```sql
create or replace procedure invoice_mark_paid(p_id uuid)
language plpgsql
as $$
begin
  if not exists (select 1 from invoice where id = p_id and amount > 0) then
    raise exception 'invoiceNothingToPay';
  end if;

  update invoice set paid = true, status = 'PAID' where id = p_id;
end;
$$;
```

After the procedure the list and the dialog read the record again, so what it changed is seen at once.

## Triggers

A trigger is a function the **database itself** runs whenever a row of the table is written, no matter who writes it or from where: the entry form, a cell of the list, an import, a procedure, another trigger. Nothing in Formuvia sets it off by hand. Use it for what has to hold every single time.

From the fields of the trigger in the Model, Formuvia creates:

```sql
create or replace trigger <name>
  <before | after> <insert | update | insert or update | delete | insert or update or delete>
  on <table>
  for each row
  [when (<condition>)]
  execute function <function>();
```

The contract:

- The function **returns `trigger`** and takes no parameters. Only such functions are offered.
- It works over `NEW` (the row being written) and `OLD` (the row as it was). `TG_OP` tells which of `INSERT`, `UPDATE` and `DELETE` set it off.
- **Before** the write, the function can change `NEW` and return it, or refuse the write with an error. Its return value matters: `return NEW` keeps the row, and `return null` silently skips it. **After** the write, the return value is ignored (`return null` is usual).
- The **condition** is written without `WHEN` and without the brackets, for example `NEW.amount <> OLD.amount`. `NEW` is there only for an insert or an update, `OLD` only for an update or a delete. Left empty, the trigger runs for every row.
- The **name** has lowercase letters, digits and underscore, starting with a letter. `create_audit` and `table_listen` are taken by Formuvia. When two triggers stand on the same moment, the database runs them in the alphabetical order of their names.
- Taking a trigger off in the Model **drops it from the database**. The function stays.

What a trigger writes is in the record straight away. The entry dialog is filled in again after saving, so a value the database put there is seen without asking for it.

### A number for every new invoice

*When*: before, *On*: insert, *Condition*: `NEW.number is null`. A sequence never hands out the same number twice, even to two people saving at the same moment:

```sql
create sequence if not exists invoice_number_seq;

create or replace function invoice_number()
returns trigger
language plpgsql
as $$
begin
  NEW.number := to_char(coalesce(NEW.date, current_date), 'YYYY')
                || '-' || nextval('invoice_number_seq');
  return NEW;
end;
$$;
```

### The amount of an invoice follows its items

On the subtable `invoice_item`. *When*: after, *On*: insert, update or delete:

```sql
create or replace function invoice_item_total()
returns trigger
language plpgsql
as $$
declare
  invoice_id uuid;
begin
  if TG_OP = 'DELETE' then
    invoice_id := OLD.parent;
  else
    invoice_id := NEW.parent;
  end if;

  update invoice
     set amount = coalesce((select sum(amount)
                            from invoice_item
                            where parent = invoice_id), 0)
   where id = invoice_id;

  return null;
end;
$$;
```

### A paid invoice cannot be changed

*When*: before, *On*: update, *Condition*: `OLD.paid`:

```sql
create or replace function invoice_paid_is_closed()
returns trigger
language plpgsql
as $$
begin
  raise exception 'invoiceIsPaid';
end;
$$;
```

### Who is writing

The server sets the user and the address at the start of every transaction. A trigger can read them, for example to stamp the record:

```sql
NEW.changed_by := nullif(current_setting('app.app_user_id', true), '')::uuid;
```

The value is the `id` of the user in the table `appuser`. Outside Formuvia (in `psql`, say) the setting is empty, so the expression gives `null`.

### Telling another system

A trigger must not call another system over HTTP: the call cannot be taken back if the save is undone. It writes a message into an outbox instead, and a job sends it. See [Calling another system from SQL](/developers/http-from-sql#telling-another-system-that-something-happened).

## An error the user understands

The text of `raise exception` becomes the message the person sees. Before it is shown, the server looks it up in its translations, so the text can be one of two things:

- **plain text**: `raise exception 'The invoice is paid and cannot be changed.'` is shown as written, in every language;
- **a key**: `raise exception 'invoiceIsPaid'` is shown translated into the language of the application, when the key exists.

Keys of your own are written on the screen [Administration / Translations](/administration#translations): the key, `invoiceIsPaid`, and its text in each language. They can also go into a folder outside the WAR set by `resource.bundle.path` and `resource.bundle.file.prefix` (see the server README), one file per language:

```properties
# my_texts_en_US.properties
invoiceIsPaid=The invoice is paid and cannot be changed.
invoiceNothingToPay=There is nothing to pay on this invoice.
```

```properties
# my_texts_sr_Latn_RS.properties
invoiceIsPaid=Faktura je plaćena i ne može da se menja.
invoiceNothingToPay=Na ovoj fakturi nema šta da se plati.
```

Only the message of the error is used. `detail` and `hint` of `raise exception ... using` are not shown.
