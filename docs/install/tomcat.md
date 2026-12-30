# Tomcat

Download `Formuvia.war`, unpack it into Tomcat, write in the database password and start. It holds both the server and the web client.

You need **Java 25**, **Tomcat 11** and **PostgreSQL 18** or newer.

## 1. Create an empty database

```sql
CREATE USER formuvia WITH PASSWORD 'your-database-password';
CREATE DATABASE formuvia OWNER formuvia;
```

Formuvia creates its tables by itself, on the first start.

## 2. Unpack the WAR

Download `Formuvia.war` from the [latest release on GitHub](https://github.com/natasablagojevic88/Formuvia/releases/latest) (under *Assets*) and unpack it into the folder `webapps/Formuvia` of your Tomcat:

```bash
unzip Formuvia.war -d /opt/tomcat/webapps/Formuvia
```

A WAR is an ordinary zip, so on Windows you can change its extension to `.zip` and unpack it with a right click. Do not put the file `Formuvia.war` itself into `webapps`.

## 3. Change the settings

Open `webapps/Formuvia/WEB-INF/classes/application.properties` and change these lines:

```properties
database.url=jdbc:postgresql://localhost:5432/formuvia
database.username=formuvia
database.password=your-database-password

# password of the first account, admin
admin.default.password=your-admin-password

# the address in the browser, without /Formuvia at the end
cors.url=http://localhost:8080

# true only if it is opened over https
cookie.secure=false
```

The rest can stay as it is.

## 4. Start Tomcat

```bash
/opt/tomcat/bin/startup.sh
```

On Windows it is `bin\startup.bat`. Open `http://localhost:8080/Formuvia/` and sign in as **`admin`**, with the password from `admin.default.password`. That is all.

## Settings in a file of your own

A new version brings its own `application.properties`. To avoid writing everything in again each time, you can keep the lines from step 3 in a file of your own outside Tomcat, e.g. `/etc/formuvia/formuvia.properties`. In `application.properties` you then change only one line:

```properties
custom.properties.path=/etc/formuvia/formuvia.properties
```

The values in your file win. On Windows write the path with `/`: `C:/formuvia/formuvia.properties`.

## A new version

1. Save a copy of the database and of the folder with the uploaded files (`files.path`, by default `.formuvia-files` in the home folder of the user who runs Tomcat).
2. Stop Tomcat and delete the folder `webapps/Formuvia`.
3. Unpack the new WAR and write in the settings again, or only `custom.properties.path`.
4. Start Tomcat. Formuvia adds new tables and columns by itself.

## More

::: details HTTPS with nginx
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

In the settings write `cors.url=https://formuvia.example.com` and `cookie.secure=true`, then restart Tomcat. Close port `8080` to the outside.
:::

::: details An address without /Formuvia
Delete the folder `webapps/ROOT` that comes with Tomcat and unpack the WAR into `webapps/ROOT`. Formuvia is then at `http://localhost:8080/`.
:::

::: details Webhooks with a certificate
If you use them and there is no proxy in front of Tomcat, leave `webhook.cert.header=` empty in the settings. Otherwise someone could send another person's certificate in a header. More in the server README, under [Webhook calls with a certificate](https://github.com/natasablagojevic88/Formuvia#webhook-calls-with-a-certificate).
:::

All settings are listed in the server README, under [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure).

## When something does not work

The error is in the file `.logs/formuvia.log`, in the home folder of the user who runs Tomcat.

| What happens | What to do |
|---|---|
| The page answers `404` | Formuvia did not start. Look at the first error in the log. |
| `password authentication failed` | Check `database.password`. If the password contains `\`, write it twice: `\\`. If you use a file of your own, check the path to it too. |
| `UnsupportedClassVersionError` | Tomcat runs on an older Java. Set `JAVA_HOME` to Java 25. |
| After signing in you are back on the sign-in page | You open it over `http` while `cookie.secure` is `true`. Set it to `false`. |
| Notifications appear only after the page is reloaded | `cors.url` is not the same address as in the browser. |
