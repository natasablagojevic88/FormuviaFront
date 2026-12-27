# Jobs

**Jobs** is the one place where everything that Formuvia runs by itself stands together. It is reached from the menu, under *Jobs*, and it needs no role of its own: every user gets the jobs that are tied to a role they have, and a job without a role is shown to an administrator alone.

A job itself is entered with the report it belongs to — in *Administration / Reports*, in the row menu of a report, under *Jobs* ([Reports](/reports#jobs-a-report-that-runs-by-itself) says what the form asks for). A job that imports files into a table is entered with that table, in *Administration / Model*, under ⋯ → *Import from a folder* ([Model](/model#import-from-a-folder)). This page is the other side of that: what the scheduler made of those jobs and how they have been faring.

## What the list shows

One row is one job of the scheduler, with everything about it read at the moment the page was opened:

| | |
|---|---|
| **Name** | the name the job stands under in the scheduler |
| **On** | *Yes* while the job has its place in the timetable; *No* for a job that was switched off |
| **Last run** | when the last run of the job started: by the timetable, by hand or through a webhook |
| **Next run** | when it takes it over again, by the timetable of the job |
| **Outcome** | how that run ended: *Went through*, *Failed*, or *Running* while it is still working |
| **Finished** | when that last run was over |

*Last run*, *Outcome* and *Finished* are read from the runs written down for the job, so they stay after the job is saved again and after the server is restarted. A job that has never run yet says so instead of an outcome. A job that was switched off keeps its last run, its outcome and when it finished, and only *Next run* is empty: switching a job off takes it out of the timetable, and the next run is read from the timetable.

The whole list comes at once, without pages: the jobs of an application are counted in tens, not in thousands. *Refresh* in the header reads them all again, which is the way to see how a job that has just been running ended.

![The Jobs page with the search field and the buttons of each row](/screenshots/en/jobs.png)

## Finding a job

The field above the list searches by **name**, and it searches while it is typed. It looks into the list that is already on the screen, so nothing is asked of the server and the x gives the whole list back.

## Running a job now

The ▶ button on the row asks first — a job is run for real, and a mail that has gone out cannot be called back — and then hands the job over to the scheduler right away. It is the same run as the one the timetable would have started — the same mail, the same file, the same work over the data — only it does not wait for its time. An import job takes the files that are waiting in its folder at that moment. The timetable itself is not moved: *Next run* stays where it was, and the run by hand shows in *Last run*, *Outcome* and *Finished* like any other.

The button only says that the job was taken over, not that it is done: the run goes on by itself, and it can take as long as the report takes. The row is read again the moment the job is handed over, so a run that has not finished yet stands there as *Running*; ⟳ on the row, or *Refresh* in the header, shows how it ended.

Running a job by hand is written down like any other run, so it stands in *Outcome* and it reaches the address for errors the job carries if it does not go through.

## When a job does not go through

A run that failed carries the error with it, and a ⚠ beside the outcome opens it: the message first, and under it the trace the server wrote down. That is the same text the job sends to its *Address for errors*, so nothing is lost by not having set one.

For a job that sends mail, *Went through* means that the report was made and Formuvia tried to send it. When the mail server does not take the mail, the run still stands as *Went through*, and the reason is written in the `mail_log` table of the database and in the log of the application.

## Every run of a job

The list carries the **last** run of a job; the ones before it are opened with 🕘 on the row. The runs stand there newest first, one row each:

| | |
|---|---|
| **Started** | when the scheduler took the job over |
| **Finished** | when the run was over; a run that is still going has nothing here |
| **Outcome** | *Went through*, *Failed*, or *Running* |
| **Error** | what a run that failed broke on; a run that went through has nothing here |

It is the usual table of the application, so the runs are sorted by any column, searched through *Advanced search* (by outcome, or by the day the run started), read page by page and taken out into Excel. A run started by hand with ▶ is written down the same way as one the timetable started, so the two stand side by side here.

## Changing a job

✎ on the row opens the form of the job, the same one the report screen opens. It is there only for a job that still belongs to a report, and only for a user who may reach *Administration / Reports* — a job is changed where it was entered, and that screen belongs to the administrator. An import job opens in its own, shorter form, for a user who may reach *Administration / Model*.

What is changed — the timetable among it — takes effect at once: the row is read again after saving, so the new *Next run* is on the screen without loading the whole list.

::: tip
A job without a report or a table behind it cannot be run from here, and it cannot be changed: a job works over one of the two, and there is none. What stands written down about its earlier runs stays and is read with 🕘.
:::

## Running a job from the outside

🔗 on the row opens the **webhook keys** of the job: with such a key another program runs this job whenever it needs to, without logging in. The button stands beside ✎, for the same user and for a job that still belongs to a report or a table.

How the call is made is written in the dialog, and it is the same for every key of the job:

| | |
|---|---|
| **Request** | `POST` |
| **Header** | `Authorization: Bearer <key>` |
| **Body** | none; the job needs nothing from the caller |

*Create the key*, in the frame *Making a key*, makes one, and every key gets an **address of its own**: taking one key away leaves the others working. Beside the key stands a note of what it is for — who it was given to — and that note is only written down here, the caller never sees it. The address and the key are copied with the button beside them, and *Copy the whole call* gives the line for the terminal:

```
curl -X POST -H "Authorization: Bearer <key>" https://your-server/api/execute/webhook/<address of the key>
```

The job then does the same thing it does when the scheduler runs it, and the run is written down among the runs of the job, so it is read with 🕘 like any other. The answer comes back when the job is over, not when it is taken over.

::: warning
A key runs the job even when the job is switched **off**: *On* holds only for the timetable. A job that must not run at all is left without keys.
:::

A key is kept as it was made and is read here at any time, so hand it over only to the one it was made for. *Delete* takes it away, and from that moment a call with it does nothing.

### A certificate with the key

A key can carry the **certificate of the server that calls** with it. The certificate belongs to that one key, not to the job: every key of a job has its own certificate or none. While the key is being made, turn on *Uses a certificate* in the frame *Making a key* and choose the file of the certificate: `.crt`, `.cer` or `.pem`, as text (with the `BEGIN CERTIFICATE` line) or binary. The key is not made until the file is chosen. The server reads the certificate as it is uploaded and refuses:

- a file that is not one certificate, or holds more than one;
- a certificate that is not valid today, because it has expired or is not valid yet;
- a **private key** sent by mistake. Only the certificate is uploaded: the private key never leaves the server it belongs to.

A key with a certificate is marked *Certificate*, and under its key stands the **SHA-256 fingerprint** of the certificate, written the way browsers and `openssl x509 -fingerprint -sha256` show it, so the one who holds the certificate can check that it is theirs. *Replace the certificate* puts another one in its place, *Add a certificate* gives one to a key that has none, and *Stop using the certificate* leaves the key without it. The key itself and its address stay the same in all three.

For a key with a certificate, *Copy the whole call* also names the two files the caller sends the request with: its certificate and its private key. Formuvia does not have the private key, so both stand as names, and the caller puts the paths of their own files in their place:

```
curl -X POST --cert certificate.crt --key private-key.key -H "Authorization: Bearer <key>" https://your-server/api/execute/webhook/<address of the key>
```

A certificate travels only with a call over `https`. Over plain `http`, curl sends no certificate at all.

Which calls go through:

| The key | The call | What happens |
|---|---|---|
| without a certificate | without a certificate, or with any | the job runs; a certificate sent along is not looked at |
| with a certificate | with that certificate and its private key | the job runs |
| with a certificate | without a certificate, with another one, or with one that is no longer valid | refused |

A refused call gets the answer `401` with the message *The call is not allowed: the address, the key or the certificate of the webhook is not right*. The message is the same whatever was wrong, so the one who tries keys does not learn which part they got right. A refused call runs nothing and is not written down among the runs of the job.

![Making a key with its own certificate](/screenshots/en/webhook-keys.png)

![A key with a certificate, beside one without](/screenshots/en/webhook-key-certificate.png)
