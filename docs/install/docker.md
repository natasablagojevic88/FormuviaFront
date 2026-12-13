# Docker

The quickest way to run Formuvia is Docker. Two containers do all the work:

- **`db`**: PostgreSQL 18, the database where Formuvia keeps everything: your tables, users, reports and jobs.
- **`app`**: Formuvia itself, the server and the web client together in one image (`harbor.formuvia.net/formuvia/formuvia`).

They run on a network of their own. The data stays in two Docker volumes, so you can stop, update or recreate the containers without losing anything.

The files for this are in the [`docker`](https://github.com/natasablagojevic88/Formuvia/tree/main/docker) folder of the server repository:

| File | What it is |
|---|---|
| `docker-compose.yml` | The two containers, the network and the volumes. You do not need to change it. |
| `.env.example` | Every setting, with its default value. Copy it to `.env` and fill it in. |

## What you need

- A machine with **Docker** and **Docker Compose** (`docker compose version` answers), or **Portainer**.
- A free port on that machine for the application; `8080` by default.

## 1. Fill in the settings

Copy `.env.example` to `.env`, next to `docker-compose.yml`, and open it:

```bash
cp .env.example .env
```

Two values have no default and must be set. Without them the stack does not start:

| Setting | What it is |
|---|---|
| `DB_PASSWORD` | Password of the database user. PostgreSQL creates the user with it on the first start. |
| `ADMIN_PASSWORD` | Password of the first account, `admin`. It is used only once, when the database is still empty. |

Choose your own long passwords. The `.env` file holds them, so do not commit it to Git or send it to anyone.

The rest can stay as it is for a first try:

| Setting | Default | What it is |
|---|---|---|
| `APP_PORT` | `8080` | Port on the machine where the application opens. |
| `CORS_URL` | `http://localhost:8080` | The address people type into the browser to open Formuvia. See [The address of the application](#the-address-of-the-application). |
| `COOKIE_SECURE` | `false` | `true` only when Formuvia is reached over HTTPS. See [HTTPS](#https). |
| `DB_NAME` | `formuvia` | Name of the database. |
| `DB_USER` | `formuvia` | Database user Formuvia signs in as. |
| `TZ` | `Europe/Belgrade` | Time zone of the database and of the application. The [timetables of jobs](/jobs) follow it. |
| `POSTGRES_VOLUME` | `formuvia_postgres_data` | Docker volume for the database. |
| `FILES_VOLUME` | `formuvia_files` | Docker volume for the files people upload. |
| `NETWORK_SUBNET` | `172.30.0.0/24` | The network of the two containers. Change it only if this range is already used on the machine. |
| `APP_HOSTNAME` | `formuvia` | Name of the application container. RabbitMQ shows its connection as `formuvia@<this name>`. |
| `JAVA_OPTS` | empty | Extra options for Java, e.g. `-Xmx1g` for more memory. |

## 2. Start it

```bash
docker compose up -d
```

The database starts first. The application waits until the database answers, and only then starts. On its first start Formuvia creates its tables in the database and the account `admin`, which takes a few seconds. You can follow it:

```bash
docker compose logs -f app
```

When the log stops moving, open `http://localhost:8080/` (or the address of the machine, with `APP_PORT`). Sign in as **`admin`**, with the `ADMIN_PASSWORD` you chose, and change the password right away, as described in [Change your password](/getting-started#change-your-password).

## With Portainer

1. **Stacks → Add stack**, give it a name, e.g. `formuvia`.
2. In the **Web editor**, paste the contents of `docker-compose.yml`.
3. Under **Environment variables**, add at least `DB_PASSWORD` and `ADMIN_PASSWORD`, plus any other setting you want to change. Or load your `.env` with **Load variables from .env file**.
4. **Deploy the stack.**

The volumes then appear under **Volumes**, and the network under **Networks**.

## The address of the application

`CORS_URL` must be **exactly** the address in the browser's address bar: the same scheme, host and port, without a slash at the end. For example `http://192.168.1.20:8080` or `https://formuvia.example.com`.

If it is not, signing in still works, but [notifications](/notifications) no longer arrive while the page is open: the server refuses the live connection from any other address. If Formuvia is opened from two addresses, only the one in `CORS_URL` gets them.

## HTTPS

The stack itself serves plain `http`. That is why `COOKIE_SECURE` is `false` by default: a browser does not keep a cookie marked secure over `http`, so with `true` signing in would not hold.

For real use, put Formuvia behind a proxy that does HTTPS (nginx, Traefik, Caddy...), point the proxy at `APP_PORT`, and then set:

```bash
COOKIE_SECURE=true
CORS_URL=https://formuvia.example.com
```

Apply a change to `.env` with:

```bash
docker compose up -d
```

## Where the data is

| Docker volume | What is in it |
|---|---|
| `formuvia_postgres_data` | The database. |
| `formuvia_files` | The files people upload into the fields of tables. |

`docker compose down` stops and removes the containers but **keeps the volumes**. Starting again finds everything where it was. Only `docker compose down -v` or `docker volume rm` deletes them, and with them every record and every file.

### Backup

```bash
# the database, into formuvia.dump
docker compose exec db pg_dump -U formuvia -Fc formuvia > formuvia.dump

# the files, into formuvia-files.tgz
docker run --rm -v formuvia_files:/data -v "$PWD":/backup alpine \
  tar czf /backup/formuvia-files.tgz -C /data .
```

Back up both, at the same time: a record in the database points to its file in the volume.

### Restoring

Into a freshly started, empty stack:

```bash
# the application must not use the database meanwhile
docker compose stop app

docker compose exec -T db pg_restore -U formuvia -d formuvia --clean --if-exists < formuvia.dump
docker run --rm -v formuvia_files:/data -v "$PWD":/backup alpine \
  tar xzf /backup/formuvia-files.tgz -C /data

docker compose start app
```

## Updating

```bash
docker compose pull app
docker compose up -d app
```

Only the application container is replaced. The database and the files stay, and on its start the new version adds to the database the tables and columns it needs.

## Other settings

Formuvia has more settings than `.env` lists: the default language, the formats of dates in Excel and CSV, how often some jobs run, and so on. All of them are listed in the server README, under [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure). Any of them can be set as an environment variable with the same name as the setting. Add it under `environment:` of `app` in `docker-compose.yml`, for example:

```yaml
    environment:
      default.language: sr-Latn-RS
```

## When something does not work

| What happens | Why | What to do |
|---|---|---|
| `docker compose up` stops with `set DB_PASSWORD` or `set ADMIN_PASSWORD` | That setting is empty. | Fill it in, in `.env`. |
| Signing in seems to work, but you are back on the sign-in page at once | `COOKIE_SECURE=true` while Formuvia is opened over `http`. | Set `COOKIE_SECURE=false`, or open it over HTTPS. |
| Notifications appear only after the page is reloaded | `CORS_URL` is not the address in the browser. | Set it to exactly that address. |
| `Pool overlaps with other one on this address space` | The range `172.30.0.0/24` is already used on the machine. | Choose another `NETWORK_SUBNET`, e.g. `172.31.0.0/24`. |
| The application cannot sign in to the database after `DB_PASSWORD` was changed | PostgreSQL takes the password only when its volume is empty. | Change it in the database too: `docker compose exec db psql -U formuvia -c "ALTER USER formuvia PASSWORD 'new password'"`. |
| `ADMIN_PASSWORD` was changed, but the old password still works | It is used only when there is no `admin` yet. | Change the password in the application, under [Change your password](/getting-started#change-your-password). |
| Jobs run an hour or two off | The time zone is not yours. | Set `TZ`, e.g. `Europe/Belgrade`. |
