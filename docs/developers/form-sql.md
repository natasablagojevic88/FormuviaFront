# SQL in a form

[Form design](/form-design) has three places where a field gets its behaviour from the database: a default value, a list of values and a function behind the field. The examples use the tables described in [Your tables in the database](/developers/database).

## Default value

**Default value (SQL)** is a `SELECT` with exactly **one** column. It runs when the entry form of a **new** record opens, and the value of its first row fills the field. It also runs when a new record is saved with that field empty, if the field is required: that is how a record gets it when there is no form, from an Excel import, the REST API or RabbitMQ. The query cannot see the rest of the record; in a subtable it can ask for the record above it, see [below](#a-value-from-the-record-above). A record opened for editing keeps what is stored.

```sql
select current_date
```

```sql
-- the partner most invoices went to
select partner
from invoice
group by partner
order by count(*) desc
limit 1
```

The value has to fit the field: a date for a date, the `id` of a record for a link to a codebook, `true` or `false` for Yes / No.

### A value from the record above

In a **subtable** the query may use `:parent`: the `id` of the record the new one belongs to. This is how an item starts with the date of its invoice:

```sql
select date from invoice where id = :parent
```

- `:parent` is the only parameter there is, and it may be used more than once. A table that is not a subtable has no `:parent`, so the field is refused when it is saved.
- The query reads the record above as it is **stored** in the database.
- The value is taken once, when the item is entered. If the date of the invoice is changed later, the items keep theirs.
- To fill one field from another field of the **same** form, use a [function behind a field](#a-function-behind-a-field).

::: warning A default is only a suggestion
`select coalesce(max(i.number), 0) + 1 from invoice i` looks like numbering, but two people who open the form at the same time get the same number. A number that has to be unique is given by a [trigger](/developers/procedures-triggers#triggers) at the moment of saving.
:::

## List of values

**List of values (SQL)** is a `SELECT` with exactly **two** columns:
- the first is the value that gets saved, so its type is the type of the field;
- the second is the text the person sees in the picker.

The list is read every time the form opens. Leave the field empty and the value is typed in freely.

```sql
select code, name from currency order by name
```

A fixed list needs no table:

```sql
select 'DRAFT', 'Draft'
union all select 'SENT', 'Sent'
union all select 'PAID', 'Paid'
```

The second column goes through the translations of the server. If the text is a key that exists there, the person sees the translation in the language of the application. Keys of your own are added on the screen [Administration / Translations](/administration#translations), or through `resource.bundle.path` (see the server README); neither needs a new build. The value stored stays the same in every language:

```sql
select 'DRAFT', 'invoice.status.draft'
union all select 'SENT', 'invoice.status.sent'
union all select 'PAID', 'invoice.status.paid'
```

A *Yes / No* field has no list of values. For a link to a record of another table, use a **link to a codebook** rather than a list of values: the codebook shows its label everywhere, and the list is kept up to date by Formuvia itself.

## Rules for both queries

- It must be a single `SELECT`, nothing else.
- `select *` is not allowed: name the columns.
- The number of columns has to be exactly right: one for a default value, two for a list of values.

Formuvia checks all of this when the field is saved and says what is wrong.

## A function behind a field

The field *Value worked out by the database* picks a function of the database. Whenever someone changes that field on the entry form, Formuvia hands the function the record as it is filled in at that moment. The form then takes over what the function gives back. This is how one field fills in or corrects others: a tax out of a rate and a base, a due date out of an invoice date, a value copied from a codebook.

The server calls it like this:

```sql
select * from your_function(?::json)
```

### The contract

- The function takes **one argument of type `json`** and returns **`json`**. Only functions that return `json` are offered, so a function written any other way does not appear in the list.
- It is given the record under the **column names of the table**. A link to a codebook comes as the `id` of the record. The values come as text, and `json_populate_record` over the row type of the table turns them into typed values. `to_json` turns the record back.
- A column the answer says nothing about **keeps what stands in the form**. The function may return the whole record or only what it changed, and a key the table does not have is ignored.
- The function **stores nothing**. What it returns is only shown on the form, and it reaches the database when the record is saved, like anything else filled in. Do not write into tables from it: the person may still close the form without saving.
- An error raised in the function is shown to the person as it is (see [error messages](/developers/procedures-triggers#an-error-the-user-understands)).

### Examples

The tax out of a base and a rate. The function is put on both fields, `base` and `rate`:

```sql
create or replace function invoice_tax(record json)
returns json
language plpgsql
as $$
declare
  r invoice%rowtype;
begin
  r := json_populate_record(null::invoice, record);

  r.tax    := round(coalesce(r.base, 0) * coalesce(r.rate, 0) / 100, 2);
  r.amount := coalesce(r.base, 0) + r.tax;

  return to_json(r);
end;
$$;
```

The due date out of the date of the invoice and the payment days of the partner, on the fields `date` and `partner`. Only the changed field is returned:

```sql
create or replace function invoice_due_date(record json)
returns json
language plpgsql
as $$
declare
  r invoice%rowtype;
  days integer;
begin
  r := json_populate_record(null::invoice, record);

  select p.payment_days into days
  from partner p
  where p.id = r.partner;

  return json_build_object('due_date', r.date + coalesce(days, 0));
end;
$$;
```

A field the function fills in is usually one nobody should type into. Turn **Can be changed** off on it: a locked field keeps what stands in it, and that is what gets saved.

### When the function is called

- It runs **only when someone changes the field**. Opening a record for editing shows what is stored and does not work it out again, so a saved value is never overwritten by the mere opening of the form.
- **Emptying a field counts as a change.** Clearing a picker, deleting what was typed in or taking a file out sets the function off just as entering a value does, so what was worked out from the old value can be undone. The function must therefore cope with `null`; `coalesce` in the examples above is there for that.
- A **file** field calls the function the moment the file is sent and the moment it is taken out. The function gets the `id` of the file: of the stored one, or of the upload for a file only just chosen, so until the record is saved there is nothing to look up by it. A function cannot set a file.

When the call is made follows the kind of field, so typing does not set off a call per letter:

| Field | The function is called |
|---|---|
| Yes / No | the moment the switch is flipped |
| List of values, link to a codebook | the moment a value is picked |
| Date, date and time | when the field is left, or at once when the date is picked from the calendar |
| Text, long text, number, time | when the field is left |
| File | the moment the file is sent, and the moment it is taken out |

Two more things hold the calls back:
- Nothing is called while an answer is still awaited. A field changed in the meantime is sent once that answer is in, so holding down the arrows of a number field ends in one more call, not one per click.
- Nothing is called twice for the same record, so leaving a field without changing it, or picking the same value again, costs nothing.

Only what the function really changed is taken over. A field it hands back as it got it is left exactly as it stands, so a value typed into another field while the database is working is not overwritten. The functions are **not** run when a cell is changed straight in the list. They belong to the entry form.
