# Processes

A **process** is the way a record of a table goes after it is entered: who has to approve it, what the database does with it on the way, and who is told. A purchase request, for example, first goes to the manager; if the amount is large it goes on to the director; once it is approved an order is made and the buyers are told, and if it is rejected the person who asked is told instead.

A table can have several processes. You reach them from [Model](/model): ⋯ → **Processes** on a table. A **subtable** can have processes of its own in the same way. They run on one row of the subtable, for example one item of an invoice, not on the whole invoice.

::: info What is in effect today
Processes can be drawn, checked and saved, and a process can be [started on a record](#starting-a-process) of its table. Its steps that are not tasks run at once; a task stops the process there, and its user — or everyone in its group — is told about it. Tasks are found and decided under [My tasks](#tasks), and the way a process went on a record is shown from its row ([Following a process](#following-a-process)).
:::

## The list of processes

The page lists the processes of the table by name, with their start and end procedure. *Add* opens the designer for a new process, *Edit* opens the designer for that one, and ⋯ → *Delete* deletes the process together with all its steps. A process that has already been run on a record cannot be deleted, because the history of that record keeps it. ⋯ → *Webhook* holds the keys that start the process from outside the application ([Starting a process from the outside](#starting-a-process-from-the-outside)).

## The designer

The designer has two parts: the **board**, where the process is drawn from the top down, and the **panel** beside it (under it on a phone), where the box you clicked is set up. Nothing goes to the server until you click **Save** at the top; a dot on the button says there are unsaved changes, and *Back* asks before it lets them go.

![The designer: the board with a process of two tasks, a procedure and a notification on the left, the panel of the chosen task on the right, and under the board the word that the process is complete](/screenshots/en/process-designer.png)

### The start: name, mail server and procedures

The blue box at the top is the process itself. Click it to give the process its **name**, which has to be unique within the table, and its **mail server**, the one the notifications of the process go through. Mail servers are entered under [Administration / Mail servers](/administration#mail-servers); without one the process cannot be saved. If you need them, add also:

- **Start procedure** — a procedure of the database that runs when the process begins
- **End procedure** — one that runs when the process reaches any of its ends

Both are chosen from the procedures that exist in the database; what each of them gets, with examples, is in [Processes in SQL](/developers/processes-sql#procedures). In the same panel, *Add the first step* puts the first box under the start.

### Kinds of steps

Every box under the start is a step, and it is one of three kinds, each with its own color:

- **Task** (blue) — it is accepted or rejected. Under **who decides** choose *One user* and the user, or *A group* and one of the [process user groups](/administration#process-user-groups), when anyone in that group may decide — never both. Choose also the **fields the user may change** while deciding; the other fields of the record stay as they are. A **procedure after the decision** may be chosen as well: it runs once the task is accepted or rejected, before the process goes on, and it gets the identifier of the step, so it can read which decision was made. Only users who are switched on are offered, here and among the recipients of a notification; a step whose user was switched off later keeps them, marked *switched off*, until you choose someone else.
- **Procedure** (violet) — a procedure of the database runs, and the process goes on.
- **Notification** (orange) — either the chosen **recipients** or everyone in a chosen group — one or the other, not both — get a notification with the **subject** and **text** you write, and the process goes on. A field of the record is put into the subject or the text as `#column#`, for example `Invoice #number#`, and a field that picks from a codebook is written as the name chosen in it, not as its identifier; *Insert a field of the record* under the text lists the fields of the table, searched by name or code, and the one picked is written where the cursor stands, in the subject or the text, whichever you typed in last (see [Processes in SQL](/developers/processes-sql#fields-of-the-record-in-a-notification)).

The kind can be changed in the panel at any time. A step turned from a task into something else keeps the steps after it, but they no longer depend on a decision.

Every step needs a name, and no two steps of a process may have the same one; the name field says so as soon as you type a name that is taken. When the same step is to come after another step as well, do not make a second one with the same name: link the one already drawn, as described in [A step after more steps](#a-step-after-more-steps).

### Branches and ends

What comes after a step is set at the bottom of its panel:

- after a **task** there are two branches: **After acceptance** (a green line on the board) and **After rejection** (a red line)
- after any other step there is one: **After this step** (a grey line)

In each branch you either add the next step — *Task*, *Procedure* or *Notification* — or switch on **Ends the process**, which puts a small *End* box on the board. A branch can split into several steps; each of them can have an **entry condition**, so only the steps whose condition holds are entered. The switch is locked while steps follow in that branch: delete them, or take away their arrows, to end the process there.

**Entry condition (SQL)** is a `SELECT` that answers yes or no, for example whether the amount of the invoice is above a limit. It is written in the panel of the step it guards and shown on the line that leads to that step. Left empty, the step is always entered. When no step is left in progress, because every step that follows was skipped, the process ends. How to write it is in [Processes in SQL](/developers/processes-sql#entry-condition).

### A step after more steps

Under *Add the next step* there is also **Or a step already drawn**: the branch then goes on to a step that is already on the board instead of a new one. That step now comes after more steps; it stays one box, with a line from each of them. Only steps that would not close a circle are offered — never the step itself or one that comes before it.

A step that more steps lead to shows how many it waits for, for example **2/3** at its top left. In its panel, **Comes after more steps** lists those steps with the decision they lead by, and sets how many of them have to reach it: **Entered when it is reached from at least N of M**. The step is entered once, as soon as that many have led to it. When a second arrow is added the step waits for all of them; lower the number when one of them is enough, for example *1 of 2* when either of two ways leads to the same notification, or *2 of 3* when two of three approvals are enough.

::: warning A step that may never be entered
A previous step does not surely lead here when it has an entry condition (it may be left out), or when it is a task and its other decision goes on instead of ending the process. When the steps that surely lead here are fewer than the number the step waits for, its mark on the board turns orange and its panel says which steps those are: the step may never be entered, and the process would then end without it. It is only a warning and does not stop saving; lower the number, or let the other decision end the process, when that must not happen.
:::

The button beside a previous step takes its arrow away. The last arrow cannot be taken away: a step must come after something.

### What is still missing

Under the board the designer lists what the server would refuse, all at once: a process without a mail server, a step without a name, a task nobody decides, a notification without recipients, a branch that leads nowhere, a step that waits for more steps than lead to it, or a process that never ends. Click an item to open the step it is about; a step with something missing also carries an orange mark on the board. The process is saved only when the list is empty and says that the process is complete.

### Deleting a step

*Delete step* at the bottom of the panel deletes the step. The steps after it that nothing else leads to are deleted with it, and the designer says how many before doing so; a step that another step still leads to stays, and only loses the arrow from the deleted one. Like every other change in the designer, it is final only after *Save*. A step the process has already passed through on a record cannot be deleted: *Save* says so and nothing is changed.

## Starting a process

A process is started on one record, from the ⋯ menu of its row in the table. A process of a subtable is started the same way on one of its rows: open the subtable from the row above it, and the ⋯ menu of each item holds the processes of the subtable. In that menu every process of the table stands under its name. Starting one asks first, and is offered only to someone who may change the record. The start procedure runs, then the first steps; when they are done, the row is drawn again with what they left behind.

While a process runs on a record, that record cannot be changed or deleted by hand, and its procedures cannot be run — the process alone changes it, through the fields its tasks may change. The same holds for everything under that record, however deep: while a process runs on an invoice, its items cannot be added, changed or deleted either. A process on an item locks that item and what is under it; the invoice can still be changed, but not deleted, because its items would be deleted with it. The same process cannot be started twice on the same record before the first run ends; another process of the table, or the same one on another record, can. A process that is running cannot be changed or deleted in the designer.

### Starting a process from the outside

Another program can start a process on a record without logging in, with a **webhook key** of that process. The keys are in the list of processes, ⋯ → *Webhook* on the row of the process, and they are made, described and taken away the same way as the keys of a job ([Running a job from the outside](/jobs#running-a-job-from-the-outside)), a certificate included ([A certificate with the key](/jobs#a-certificate-with-the-key)).

The address of a process key ends with the **id of the record** the process is started on. The dialog writes `RECORD_ID` in its place, and the caller puts the id there; it is the program that calls which knows the record, because it wrote it or reads it:

```
curl -X POST -H "Authorization: Bearer <key>" https://your-server/api/execute/webhook/processes/<address of the key>/RECORD_ID
```

Started that way, the process goes exactly as when it is started from the row: the start procedure, the first steps, tasks, mails and notifications. The roles of the table are not asked for, because nobody is logged in: whoever holds the key may start the process, on any record of the table. The rules of the start still hold. A record on which the same process is running is refused, and so is an id that is not a record of the table. Changes the process makes are written into the history of the record without a user.

## Tasks

**My tasks** in the menu lists every task waiting for you, the newest first: the tasks given to you by name, the tasks you have taken, and the tasks of your [groups](/administration#process-user-groups) that nobody has taken yet. Each shows the name of the step, whom it is with — **You** when it is yours alone, **Your group** while it waits for someone of the group to take it — the group, and when it arrived. The search above the list looks through the names and the groups; **Refresh** reads the list again.

A click on a task opens it. The page shows the record the task is about, laid out as in its form, and whose the task is:

- A task that is with your group waits for someone to **Take** it. Once you take it, it is with you alone, and the others of the group no longer see it.
- A task that is with you shows, marked with a pen, the fields the task may change, ready to be filled in; the other fields can only be read. A file of the record is downloaded from the task itself, and a PDF is looked at in the application, even without access to the table it belongs to. A task you took from a group can be **given back** to it, after which anyone in the group can take it again; a task given to you by name cannot.

![A task that is on the user: the fields of the record, three of them marked with a pencil, and the Decision under them](/screenshots/en/task.png)

### Deciding a task

Under the record of a task that is with you stands the **Decision**. Write a **Comment** if you like — it stays with this step of the process — and choose one of:

- **Accept** or **Reject** — the marked fields are saved together with the decision, the procedure after the decision runs if the step has one, and the process goes on along the accept or the reject branch; where that branch has no further step, the process ends. Both stay greyed out while a required marked field (marked with *) is empty or a number is not written right, and while a user is chosen under **Forward to** — clear that choice to decide yourself.
- **Forward** — choose the user under **Forward to** first. The task is then with that user alone, who is told about it; nothing typed into the fields is saved and the process does not move on.

Every choice is asked once more before it is done, and afterwards you are back where you opened the task from: the [start page](getting-started.md#the-start-page) when it was opened there, My tasks otherwise. The button at the top of the task leads back the same way.

A task that has ended, or that someone else has taken meanwhile, can no longer be opened.

## Following a process

⋯ → **Processes** on the row of a record (or in the header of its entry dialog) lists every process started on it, the newest first, each with its name, whether it is still **Running** or **Finished**, and when it started and ended. It is offered on every table that has processes, to anyone who may see the table.

A click on a process opens it drawn the way it is drawn in the designer, from the start down. The steps the process has reached have a frame in the color of where they stand — *In progress* (the step it waits on, which slowly pulses), *Accepted*, *Rejected*, *Forwarded*, *Done*, *Skipped* (its entry condition was not met) or *Failed* — and the arrows it went along are drawn in full. An arrow it did not go along stays pale and dashed. The whole process is drawn, so the steps still ahead are there too: a step the process has not reached is pale, with a dashed frame, and so is an end it has not come to. The board scrolls in both directions.

![A process in progress: the first task is accepted, the process waits for the director, and the other steps are pale](/screenshots/en/process-run.png)

Each box says on top where the step stands, and under its name whom a task was with — the user and the group; for a step the process has not reached yet, whom it is given to. A task that was forwarded gets a box for every user it went to, one under the other, joined by an orange *Forwarded* arrow; the steps after the task go on from the last of them.

A click on a step shows beside the board (under it on a phone) when it was entered and left, whom it was with, the comment given with the decision and the error of a step that failed. When the dialog opens, the step the process waits on, or the one that failed, is already chosen.

Closing the dialog brings back the list of processes of the record.
