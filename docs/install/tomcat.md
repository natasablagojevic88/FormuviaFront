# Tomcat

Use this way when you want Formuvia on your own Tomcat and PostgreSQL, without containers. You download one file, `Formuvia.war`, which holds both the server and the web client. There is nothing to build.

The commands are for Linux with systemd. For Windows, see [the differences](#windows).

## What you need

| | Version |
|---|---|
| **Java** | 25 |
| **Tomcat** | 11 |
| **PostgreSQL** | 18 or newer |

On this page Java is in `/opt/jdk-25` and Tomcat in `/opt/tomcat`. If yours are elsewhere, change the paths.

## 1. Create the database

Run as the PostgreSQL administrator (`sudo -u postgres psql`), with a password of your own:

```sql
CREATE USER formuvia WITH PASSWORD 'your-database-password';
CREATE DATABASE formuvia OWNER formuvia;
```

Leave the database empty. Formuvia creates its tables on the first start.

## 2. Prepare the user and the folders

Tomcat should not run as `root`. Make a user for it, and folders for the settings, the uploaded files and the log:

```bash
sudo useradd --system --home-dir /opt/tomcat --shell /usr/sbin/nologin tomcat
sudo chown -R tomcat:tomcat /opt/tomcat

sudo install -d -o root   -g tomcat -m 750 /etc/formuvia
sudo install -d -o tomcat -g tomcat -m 750 /var/lib/formuvia /var/log/formuvia
```

## 3. Write the settings

The settings of your installation go in a file of their own, outside the WAR, so a new version never overwrites them. Create `/etc/formuvia/formuvia.properties`:

```properties
database.url=jdbc:postgresql://localhost:5432/formuvia
database.username=formuvia
database.password=your-database-password

# password of the first account, admin
admin.default.password=your-admin-password

# folder for the files people upload
files.path=/var/lib/formuvia

# the address in the browser, without /Formuvia and without a slash at the end
cors.url=http://localhost:8080

# true once Formuvia is opened over HTTPS
cookie.secure=false

# nobody sends the certificate of a webhook call in a header here
webhook.cert.header=
```

The file holds passwords, so only Tomcat may read it:

```bash
sudo chown root:tomcat /etc/formuvia/formuvia.properties
sudo chmod 640 /etc/formuvia/formuvia.properties
```

::: tip A backslash in a password
In this file `\` has a special meaning. If a password contains it, write it twice: `\\`.
:::

Write only what differs from the defaults. All settings are listed in the server README, under [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure).

## 4. Tell Tomcat where the settings are

Create `/opt/tomcat/bin/setenv.sh`. Tomcat does not come with this file, but reads it on every start if it exists:

```sh
export JAVA_HOME=/opt/jdk-25
export CATALINA_OPTS="$CATALINA_OPTS -Dcustom.properties.path=/etc/formuvia/formuvia.properties -Dlog.path=/var/log/formuvia/formuvia.log"
```

Options for Java go here too, for example `-Xmx1g` for more memory.

## 5. Add the WAR

Download `Formuvia.war` from the [latest release](https://github.com/natasablagojevic88/Formuvia/releases/latest), where it is under *Assets*, and put it in the `webapps` folder:

```bash
sudo install -o tomcat -g tomcat -m 640 Formuvia.war /opt/tomcat/webapps/Formuvia.war
```

The name of the file decides the address:

| File in `webapps` | Address |
|---|---|
| `Formuvia.war` | `http://localhost:8080/Formuvia/` |
| `ROOT.war` | `http://localhost:8080/` |

For the second one, first delete the `webapps/ROOT` folder that comes with Tomcat.

## 6. Start it

To have Tomcat start together with the machine, create `/etc/systemd/system/tomcat.service`:

```ini
[Unit]
Description=Tomcat with Formuvia
After=network.target postgresql.service

[Service]
User=tomcat
Group=tomcat
ExecStart=/opt/tomcat/bin/catalina.sh run
SuccessExitStatus=143
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tomcat
sudo journalctl -u tomcat -f
```

When the log says `Server startup in ... milliseconds`, open `http://localhost:8080/Formuvia/`. Sign in as **`admin`**, with the password from `admin.default.password`, and change it right away, as described in [Change your password](/getting-started#change-your-password).

## HTTPS

For real use, put Formuvia behind a proxy that does HTTPS. An example for nginx:

```nginx
server {
    listen 443 ssl;
    server_name formuvia.example.com;

    ssl_certificate     /etc/ssl/formuvia/fullchain.pem;
    ssl_certificate_key /etc/ssl/formuvia/privkey.pem;

    # the largest file people may upload
    client_max_body_size 100m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;

        # nobody may forge the certificate of a webhook call
        proxy_set_header X-Forwarded-Tls-Client-Cert "";

        # notifications arrive over a connection that stays open
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 1h;
    }
}
```

Then change two settings in `/etc/formuvia/formuvia.properties` and restart Tomcat (`sudo systemctl restart tomcat`):

```properties
cors.url=https://formuvia.example.com
cookie.secure=true
```

The address is then `https://formuvia.example.com/Formuvia/`. Close port `8080` to the outside, so that nobody goes around the proxy.

## Backup

Back up the database and the files, at the same time: a record in the database points to its file in the folder.

```bash
sudo -u postgres pg_dump -Fc formuvia > formuvia.dump
sudo tar czf formuvia-files.tgz -C /var/lib/formuvia .
```

Keep a copy of `/etc/formuvia/formuvia.properties` too, in a safe place.

## Updating

Make a [backup](#backup), download the new `Formuvia.war`, and replace the old one while Tomcat is stopped:

```bash
sudo systemctl stop tomcat
sudo rm -rf /opt/tomcat/webapps/Formuvia /opt/tomcat/webapps/Formuvia.war
sudo install -o tomcat -g tomcat -m 640 Formuvia.war /opt/tomcat/webapps/Formuvia.war
sudo systemctl start tomcat
```

The settings, the database and the files stay. On its start the new version adds to the database the tables and columns it needs.

## Windows

The steps are the same, with these differences:

- Instead of `setenv.sh`, create `bin\setenv.bat`:

  ```bat
  set "JAVA_HOME=C:\Java\jdk-25"
  set "CATALINA_OPTS=%CATALINA_OPTS% -Dcustom.properties.path=C:/formuvia/formuvia.properties -Dlog.path=C:/formuvia/formuvia.log"
  ```

- In `formuvia.properties` write paths with `/`: `files.path=C:/formuvia/files`.
- When Tomcat runs as a Windows service, it does not read `setenv.bat`. Add the two `-D` options in the program *Configure Tomcat*, on the *Java* tab, under *Java Options*, each in its own line.

## When something does not work

| What happens | Why | What to do |
|---|---|---|
| The page answers `404`, although Tomcat runs | Formuvia did not start. | Read the first error in `/var/log/formuvia/formuvia.log` or in `journalctl -u tomcat`. |
| `password authentication failed` in the log, although the password in the file is right | The file is not read: the path in `setenv.sh` is wrong, or Tomcat may not read the file. A file that does not exist is skipped without an error. | Check with `sudo -u tomcat cat /etc/formuvia/formuvia.properties`. |
| `UnsupportedClassVersionError` in the log | Tomcat runs on an older Java. | Set `JAVA_HOME` in `setenv.sh` to Java 25. |
| Signing in seems to work, but you are back on the sign-in page at once | `cookie.secure=true` while Formuvia is opened over `http`. | Set `cookie.secure=false`, or open it over HTTPS. |
| Notifications appear only after the page is reloaded | `cors.url` is not the address in the browser, or the proxy does not pass on the open connection. | Set `cors.url` to exactly that address, without `/Formuvia`. In nginx check the `Upgrade` and `Connection` lines. |
| A larger file cannot be uploaded, the proxy answers `413` | The limit of the proxy. | Raise `client_max_body_size`. |
| `admin.default.password` was changed, but the old password still works | It is used only when there is no `admin` yet. | Change the password in the application. |
