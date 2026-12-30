# Tomcat

Preuzmete `Formuvia.war`, raspakujete ga u Tomcat, upišete lozinku baze i pokrenete. U njemu su i server i web klijent.

Trebaju vam **Java 25**, **Tomcat 11** i **PostgreSQL 18** ili noviji.

## 1. Napravite praznu bazu

```sql
CREATE USER formuvia WITH PASSWORD 'lozinka-baze';
CREATE DATABASE formuvia OWNER formuvia;
```

Tabele Formuvia pravi sama, pri prvom startu.

## 2. Raspakujte WAR

Preuzmite `Formuvia.war` iz [poslednje verzije na GitHub-u](https://github.com/natasablagojevic88/Formuvia/releases/latest) (pod *Assets*) i raspakujte ga u folder `webapps/Formuvia` u Tomcat-u:

```bash
unzip Formuvia.war -d /opt/tomcat/webapps/Formuvia
```

WAR je običan zip, pa na Windows-u može da mu se promeni nastavak u `.zip` i da se raspakuje desnim klikom. Sam fajl `Formuvia.war` ne stavljajte u `webapps`.

## 3. Izmenite podešavanja

Otvorite `webapps/Formuvia/WEB-INF/classes/application.properties` i promenite ove redove:

```properties
database.url=jdbc:postgresql://localhost:5432/formuvia
database.username=formuvia
database.password=lozinka-baze

# lozinka prvog naloga, admin
admin.default.password=lozinka-admina

# adresa iz pregledaca, bez /Formuvia na kraju
cors.url=http://localhost:8080

# true samo ako se otvara preko https
cookie.secure=false
```

Ostalo može da ostane kako jeste.

## 4. Pokrenite Tomcat

```bash
/opt/tomcat/bin/startup.sh
```

Na Windows-u je to `bin\startup.bat`. Otvorite `http://localhost:8080/Formuvia/` i prijavite se kao **`admin`**, sa lozinkom iz `admin.default.password`. To je sve.

## Podešavanja u posebnom fajlu

Nova verzija donosi i svoj `application.properties`. Da ne biste svaki put upisivali sve iznova, redove iz koraka 3 možete da držite u svom fajlu van Tomcat-a, npr. `/etc/formuvia/formuvia.properties`. U `application.properties` tada menjate samo jedan red:

```properties
custom.properties.path=/etc/formuvia/formuvia.properties
```

Vrednosti iz vašeg fajla imaju prednost. Na Windows-u putanju pišite sa `/`: `C:/formuvia/formuvia.properties`.

## Nova verzija

1. Sačuvajte kopiju baze i foldera sa otpremljenim fajlovima (`files.path`, podrazumevano `.formuvia-files` u home folderu korisnika koji pokreće Tomcat).
2. Zaustavite Tomcat i obrišite folder `webapps/Formuvia`.
3. Raspakujte novi WAR i ponovo upišite podešavanja, ili samo `custom.properties.path`.
4. Pokrenite Tomcat. Nove tabele i kolone Formuvia dodaje sama.

## Dodatno

::: details HTTPS preko nginx-a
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

U podešavanjima stavite `cors.url=https://formuvia.example.com` i `cookie.secure=true`, pa ponovo pokrenite Tomcat. Port `8080` zatvorite spolja.
:::

::: details Adresa bez /Formuvia
Obrišite folder `webapps/ROOT` koji dolazi sa Tomcat-om i WAR raspakujte u `webapps/ROOT`. Formuvia je tada na `http://localhost:8080/`.
:::

::: details Webhook-ovi sa sertifikatom
Ako ih koristite, a ispred Tomcat-a nema proxy-ja, u podešavanjima ostavite `webhook.cert.header=` prazno. Inače bi neko mogao da pošalje tuđ sertifikat u header-u. Više u README-u servera, u odeljku [Webhook calls with a certificate](https://github.com/natasablagojevic88/Formuvia#webhook-calls-with-a-certificate) (na engleskom).
:::

Sva podešavanja su u README-u servera, u odeljku [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure) (na engleskom).

## Kad nešto ne radi

Greška je u fajlu `.logs/formuvia.log`, u home folderu korisnika koji pokreće Tomcat.

| Šta se dešava | Šta uraditi |
|---|---|
| Strana vraća `404` | Formuvia se nije podigla. Pogledajte prvu grešku u logu. |
| `password authentication failed` | Proverite `database.password`. Ako lozinka ima `\`, napišite je dvaput: `\\`. Ako koristite svoj fajl, proverite i putanju do njega. |
| `UnsupportedClassVersionError` | Tomcat radi na starijoj Javi. Postavite `JAVA_HOME` na Javu 25. |
| Posle prijave ste opet na strani za prijavu | Otvarate je preko `http`-a, a `cookie.secure` je `true`. Stavite `false`. |
| Obaveštenja se vide tek kad se strana osveži | `cors.url` nije ista adresa kao u pregledaču. |
