# Calling another system from SQL

Sometimes your SQL has to talk to another system: send an invoice to the accounting program, check a number with an outside service, let a partner know that an order arrived. PostgreSQL does not speak HTTP by itself. The **`http` extension** teaches it to: with it, a function or a procedure sends a request and reads the answer.

The other system can be another Formuvia as well, through the [REST API of its table](/rest-api). The examples below do exactly that. They use the tables from [Your tables in the database](/developers/database).

## Installing the extension

The extension is installed on the **server of the database**, once, by its administrator:

1. Install the package of the extension for your version of PostgreSQL, for example `postgresql-18-http` from the PostgreSQL apt repository.
2. In the database of Formuvia, as a superuser:

```sql
create extension http;
```

3. Make sure the server of the database may reach the addresses it will call: a firewall or a proxy in between stops the call.

The functions of the extension do not appear in the pickers of Formuvia: they are not procedures, trigger functions or functions that return `json`.

## What the extension gives

| Function | What it does |
|---|---|
| `http_get(url)` | `GET` |
| `http_post(url, body, content_type)` | `POST` with a body |
| `http_put(url, body, content_type)` | `PUT` with a body |
| `http_delete(url)` | `DELETE` |
| `http(request)` | any request, also **with headers** |

Every one of them returns an `http_response` with `status`, `content_type`, `headers` and `content` (the body of the answer, as text).

A call with a key in its header is made with `http(...)`, out of the method, the address, the headers, the type and the body:

```sql
select r.status, r.content
from http((
  'POST',
  'https://partner.example.com/api/orders',
  array[http_header('Authorization', 'Bearer <key>')],
  'application/json',
  '{"number":"2026-001"}'
)::http_request) r;
```

Three things to know:

- **An error status is not an error.** An answer `400` or `500` comes back like any other, so check `status` yourself.
- **A call that did not happen is an error.** If the address is not found or the other side does not answer in time, the database raises an error, so the whole operation of Formuvia is undone and the person sees the technical message of the extension. Catch it and raise [an error the user understands](/developers/procedures-triggers#an-error-the-user-understands).
- **Set a time limit.** Without one, a call to a server that does not answer can hold the operation for a long time. `perform http_set_curlopt('CURLOPT_TIMEOUT', '5');` sets five seconds. The setting holds for the connection, and Formuvia reuses its connections, so set it at the start of **every** function that calls, and do not count on what an earlier one set.

## The trap: a call cannot be taken back

Every operation of Formuvia runs in **one transaction**: saving a record, a step of a process, a run of a job. Your procedures and triggers run inside it. If anything in it fails, the database undoes everything, but **a request that was already sent stays sent.** The other system then holds an invoice that does not exist in Formuvia.

And while the call waits for its answer, the transaction waits with it: the person waits on *Save*, and the record stays locked.

So:

| Where | Call? |
|---|---|
| [Procedure of a table](/developers/procedures-triggers#procedures-of-a-table), procedure of a process | **yes**: the person started it and waits for it, and an error rightly stops the work |
| [JSON report](/developers/report-sql#a-json-report), SELECT report | **yes**, to read |
| [Report that changes data](/developers/report-sql#a-report-that-changes-data) as a job | **yes**: the place for sending what waits in an outbox (below) |
| [Function behind a field](/developers/form-sql#a-function-behind-a-field) | only to read, with a short time limit: it runs at every change of the field, and the form waits for it |
| Default value, list of values | better not: they run every time a form opens |
| [Trigger](/developers/procedures-triggers#triggers) | **no**: write into an outbox, and let a job send it |

## Sending a record on request

A procedure of the table *Invoices* that sends the invoice to the accounting program — here another Formuvia — and marks it as sent.

The address and the key are kept in a table of their own, made with plain SQL, not in the Model. A key changes in one place then, and it does not stand in the code of every procedure:

```sql
create table if not exists integration_key (
  name  text primary key,
  url   text not null,
  token text not null
);

insert into integration_key (name, url, token)
values ('accounting', 'https://accounting.example.com/api/execute/rest-api/<address of the key>', '<key>');
```

The procedure. It sends the invoice in the shape the [REST API of a table](/rest-api#adding-a-record) expects:

```sql
create or replace procedure invoice_send(p_id uuid)
language plpgsql
as $$
declare
  k integration_key%rowtype;
  i invoice%rowtype;
  r http_response;
begin
  select * into k from integration_key where name = 'accounting';
  select * into i from invoice where id = p_id;

  perform http_set_curlopt('CURLOPT_TIMEOUT', '5');

  begin
    r := http((
      'POST',
      k.url,
      array[http_header('Authorization', 'Bearer ' || k.token)],
      'application/json',
      json_build_object('number', i.number, 'date', i.date, 'amount', i.amount)::text
    )::http_request);
  exception when others then
    raise exception 'invoiceSendNoAnswer';
  end;

  if r.status <> 200 then
    raise exception 'invoiceSendRefused';
  end if;

  update invoice set status = 'SENT' where id = p_id;
end;
$$;
```

Add it to the table in the Model under *Procedures*, and put the two keys into the texts of the installation. Keep the call the **last** thing that can go wrong in the procedure: whatever fails after it, the invoice has already gone.

## Telling another system that something happened

A new invoice should reach the accounting program by itself, without anyone pressing anything. A trigger is the obvious place, but a trigger must not call (see [the trap](#the-trap-a-call-cannot-be-taken-back)). The trigger writes a message into an **outbox** instead, and a **job** sends what waits there. A message written in a transaction that is undone disappears together with it, so only what was really saved is ever sent.

The outbox, a table of your own:

```sql
create table if not exists outbox (
  id         bigint generated always as identity primary key,
  target     text not null,
  payload    json not null,
  created    timestamptz not null default now(),
  sent       timestamptz,
  attempts   integer not null default 0,
  last_error text
);
```

The trigger on *Invoices* — *When*: after, *On*: insert:

```sql
create or replace function invoice_to_outbox()
returns trigger
language plpgsql
as $$
begin
  insert into outbox (target, payload)
  values ('accounting',
          json_build_object('number', NEW.number, 'date', NEW.date, 'amount', NEW.amount));
  return null;
end;
$$;
```

The procedure that sends. Each message is tried on its own: one that fails is written down and does not stop the rest.

```sql
create or replace procedure outbox_send()
language plpgsql
as $$
declare
  m outbox%rowtype;
  k integration_key%rowtype;
  r http_response;
begin
  perform http_set_curlopt('CURLOPT_TIMEOUT', '5');

  for m in
    select * from outbox
    where sent is null and attempts < 10
    order by id
    limit 100
    for update skip locked
  loop
    select * into k from integration_key where name = m.target;
    begin
      r := http((
        'POST',
        k.url,
        array[http_header('Authorization', 'Bearer ' || k.token)],
        'application/json',
        m.payload::text
      )::http_request);

      if r.status between 200 and 299 then
        update outbox set sent = now() where id = m.id;
      else
        update outbox
           set attempts = attempts + 1,
               last_error = r.status || ' ' || left(r.content, 500)
         where id = m.id;
      end if;
    exception when others then
      update outbox set attempts = attempts + 1, last_error = sqlerrm where id = m.id;
    end;
  end loop;
end;
$$;
```

It runs as a [job](/reports#jobs-a-report-that-runs-by-itself) of a report of the type **UPDATE query or procedure**, every few minutes:

```sql
call outbox_send()
```

- A message that failed ten times stays in the outbox with its `last_error`, to be looked at. A report over `outbox` shows what is waiting and what failed.
- A message can arrive **twice**: if the run of the job fails after a call went out, the message is not marked as sent and goes again next time. Let the other side recognise a repeat, for example by the number of the invoice.
- `limit 100` keeps one run short, because the transaction of the job is open while it calls.

## Reading from another system in a report

A JSON report can show what another system answers, every time the report is opened:

```sql
select content::json from http_get('https://rates.example.com/today')
```

The page of the report waits while the other system answers.

## Keep in mind

- Call only addresses over `https`: the key travels in the header.
- Anyone who can read the functions of the database can read a key written into one. Keep keys in a table such as `integration_key`, so they are not copied into every function.
- The extension calls from the **server of the database**, not from the server of Formuvia. The addresses have to be reachable from there.
