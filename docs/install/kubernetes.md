# Kubernetes

This way puts Formuvia with its database on a Kubernetes cluster you already have, with one command. You fill in one file with settings, as with [Docker](/install/docker), and the script makes everything else:

| | What it is |
|---|---|
| **Database** | PostgreSQL 18 with a volume of its own. The application reaches it over the service `formuvia-db`; it is not visible from outside. |
| **Application** | Formuvia, server and web client together, with a volume for the files people upload. |
| **Address** | An Ingress on the name you choose, over HTTPS. Whoever comes over `http` is redirected to `https`. |
| **Certificate** | Made by the script with openssl, or your own. |
| **Middlewares** | What Traefik adds on the way: the redirect, security headers and compression. |

The files are in the [`kubernetes`](https://github.com/natasablagojevic88/Formuvia/tree/main/kubernetes) folder of the server repository:

| File | What it is |
|---|---|
| `.env.example` | Every setting, with its default value. Copy it to `.env` and fill it in. |
| `install.sh` | The script that installs everything. |
| `formuvia.yaml` | What the script applies. You do not need to change it. |

## What you need

- A cluster with nodes of the `amd64` type and with **Traefik**, for example k3s, which already has it. For another ingress controller see [below](#another-ingress-controller).
- `kubectl` that reaches the cluster, `envsubst` (package `gettext-base` on Debian and Ubuntu) and `openssl` on the machine you install from.
- A **name** that points to the cluster. It does not have to be public: a name in the DNS of your network will do, or a line in the `hosts` file of every computer, e.g. `192.168.1.50 formuvia.example.com`. An IP address alone will not do, because an Ingress does not accept it.
- A default `StorageClass` (`kubectl get storageclass` shows one marked `default`), or the name of the one you want.

## 1. Fill in the settings

```bash
git clone https://github.com/natasablagojevic88/Formuvia.git
cd Formuvia/kubernetes
cp .env.example .env
```

Open `.env`. Three values must be set:

| Setting | What it is |
|---|---|
| `HOST` | The name Formuvia is opened on, without `https://`, e.g. `formuvia.example.com`. |
| `DB_PASSWORD` | Password of the database user. PostgreSQL creates the user with it on the first start. |
| `ADMIN_PASSWORD` | Password of the first account, `admin`. It is used only once, when the database is still empty. |

Choose your own long passwords and leave the single quotes around them. Do not commit the `.env` file to Git or send it to anyone.

The rest can stay as it is:

| Setting | Default | What it is |
|---|---|---|
| `HTTPS_PORT` | `443` | The port of `https` in the browser. Change it only if people reach the cluster over another port, e.g. `8443`. |
| `APP_PORT` | `8080` | The port of the service `formuvia` inside the cluster. |
| `CERT_FILE`, `KEY_FILE` | empty | Your own certificate and its key. See [The certificate](#the-certificate). |
| `CLIENT_CERT` | `false` | `true` if [webhooks](/jobs) are called with a client certificate. |
| `DB_STORAGE`, `FILES_STORAGE` | `10Gi` | Size of the volumes for the database and for the files. |
| `STORAGE_CLASS` | empty | The `StorageClass` of the volumes; empty is the default one of the cluster. |
| `NAMESPACE` | `formuvia` | The namespace everything goes into. |
| `DB_NAME`, `DB_USER` | `formuvia` | Name of the database and of its user. |
| `APP_IMAGE` | `…/formuvia:latest` | The image of the application. |
| `APP_HOSTNAME` | `formuvia` | RabbitMQ shows the connection as `formuvia@<this name>`. |
| `TZ` | `Europe/Belgrade` | Time zone. The [timetables of jobs](/jobs) follow it. |
| `APP_MEMORY` | `2Gi` | The most memory the application may take. Java uses half of it for its data. |
| `JAVA_OPTS` | empty | Extra options for Java. |

### The certificate

The script makes a certificate with openssl, so Formuvia works over HTTPS on a closed network too, with nothing to order. The connection is encrypted, but nobody vouches for the certificate, so **the browser shows a warning** the first time: choose *Advanced* and continue to the page.

The certificate is good for 825 days. When you run `./install.sh` in the last 30 days, or after you change `HOST`, the script makes a new one.

Programs that call Formuvia, for example its [webhooks](/jobs), refuse such a certificate until they are given it. Save it to a file:

```bash
kubectl -n formuvia get secret formuvia-tls -o 'jsonpath={.data.tls\.crt}' | base64 -d > formuvia.crt
```

With `curl` it is then `curl --cacert formuvia.crt …`.

If you have **your own certificate**, from your company or bought, write the path to it, together with its chain, in `CERT_FILE` and the path to its key in `KEY_FILE`. There is no warning then. When you renew it, run `./install.sh` again.

## 2. Start it

```bash
./install.sh
```

With k3s, when `kubectl` is not set up separately: `sudo KUBECTL="k3s kubectl" ./install.sh`.

The script waits until the database and the application run, and at the end prints the address. The first start takes a few minutes, because the images are downloaded. Open the address, sign in as **`admin`** with the `ADMIN_PASSWORD` you chose, and change the password right away, as described in [Change your password](/getting-started#change-your-password).

To see beforehand what will be applied, run `./install.sh --show`. The passwords are not printed.

After a change in `.env`, run `./install.sh` again.

## What Traefik does

| Middleware | What it does |
|---|---|
| `formuvia-https` | Redirects `http` on port 80 to `https`. |
| `formuvia-headers` | Tells the browser not to guess the types of files, not to show Formuvia inside someone else's page and not to give it the camera, microphone or location, and with your own certificate also to use only `https` from then on. From a request it removes `X-Forwarded-Tls-Client-Cert`, so nobody can forge the certificate of a webhook. |
| `formuvia-compress` | Compresses the answers. |
| `formuvia-no-cache` | Has the browser ask for the page itself every time, so that a new version is seen at once. |
| `formuvia-client-cert` | Only with `CLIENT_CERT='true'`: passes on the certificate of the one calling a webhook. |

With `CLIENT_CERT='true'` a browser that holds a personal certificate asks its user which one to send. They can cancel it and go on.

### Another ingress controller

The script expects Traefik. With another controller, use the files as an example: everything up to the middlewares stays the same, and your Ingress should lead to the service `formuvia`. It has to let files of the size you need through, keep open connections for [notifications](/notifications), and remove the header `X-Forwarded-Tls-Client-Cert` that a caller sent. How to pass on the certificate of a webhook call is in the server README, under [Webhook calls with a certificate](https://github.com/natasablagojevic88/Formuvia#webhook-calls-with-a-certificate).

## Backup

Back up the database and the files, at the same time: a record in the database points to its file in the volume.

```bash
# the database, into formuvia.dump
kubectl -n formuvia exec deploy/formuvia-db -- pg_dump -U formuvia -Fc formuvia > formuvia.dump

# the files, into formuvia-files.tgz
kubectl -n formuvia exec deploy/formuvia -- tar czf - -C /opt/formuvia-files . > formuvia-files.tgz
```

::: danger Deleting the namespace deletes the data
`kubectl delete namespace formuvia` removes the volumes too, and with them every record and every file.
:::

## Updating

Make a [backup](#backup), then:

```bash
kubectl -n formuvia rollout restart deploy/formuvia
kubectl -n formuvia rollout status deploy/formuvia
```

The newest image is downloaded and the application starts again, so it is away for a short while. The database and the files stay, and the new version adds to the database the tables and columns it needs.

## Other settings

All settings of Formuvia are in the server README, under [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure). Any of them can be added in `formuvia.yaml`, under `env` of the application, with the same name:

```yaml
            - name: default.language
              value: sr-Latn-RS
```

## When something does not work

| What happens | Why | What to do |
|---|---|---|
| `Traefik was not found in the cluster` | There is no Traefik, it is older than 2.10, or `kubectl` does not reach the cluster. | Check with `kubectl get nodes` and `kubectl get crd middlewares.traefik.io`. |
| The browser warns that the connection is not private | The certificate was made by the script. | Continue to the page, or set [your own certificate](#the-certificate). |
| The address does not open at all | The name does not point to the cluster. | Check with `ping` and the name, then the DNS or the `hosts` file. |
| A pod stays in `Pending` | The volume was not created, or no node has enough memory. | `kubectl -n formuvia describe pod` says which. |
| The application stays in `Init:0/1` | It waits for the database. | `kubectl -n formuvia logs deploy/formuvia-db`. |
| The application starts over and over | It did not start within five minutes, or it broke. | `kubectl -n formuvia logs deploy/formuvia --previous`. |
| The pod is `OOMKilled` | Too little memory. | Raise `APP_MEMORY`. |
| Notifications appear only after the page is reloaded | The address in the browser is not the one from `HOST` and `HTTPS_PORT`. | Open that address, or correct the settings. |
| `DB_PASSWORD` was changed, and the application cannot reach the database | PostgreSQL takes the password only when its volume is empty. | Change it in the database too: `kubectl -n formuvia exec deploy/formuvia-db -- psql -U formuvia -c "ALTER USER formuvia PASSWORD 'new password'"`, then `kubectl -n formuvia rollout restart deploy/formuvia`. |
| `ADMIN_PASSWORD` was changed, but the old password still works | It is used only when there is no `admin` yet. | Change the password in the application. |
