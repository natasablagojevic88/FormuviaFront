# Tomcat

Ovaj način je za vas ako Formuviju želite na svom Tomcat-u i PostgreSQL-u, bez kontejnera. Preuzimate jedan fajl, `Formuvia.war`, u kom su i server i web klijent. Ništa ne morate sami da pravite iz koda.

Komande su za Linux sa systemd-om. Za Windows pogledajte [razlike](#windows).

## Šta vam treba

| | Verzija |
|---|---|
| **Java** | 25 |
| **Tomcat** | 11 |
| **PostgreSQL** | 18 ili noviji |

Na ovoj strani je Java u `/opt/jdk-25`, a Tomcat u `/opt/tomcat`. Ako su kod vas na drugom mestu, promenite putanje.

## 1. Napravite bazu

Pokrenite kao administrator PostgreSQL-a (`sudo -u postgres psql`), sa svojom lozinkom:

```sql
CREATE USER formuvia WITH PASSWORD 'lozinka-baze';
CREATE DATABASE formuvia OWNER formuvia;
```

Bazu ostavite praznu. Formuvia pri prvom startu sama pravi svoje tabele.

## 2. Pripremite korisnika i foldere

Tomcat ne treba da radi kao `root`. Napravite mu korisnika, i foldere za podešavanja, otpremljene fajlove i log:

```bash
sudo useradd --system --home-dir /opt/tomcat --shell /usr/sbin/nologin tomcat
sudo chown -R tomcat:tomcat /opt/tomcat

sudo install -d -o root   -g tomcat -m 750 /etc/formuvia
sudo install -d -o tomcat -g tomcat -m 750 /var/lib/formuvia /var/log/formuvia
```

## 3. Upišite podešavanja

Podešavanja vaše instalacije idu u poseban fajl, van WAR-a, pa ih nova verzija nikad ne prepiše. Napravite `/etc/formuvia/formuvia.properties`:

```properties
database.url=jdbc:postgresql://localhost:5432/formuvia
database.username=formuvia
database.password=lozinka-baze

# lozinka prvog naloga, admin
admin.default.password=lozinka-admina

# folder za fajlove koje korisnici otpreme
files.path=/var/lib/formuvia

# adresa iz pregledaca, bez /Formuvia i bez kose crte na kraju
cors.url=http://localhost:8080

# true kad se Formuvia otvara preko HTTPS-a
cookie.secure=false

# ovde niko ne salje sertifikat za webhook u header-u
webhook.cert.header=
```

U fajlu su lozinke, pa sme da ga čita samo Tomcat:

```bash
sudo chown root:tomcat /etc/formuvia/formuvia.properties
sudo chmod 640 /etc/formuvia/formuvia.properties
```

::: tip Obrnuta kosa crta u lozinki
U ovom fajlu `\` ima posebno značenje. Ako je ima u lozinki, napišite je dvaput: `\\`.
:::

Upišite samo ono što se razlikuje od podrazumevanog. Sva podešavanja su u README-u servera, u odeljku [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure) (na engleskom).

## 4. Recite Tomcat-u gde su podešavanja

Napravite `/opt/tomcat/bin/setenv.sh`. Tomcat ne dolazi sa ovim fajlom, ali ga čita pri svakom startu ako postoji:

```sh
export JAVA_HOME=/opt/jdk-25
export CATALINA_OPTS="$CATALINA_OPTS -Dcustom.properties.path=/etc/formuvia/formuvia.properties -Dlog.path=/var/log/formuvia/formuvia.log"
```

Ovde idu i opcije za Javu, na primer `-Xmx1g` za više memorije.

## 5. Dodajte WAR

Preuzmite `Formuvia.war` iz [poslednje verzije na GitHub-u](https://github.com/natasablagojevic88/Formuvia/releases/latest), gde je pod *Assets*, i stavite ga u folder `webapps`:

```bash
sudo install -o tomcat -g tomcat -m 640 Formuvia.war /opt/tomcat/webapps/Formuvia.war
```

Naziv fajla određuje adresu:

| Fajl u `webapps` | Adresa |
|---|---|
| `Formuvia.war` | `http://localhost:8080/Formuvia/` |
| `ROOT.war` | `http://localhost:8080/` |

Za drugi slučaj prvo obrišite folder `webapps/ROOT` koji dolazi sa Tomcat-om.

## 6. Pokrenite

Da bi Tomcat kretao zajedno sa mašinom, napravite `/etc/systemd/system/tomcat.service`:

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

Kad u logu piše `Server startup in ... milliseconds`, otvorite `http://localhost:8080/Formuvia/`. Prijavite se kao **`admin`**, sa lozinkom iz `admin.default.password`, i odmah je promenite, kako je opisano u [Promena sopstvene lozinke](/sr/getting-started#promena-sopstvene-lozinke).

## HTTPS

Za pravu upotrebu stavite Formuviju iza proxy-ja koji radi HTTPS. Primer za nginx:

```nginx
server {
    listen 443 ssl;
    server_name formuvia.example.com;

    ssl_certificate     /etc/ssl/formuvia/fullchain.pem;
    ssl_certificate_key /etc/ssl/formuvia/privkey.pem;

    # najveci fajl koji korisnici smeju da otpreme
    client_max_body_size 100m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;

        # niko ne sme da lazira sertifikat za webhook
        proxy_set_header X-Forwarded-Tls-Client-Cert "";

        # obavestenja stizu preko veze koja ostaje otvorena
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 1h;
    }
}
```

Zatim promenite dva podešavanja u `/etc/formuvia/formuvia.properties` i ponovo pokrenite Tomcat (`sudo systemctl restart tomcat`):

```properties
cors.url=https://formuvia.example.com
cookie.secure=true
```

Adresa je tada `https://formuvia.example.com/Formuvia/`. Port `8080` zatvorite spolja, da niko ne zaobiđe proxy.

## Rezervna kopija

Kopirajte i bazu i fajlove, u isto vreme: zapis u bazi pokazuje na svoj fajl u folderu.

```bash
sudo -u postgres pg_dump -Fc formuvia > formuvia.dump
sudo tar czf formuvia-files.tgz -C /var/lib/formuvia .
```

Na sigurnom mestu sačuvajte i kopiju `/etc/formuvia/formuvia.properties`.

## Ažuriranje

Napravite [rezervnu kopiju](#rezervna-kopija), preuzmite nov `Formuvia.war` i zamenite stari dok je Tomcat zaustavljen:

```bash
sudo systemctl stop tomcat
sudo rm -rf /opt/tomcat/webapps/Formuvia /opt/tomcat/webapps/Formuvia.war
sudo install -o tomcat -g tomcat -m 640 Formuvia.war /opt/tomcat/webapps/Formuvia.war
sudo systemctl start tomcat
```

Podešavanja, baza i fajlovi ostaju. Nova verzija pri startu doda u bazu tabele i kolone koje joj trebaju.

## Windows

Koraci su isti, uz ove razlike:

- Umesto `setenv.sh` napravite `bin\setenv.bat`:

  ```bat
  set "JAVA_HOME=C:\Java\jdk-25"
  set "CATALINA_OPTS=%CATALINA_OPTS% -Dcustom.properties.path=C:/formuvia/formuvia.properties -Dlog.path=C:/formuvia/formuvia.log"
  ```

- U `formuvia.properties` putanje pišite sa `/`: `files.path=C:/formuvia/files`.
- Kad Tomcat radi kao Windows servis, ne čita `setenv.bat`. Dve `-D` opcije dodajte u programu *Configure Tomcat*, na kartici *Java*, pod *Java Options*, svaku u svom redu.

## Kad nešto ne radi

| Šta se dešava | Zašto | Šta uraditi |
|---|---|---|
| Strana vraća `404`, a Tomcat radi | Formuvia se nije podigla. | Pročitajte prvu grešku u `/var/log/formuvia/formuvia.log` ili u `journalctl -u tomcat`. |
| U logu je `password authentication failed`, a lozinka u fajlu je ispravna | Fajl se ne čita: putanja u `setenv.sh` je pogrešna ili Tomcat ne sme da ga čita. Fajl koji ne postoji preskače se bez greške. | Proverite sa `sudo -u tomcat cat /etc/formuvia/formuvia.properties`. |
| U logu je `UnsupportedClassVersionError` | Tomcat radi na starijoj Javi. | U `setenv.sh` postavite `JAVA_HOME` na Javu 25. |
| Prijava kao da prođe, ali odmah ste opet na strani za prijavu | `cookie.secure=true`, a Formuvia se otvara preko `http`-a. | Stavite `cookie.secure=false`, ili je otvarajte preko HTTPS-a. |
| Obaveštenja se pojave tek kad se strana osveži | `cors.url` nije adresa iz pregledača, ili proxy ne propušta otvorenu vezu. | U `cors.url` stavite tačno tu adresu, bez `/Formuvia`. U nginx-u proverite redove `Upgrade` i `Connection`. |
| Veći fajl ne može da se otpremi, proxy vraća `413` | Ograničenje proxy-ja. | Povećajte `client_max_body_size`. |
| `admin.default.password` je promenjen, a stara lozinka i dalje radi | Koristi se samo dok `admin` ne postoji. | Promenite lozinku u aplikaciji. |
