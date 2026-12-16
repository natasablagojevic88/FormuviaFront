# How Formuvia is built

This part of the guide is for developers: people who write SQL inside Formuvia (queries, functions, procedures, triggers) and people who read or change its code. Users of the application do not need any of it. How to install Formuvia is under [Installation](/install/).

## Three parts

| Part | Repository | Built with |
|---|---|---|
| Web client | [FormuviaFront](https://github.com/natasablagojevic88/FormuviaFront) | Angular 21, Angular Material, Font Awesome, Vitest; this guide (VitePress) lives in its `docs/` |
| Server | [Formuvia](https://github.com/natasablagojevic88/Formuvia) | Java 25, Jersey 4 (JAX-RS), HK2, JSON-B, Quartz, Log4j2; packed as `Formuvia.war` for Tomcat 11 |
| Database | – | PostgreSQL 18 or newer |

There is no Spring and no Hibernate on the server. The server talks to the database over plain JDBC through a small layer of its own.

## The idea: tables are data, not code

Formuvia has no code per business table. A table built in [Model](/model) is a row in Formuvia's own tables. Saving it creates or changes a **real table** in the database, with one column for each field of [Form design](/form-design).

One set of endpoints (`/api/preview/...`) serves every such table. It reads the description of the table, builds the SQL and returns the rows. The web client has one generic list and one generic entry dialog that draw themselves from what the server sends. A new table therefore needs no new code, no build and no deploy.

Where the generic behaviour is not enough, the logic goes into the database: a [function behind a field](/developers/form-sql#a-function-behind-a-field), a [procedure or a trigger](/developers/procedures-triggers), a [step of a process](/developers/processes-sql). The rest of this part describes those places.

## How a request goes

1. A page of the web client calls the server only through the `SendRequest` service. It adds the session cookie and the language (`X-Language`: `en-US`, `sr-Latn-RS` or `sr-RS`). It also sends the calls **one after another**, never at the same time.
2. Jersey hands the call to a controller. The controller checks the role (`@RolesAllowed`) and calls a service.
3. The service reads and writes through `DatabaseService`. One operation (saving a record, starting a process, answering a task) runs in one transaction. An error anywhere in it, including an error raised inside your SQL, rolls back everything the operation did. At the start of the transaction the server sets who is working and from where: `current_setting('app.app_user_id', true)` and `current_setting('app.ip_address', true)` can be read in your SQL.
4. An error comes back as `ErrorDetail` with a message already translated into the language of the request. The web client shows it in a red popup, so pages do not handle errors themselves.

Texts are translated in two places:

- The **server** translates what it sends: names of columns and tables, the menu, values of code lists, error messages. They are in `resources/resource_bundle_*.properties`; an installation can override any of them on the screen [Administration / Translations](/administration#translations), which wins over everything else, or from a folder of its own (see the server README, `resource.bundle.path`).
- The **web client** translates its own buttons, titles and hints (`src/app/i18n/ui-texts.ts`).

A text that is not found is shown as it stands. That is why a key can be used in your SQL as well: see [error messages](/developers/procedures-triggers#an-error-the-user-understands).

## The server

Packages under `rs.formuvia`, one per area:

| Package | What it holds |
|---|---|
| `administration` | users, roles, mail servers |
| `model` | Model, Form design, the generic list and entry dialog, procedures, triggers, import jobs |
| `bpm` | processes: design, running, tasks |
| `report` | report groups, reports, parameters, running, Jasper |
| `quartz` | the scheduler and its jobs (reports, imports, listening to the database) |
| `common` | history, files, notifications, start-up |
| `database` | the data layer: `DatabaseService`, its annotations, the SQL it writes |
| `utils` | `ApiRoute` (every path of the API), `RoleList`, the request filter, `StaticData` |
| `websocket` | live notifications to the web client |

Every area has the same layout: `entity/`, `dto/`, `service/` with `service/impl/`, `controller/`. Classes in `utils/` of an area hold longer pieces of work, usually one class per operation (`UpdateModel`, `ExecuteProcess`).

**The data layer.** An entity class describes a table, using the `jakarta.persistence` annotations as plain markers. A DTO class describes a `SELECT`: a field named along a path, such as `appUserUsername`, becomes a join along the field `appUser` of the entity to the `username` of that user. There are no migrations. At start-up the server compares the entities with the database and creates or changes tables, columns, keys and indexes to match.

**The cache.** Things read on almost every request are kept in memory in `StaticData`: users, roles, models, columns, processes, reports. The tables the cache is built from, and every model table, have a trigger, `table_listen`, that sends `pg_notify('listen_<table>')` on a change. A Quartz job listens and reloads the part that changed. A change made straight in the database, for example by your SQL, therefore reaches the cache as well.

**Start-up**, in order:
1. scan the classes;
2. read `application.properties`;
3. open the pool of connections;
4. create or change the tables;
5. create the admin user and the roles;
6. load the cache;
7. run the scripts in `resources/queries/`;
8. read `menu.xml`;
9. start Quartz.

The API is described by OpenAPI at `/Formuvia/api/openapi.json`, with Swagger UI next to it.

## The web client

Folders under `src/app`:

| Folder | What it holds |
|---|---|
| `layout` | the frame: side menu, header, toasts |
| `main-pages` | sign-in and the home page |
| `administration` | users, roles, process user groups, mail servers |
| `model` | Model, Form design, the process designer, import jobs |
| `model-preview`, `table-page` | the generic list of a model table and its entry dialog |
| `task` | tasks of processes |
| `report`, `report-preview` | reports: setting them up and running them |
| `job`, `notification` | the scheduler's jobs, notifications |
| `shared` | `app-data-table` (the generic server-side list), the history and process panels, dialogs, pickers, `ApiRoute.ts` |
| `services` | `SendRequest`, translation, language, theme, notifications |
| `i18n` | the texts of the interface in the three languages |

The client uses NgModules (not standalone components), lazy-loaded feature modules and signals for state. The list (`app-data-table`) gets its columns, their names, types and lists of values from the server with the rows (`DatabaseTable`). It does not know which table it shows.

## Where to start reading

- One whole feature, end to end: `administration` on both sides (users). It is the pattern the rest follows.
- The data layer: `database/service/impl/SqlQueryWriterServiceImpl.java` (the SQL a DTO turns into).
- Model tables: `model/utils/` on the server (`UpdateModel`, `UpdateColumnModel`, `CreateForm`, `UpdateObject`) and `model-preview/` in the client.
- Processes: `bpm/utils/ExecuteProcess.java` on the server and `shared/process-panel/process-run.ts` in the client.

## Tests

- Server: `mvn test`. The tests need no database, network or running server.
- Web client: `npm test`.
- Guide: `npm run docs:build`. It fails on a broken link.
