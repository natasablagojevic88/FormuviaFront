# Processes in SQL

A [process](/processes) is drawn in the designer, but its work can be done in the database:
- procedures that run when it starts, at its end, as a step of their own and after a task is decided;
- conditions that decide whether a step is entered;
- fields of the record put into the text of a notification.

This page tells what each of them gets and where the process keeps its state. The examples use the tables from [Your tables in the database](/developers/database).

## Where a run is kept

Every start of a process on a record is one row of **`bpm_process_execute`**. Every step the run enters is one row of **`bpm_process_execute_item`**.

| `bpm_process_execute` | |
|---|---|
| `id` | the run |
| `model` | the process (`bpm_model.id`) |
| `data_id` | the `id` of the record the process runs on |
| `execute_time`, `end_time` | when it started, when it ended (`null` while it runs) |
| `active` | `true` while it runs |

| `bpm_process_execute_item` | |
|---|---|
| `id` | the step of this run |
| `process_execute` | the run (`bpm_process_execute.id`) |
| `bpm_item` | the step of the design (`bpm_item.id`, with `name` and `type`) |
| `parent` | the step it came from; for a forwarded task, the task it was forwarded from |
| `enter_time`, `end_time` | when it was entered and left |
| `status` | `ACTIVE`, `ACCEPT`, `REJECT`, `FORWARD`, `END`, `SKIPPED` or `ERROR` |
| `task_user`, `task_group` | whom a task is given to |
| `comment` | what the person wrote when deciding |
| `error` | the message, when the step went wrong |

From any step to the record it is about:

```sql
select e.data_id
from bpm_process_execute_item s
join bpm_process_execute e on e.id = s.process_execute
where s.id = :step
```

## Procedures

All of them are procedures (`create procedure`) with **one parameter of type `uuid`**, and the server calls them as `call your_procedure(?)`. What that parameter is depends on where the procedure stands:

| Where | When it runs | The parameter is | If it fails |
|---|---|---|---|
| **Start procedure** | right after the run is created, before the first steps | `bpm_process_execute.id` | the process is not started, and the person sees the message |
| **End procedure** | when the process reaches one of its ends | `bpm_process_execute.id` | what led to the end is undone (the start, or the decision of a task), and the person sees the message |
| **Procedure** step | when the process enters that step; the step then ends and the process goes on | `bpm_process_execute_item.id` of that step | its work is undone, the step gets `ERROR` with the message, and the process stops there **without** the end procedure |
| **Procedure after the decision** of a task | after the task is accepted or rejected (not when it is forwarded), before the process goes on | `bpm_process_execute_item.id` of the task, whose `status` is already `ACCEPT` or `REJECT` | the decision is not saved, and the person sees the message |

The start procedure runs before the record is read for the first steps, so what it changes is already seen by their conditions.

### Examples

The invoice goes into approval when the process starts:

```sql
create or replace procedure invoice_approval_start(p_run uuid)
language plpgsql
as $$
begin
  update invoice
     set status = 'IN_APPROVAL'
   where id = (select data_id from bpm_process_execute where id = p_run);
end;
$$;
```

After the decision of the task, the invoice follows it:

```sql
create or replace procedure invoice_approval_decided(p_step uuid)
language plpgsql
as $$
declare
  v_invoice uuid;
  v_status  varchar;
begin
  select e.data_id, s.status
    into v_invoice, v_status
  from bpm_process_execute_item s
  join bpm_process_execute e on e.id = s.process_execute
  where s.id = p_step;

  update invoice
     set status = case v_status when 'ACCEPT' then 'APPROVED' else 'RETURNED' end
   where id = v_invoice;
end;
$$;
```

At the end, the last decision of the run tells how it ended:

```sql
create or replace procedure invoice_approval_end(p_run uuid)
language plpgsql
as $$
declare
  v_last varchar;
begin
  select s.status into v_last
  from bpm_process_execute_item s
  where s.process_execute = p_run
    and s.status in ('ACCEPT', 'REJECT')
  order by s.end_time desc
  limit 1;

  update invoice
     set status = case v_last when 'ACCEPT' then 'APPROVED' else 'REJECTED' end
   where id = (select data_id from bpm_process_execute where id = p_run);
end;
$$;
```

While a process runs, the record cannot be changed by hand. These procedures and the fields a task may change are the only way the record moves.

## Entry condition

**Entry condition (SQL)** is a `SELECT` with **one** column of type `boolean`. It is asked when the process is about to enter the step. `true` enters it, and `false` or no row at all skips it. A skipped step gets the status `SKIPPED`, and nothing after it runs.

::: warning `null` is not an answer
A condition that gives `null` makes the whole operation fail with an error: the process does not start, or the decision of the task is not saved. A comparison with an empty field gives `null`, so wrap it in `coalesce(..., false)`.
:::

Fields of the record are written as `:column`, with the column names of the table, plus `:id` (and `:parent` in a subtable). A link to a codebook gives the `id` of the record.

```sql
select coalesce(:amount, 0) > 100000
```

```sql
-- invoices to state-owned partners need one more approval
select exists (select 1 from partner where id = :partner and code like 'GOV%')
```

The parameters hold the record as it was read when the process started, or when the last task was decided and its fields saved. What a procedure changed after that is **not** in them. When the condition depends on such a value, read the table itself:

```sql
select coalesce((select amount > 100000 from invoice where id = :id), false)
```


## Fields of the record in a notification

The subject and the text of a notification step can carry fields of the record, written as `#column#`:

```text
Invoice #number# is waiting for your approval
```

```text
Invoice #number# of #date#, amount #amount#.
```

A field is put in as it is stored, without formatting: a date as `2026-11-28`, a number as `184500.00`. A link to a codebook is put in as the description of the chosen record, the same text the drop-down list of the form shows (the columns of the codebook marked for its description); a record the codebook does not know gives its `id`. `#parent#` in a subtable stays the `id` of the record above. A name that is not a column of the table stays in the text as written. In the text of the notification, which goes out as HTML, a value is put in escaped: `<`, `>`, `&` and quotes show as written and are never read as HTML, and a new line of a longer text becomes a line break. The title is plain text, so the value goes into it as it is.

## A process on a row of a subtable

A subtable has processes of its own, and they run on **one of its rows**, for example one item of an invoice. Everything above holds, with these differences:
- `data_id` of the run is the `id` of the item in `invoice_item`, not of the invoice;
- `:id` in an entry condition is the item, and `:parent` is the invoice it belongs to;
- `#column#` in a notification takes the columns of the item.

An item above a limit needs approval, unless the invoice is already paid:

```sql
select coalesce(:amount, 0) > 10000
   and not exists (select 1 from invoice where id = :parent and paid)
```

The procedure after the decision marks the item and recalculates the invoice it belongs to:

```sql
create or replace procedure invoice_item_decided(p_step uuid)
language plpgsql
as $$
declare
  v_item   uuid;
  v_status varchar;
begin
  select e.data_id, s.status
    into v_item, v_status
  from bpm_process_execute_item s
  join bpm_process_execute e on e.id = s.process_execute
  where s.id = p_step;

  update invoice_item
     set approved = (v_status = 'ACCEPT')
   where id = v_item;

  update invoice i
     set amount = coalesce((select sum(s.amount)
                            from invoice_item s
                            where s.parent = i.id and s.approved), 0)
   where i.id = (select parent from invoice_item where id = v_item);
end;
$$;
```

While a process runs on an item, only that item is locked. The invoice above it and the other items can still be changed.
