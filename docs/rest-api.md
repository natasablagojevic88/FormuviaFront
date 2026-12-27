# Connecting another system (REST API)

Another system — a web shop, a portal, an accounting program, the program of a partner — can work with Formuvia **without anyone logging in**. It does so through a **REST API key**: an address and a secret that you make in Formuvia and hand over to that system.

With a key, another system can:

- **read a report** that returns JSON — for example the open invoices of a partner, or the stock of a warehouse;
- **add, change and delete the records of a table** — for example a shop that sends its orders into the *Orders* table.

This page has two parts. The first is for **the one who makes the keys** in Formuvia. The second is for **the programmer of the other system**, and it can be sent to them as it is.

## How it goes, step by step

1. **You make a key** in Formuvia: on a report or on a table, with a note on who it is for. For a table you also choose what the key may do.
2. **You hand over the call**: the address of the key and the key itself. The *Copy* buttons in the window give the whole call, ready to use.
3. **The other system calls** the address whenever it needs to. Formuvia checks the key and does the work as if a person had done it in the application.
4. **You take the key away** when the system no longer needs it. From that moment its calls are refused; the other keys keep working.

## Making a key

| What the other system needs | Where the key is made | Details |
|---|---|---|
| to read data | ⋯ → *REST API* on a report of the **SELECT query that returns JSON** type | [Reading a JSON report from the outside](/reports#reading-a-json-report-from-the-outside-rest-api) |
| to write data | ⋯ → **REST API** on a table in the Model | [Working with a table from the outside](/model#working-with-a-table-from-the-outside-rest-api) |

The key of a table says **what it may do**: *Add records*, *Change records*, *Delete records*, in any mix, but at least one. Give each system only what it needs: a shop that only sends orders gets a key that may only add. What a key may do can be changed at any time with the switches on the key itself, and the change holds from the next call.

![The REST API keys of a table, with what each key may do and its calls](/screenshots/en/model-rest-api.png)

### What to hand over

- the **call** copied with the button — it holds the address and the key;
- the **codes of the columns** and what is written into them; the copied call already has every column of the table in its body;
- for a key with a certificate, which certificate the system has to call with;
- the link to [For the programmer of the other system](#for-the-programmer-of-the-other-system) below.

### Keeping the keys safe

- **The key is the permission.** The roles of the table or the report are not asked for, because no user is logged in. Whoever holds the key can do everything the key may do.
- **One key for one system.** Write in *What the key is for* who received it. When one system stops, only its key is taken away.
- **Hand the key over the way you would hand over a password**, not in a public channel.
- A key can also carry the **certificate** of the server that calls with it; such a key is let through only when the call comes with that certificate. See [A certificate with the key](/jobs#a-certificate-with-the-key).
- A key does not expire. A key that may have leaked is replaced like this: make a new key, hand it over, and only then delete the old one.
- In the [history](/tables#what-else-a-row-can-do) of a record written through a key, the change has no user, only the address of the computer it came from.

## For the programmer of the other system

### Every call

| | |
|---|---|
| **Address** | `https://your-server/api/execute/rest-api/<address of the key>`, copied from Formuvia as it is |
| **Header** | `Authorization: Bearer <key>` |
| **Header** | `Content-Type: application/json`, whenever the call has a body |
| **Header**, optional | `X-Language: en-US`, `sr-Latn-RS` or `sr-RS` — the language of the error messages; without it, the language set on the server |

- One call does **one thing**: it reads one report, or adds, changes or deletes **one record**.
- The call is made **from a server or a program**, not from JavaScript on a web page. A page in the browser would show the key to everyone who opens it, and Formuvia does not allow calls from the pages of other sites anyway.
- Use `https`. A key travels in the header, and over plain `http` anyone on the way could read it.

### Reading a report

`POST` to the address of the key. The body holds the parameters of the report, by their code; a parameter that is not sent stays empty, and with no parameters at all the body can be left out.

```bash
curl -X POST \
  -H "Authorization: Bearer <key>" \
  -H "Content-Type: application/json" \
  -d '{"date_from":"2026-01-01","date_to":"2026-03-31"}' \
  https://your-server/api/execute/rest-api/<address of the key>
```

The answer is `200` with the JSON the report makes — the same one its page in Formuvia shows. A report key can only read: `PUT` and `DELETE` with it are refused.

The examples below use an *Invoices* table with the code `invoice` and the columns `number`, `date`, `partner` (a link to the *Partners* codebook), `amount`, `paid` and `status`.

### Adding a record

`POST` to the address of the key. The body is the record: the code of each column and its value. The body must **not** have an `id` — Formuvia gives the new record one.

```bash
curl -X POST \
  -H "Authorization: Bearer <key>" \
  -H "Content-Type: application/json" \
  -d '{"number":"2026-001","date":"2026-03-15","partner":"0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b","amount":"1250.00","paid":"false"}' \
  https://your-server/api/execute/rest-api/<address of the key>
```

The answer is `200` with the record as it was saved, with every column of the table. The `id` is there — **keep it**, because the record is changed and deleted by it:

```json
{
  "id": "0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f",
  "number": "2026-001",
  "date": "2026-03-15",
  "partner": "0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b",
  "amount": 1250.00,
  "paid": false,
  "status": null
}
```

A column that is not sent stays empty.

### Changing a record

`PUT` to the same address. The body has the `id` of the record and **only the columns that change**:

```bash
curl -X PUT \
  -H "Authorization: Bearer <key>" \
  -H "Content-Type: application/json" \
  -d '{"id":"0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f","paid":"true"}' \
  https://your-server/api/execute/rest-api/<address of the key>
```

- A column that is **not sent keeps its value**.
- A column sent as **`null` is emptied**: `{"id":"…","status":null}`.
- The answer is `200` with the whole record after the change.

### Deleting a record

`DELETE` to the address of the key with the `id` of the record at its end. There is no body.

```bash
curl -X DELETE \
  -H "Authorization: Bearer <key>" \
  https://your-server/api/execute/rest-api/<address of the key>/0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f
```

The answer is `204`, with nothing in it. Together with the record go the records of its subtables (the items of an invoice) and the files it held. It cannot be undone.

### Records of a subtable

A subtable is a table under another table, such as the items under an invoice. A new record of a subtable names the record it belongs to in `parent`:

```json
{"parent":"0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f","product":"Cable 3 m","quantity":"2","price":"14.50"}
```

The window of the key in Formuvia shows `parent` in the copied call when the table is a subtable. A change does not move a record under another one: `parent` stays what it was.

### How values are written

Values are best sent as **text**, in quotes. Numbers and `true`/`false` without quotes are accepted as well.

| Field in Formuvia | How it is written | Example |
|---|---|---|
| Text | as it is | `"Acme d.o.o."` |
| Whole number | digits, without a decimal part | `"12"` |
| Decimal number | a **dot** before the decimals, no thousands separator | `"1250.00"` |
| Yes / No | `true` or `false` — anything else is saved as **no** | `"true"` |
| Date | year-month-day | `"2026-03-15"` |
| Date and time | date, the letter `T`, time | `"2026-03-15T14:30:00"` |
| Time | hours:minutes, or with seconds | `"14:30"` |
| A field with a list of values | the value itself, as the list holds it | `"draft"` |
| Link to a codebook | the `id` of the record in the codebook, not its name | `"0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b"` |
| File | cannot be filled through the API | — |

::: tip Where does the other system get the id of a codebook record?
From Formuvia itself: make a JSON report that returns the codebook (for example `id`, `code` and `name` of every partner) and give the system a key for that report as well. The system reads it once and finds the `id` it needs by the code.
:::

Good to know:

- **A column written with a wrong code is not reported — it is simply ignored.** Check the answer: the record that comes back shows what was really saved.
- **A record is checked the same way as in the entry form**: required fields and the conditions of the fields. The database refuses what does not fit into it — a text longer than its field, the `id` of a codebook record that does not exist. A record on which a process is still running cannot be changed or deleted, and neither can the subtable records under it; none can be added there either.
- **The default value** is used only for a **required** field that a new record comes without; if its query gives no value, the call is refused. A field that is not required stays empty, and a required field emptied by a change is refused.
- **The value worked out by the database** when a field changes belongs to the entry form: it does not run for a call, so the other system sends that value itself. The triggers in the database do run.
- **A file** cannot be uploaded through the API, because only someone logged in uploads files. When a record is changed, the file it has stays as it is.

### Answers and errors

| Answer | When |
|---|---|
| `200` | a report was read, or a record was added or changed; the body holds the result |
| `204` | a record was deleted |
| `400` | the call is not right; the body says why |
| `401` | the address, the key or the certificate is not right |

An error comes back as JSON with a message in the language of `X-Language`:

```json
{"status": 400, "message": "Required field: Amount"}
```

The usual messages (in English):

| Message | What to do |
|---|---|
| *The call is not allowed: the address, the key or the certificate is not right* (`401`) | check the address and the key; a key with a certificate also needs the certificate and its private key. The message is the same whatever was wrong, on purpose |
| *This key may not do that* | the key does not have that permission; ask the administrator of Formuvia |
| *A new record is added without id; a record is changed with PUT* | `POST` was sent with an `id`; leave it out, or use `PUT` |
| *A record is changed only with its id* | `PUT` was sent without an `id` |
| *The call has no record in its body* | `POST` or `PUT` was sent without a body |
| *The requested record does not exist* | no record has that `id` in this table |
| *Required field: …* | a required field was not sent, or was sent empty |
| *The record cannot be changed while a process is running on it or on a record above it* (for deleting, also *or on a record below it*) | wait for the process to finish |
| *The number must be a whole number within the allowed range* | a whole-number field got a decimal or too big a number |

A value written in a wrong format (a date as `15.03.2026`, a number with a comma) is also refused with `400`, with the message the server gives for it. Nothing is saved from a refused call.

## Common questions

**Can the other system read the records of a table?**
Not with the key of a table — it only writes. To read, make a JSON report over that table and a key for it.

**Can several records be sent in one call?**
No. Every call is one record; for ten records there are ten calls.

**What if two systems change the same record?**
The later call wins: the record keeps what came last.

**How do I see what a system did?**
In the [history](/tables#what-else-a-row-can-do) of each record: the changes made through a key have no user, only the address of the computer that called.

**Can a procedure in the database call this API?**
Yes, with the `http` extension of PostgreSQL — for example to send an invoice into another Formuvia. See [Calling another system from SQL](/developers/http-from-sql).

**The system got a `401` and the key is right.**
Check that the address is the whole one, copied from Formuvia, that the key has not been deleted, and, for a key with a certificate, that the call comes over `https` with that certificate.
