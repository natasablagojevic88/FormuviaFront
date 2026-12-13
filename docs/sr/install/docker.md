# Docker

Najbrži način da se Formuvia pokrene je Docker. Sav posao rade dva kontejnera:

- **`db`**: PostgreSQL 18, baza u kojoj Formuvia drži sve: vaše tabele, korisnike, izveštaje i poslove.
- **`app`**: sama Formuvia, server i web klijent zajedno u jednom image-u (`harbor.formuvia.net/formuvia/formuvia`).

Rade na svojoj mreži. Podaci ostaju u dva Docker volume-a, pa kontejnere možete da zaustavite, ažurirate ili napravite ponovo, a da ništa ne izgubite.

Fajlovi za ovo su u folderu [`docker`](https://github.com/natasablagojevic88/Formuvia/tree/main/docker) repozitorijuma servera:

| Fajl | Šta je |
|---|---|
| `docker-compose.yml` | Dva kontejnera, mreža i volume-i. Ne morate ga menjati. |
| `.env.example` | Sva podešavanja, sa podrazumevanim vrednostima. Kopirajte ga u `.env` i popunite. |

## Šta vam treba

- Mašina sa **Docker-om** i **Docker Compose-om** (`docker compose version` odgovara), ili **Portainer**.
- Slobodan port na toj mašini za aplikaciju; podrazumevano `8080`.

## 1. Popunite podešavanja

Kopirajte `.env.example` u `.env`, pored `docker-compose.yml`, i otvorite ga:

```bash
cp .env.example .env
```

Dve vrednosti nemaju podrazumevanu vrednost i moraju se zadati. Bez njih se stack ne podiže:

| Podešavanje | Šta je |
|---|---|
| `DB_PASSWORD` | Lozinka korisnika baze. PostgreSQL pravi korisnika sa njom pri prvom startu. |
| `ADMIN_PASSWORD` | Lozinka prvog naloga, `admin`. Koristi se samo jednom, dok je baza još prazna. |

Izaberite svoje, dugačke lozinke. Fajl `.env` ih čuva, zato ga ne stavljajte u Git i ne šaljite nikome.

Ostalo za prvu probu može da ostane kako jeste:

| Podešavanje | Podrazumevano | Šta je |
|---|---|---|
| `APP_PORT` | `8080` | Port na mašini na kom se aplikacija otvara. |
| `CORS_URL` | `http://localhost:8080` | Adresa koju korisnici kucaju u pregledač da otvore Formuviju. Vidi [Adresa aplikacije](#adresa-aplikacije). |
| `COOKIE_SECURE` | `false` | `true` samo kad se Formuviji pristupa preko HTTPS-a. Vidi [HTTPS](#https). |
| `DB_NAME` | `formuvia` | Naziv baze. |
| `DB_USER` | `formuvia` | Korisnik baze kojim se Formuvia prijavljuje. |
| `TZ` | `Europe/Belgrade` | Vremenska zona baze i aplikacije. Po njoj idu [rasporedi poslova](/sr/jobs). |
| `POSTGRES_VOLUME` | `formuvia_postgres_data` | Docker volume za bazu. |
| `FILES_VOLUME` | `formuvia_files` | Docker volume za fajlove koje korisnici otpreme. |
| `NETWORK_SUBNET` | `172.30.0.0/24` | Mreža dva kontejnera. Menjajte je samo ako je taj opseg već zauzet na mašini. |
| `APP_HOSTNAME` | `formuvia` | Ime kontejnera aplikacije. RabbitMQ njegovu vezu prikazuje kao `formuvia@<ovo ime>`. |
| `JAVA_OPTS` | prazno | Dodatne opcije za Javu, npr. `-Xmx1g` za više memorije. |

## 2. Pokrenite

```bash
docker compose up -d
```

Baza kreće prva. Aplikacija čeka dok baza ne odgovori, pa tek onda kreće. Pri prvom startu Formuvia u bazi napravi svoje tabele i nalog `admin`, za šta treba nekoliko sekundi. To možete da pratite:

```bash
docker compose logs -f app
```

Kad log prestane da se pomera, otvorite `http://localhost:8080/` (ili adresu mašine, sa `APP_PORT`). Prijavite se kao **`admin`**, sa lozinkom koju ste zadali u `ADMIN_PASSWORD`, i odmah je promenite, kako je opisano u [Promena sopstvene lozinke](/sr/getting-started#promena-sopstvene-lozinke).

## Preko Portainer-a

1. **Stacks → Add stack**, dajte mu ime, npr. `formuvia`.
2. U **Web editor** nalepite sadržaj `docker-compose.yml`.
3. U **Environment variables** dodajte bar `DB_PASSWORD` i `ADMIN_PASSWORD`, i svako drugo podešavanje koje menjate. Ili učitajte svoj `.env` sa **Load variables from .env file**.
4. **Deploy the stack.**

Volume-i se zatim vide pod **Volumes**, a mreža pod **Networks**.

## Adresa aplikacije

`CORS_URL` mora biti **tačno** adresa iz adresne linije pregledača: ista šema, host i port, bez kose crte na kraju. Na primer `http://192.168.1.20:8080` ili `https://formuvia.example.com`.

Ako nije, prijava i dalje radi, ali [obaveštenja](/sr/notifications) više ne stižu dok je strana otvorena: server odbija živu vezu sa svake druge adrese. Ako se Formuvia otvara sa dve adrese, dobija ih samo ona iz `CORS_URL`.

## HTTPS

Sam stack služi običan `http`. Zato je `COOKIE_SECURE` podrazumevano `false`: pregledač preko `http`-a ne čuva cookie označen kao siguran, pa sa `true` prijava ne bi ostala.

Za pravu upotrebu stavite Formuviju iza proxy-ja koji radi HTTPS (nginx, Traefik, Caddy...), usmerite proxy na `APP_PORT` i onda podesite:

```bash
COOKIE_SECURE=true
CORS_URL=https://formuvia.example.com
```

Izmenu u `.env` primenite sa:

```bash
docker compose up -d
```

## Gde su podaci

| Docker volume | Šta je u njemu |
|---|---|
| `formuvia_postgres_data` | Baza. |
| `formuvia_files` | Fajlovi koje korisnici otpreme u polja tabela. |

`docker compose down` zaustavlja i uklanja kontejnere, ali **čuva volume-e**. Sledeći start nađe sve gde je i bilo. Brišu ih samo `docker compose down -v` ili `docker volume rm`, a sa njima i svaki zapis i svaki fajl.

### Rezervna kopija

```bash
# baza, u formuvia.dump
docker compose exec db pg_dump -U formuvia -Fc formuvia > formuvia.dump

# fajlovi, u formuvia-files.tgz
docker run --rm -v formuvia_files:/data -v "$PWD":/backup alpine \
  tar czf /backup/formuvia-files.tgz -C /data .
```

Kopirajte oboje, u isto vreme: zapis u bazi pokazuje na svoj fajl u volume-u.

### Vraćanje

U tek podignut, prazan stack:

```bash
# aplikacija za to vreme ne sme da koristi bazu
docker compose stop app

docker compose exec -T db pg_restore -U formuvia -d formuvia --clean --if-exists < formuvia.dump
docker run --rm -v formuvia_files:/data -v "$PWD":/backup alpine \
  tar xzf /backup/formuvia-files.tgz -C /data

docker compose start app
```

## Ažuriranje

```bash
docker compose pull app
docker compose up -d app
```

Menja se samo kontejner aplikacije. Baza i fajlovi ostaju, a nova verzija pri startu doda u bazu tabele i kolone koje joj trebaju.

## Ostala podešavanja

Formuvia ima više podešavanja nego što ih `.env` navodi: podrazumevani jezik, format datuma u Excel-u i CSV-u, koliko često idu neki poslovi i slično. Sva su navedena u README-u servera, u odeljku [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure). Svako od njih se zadaje kao env promenljiva sa istim imenom kao podešavanje. Dodajte ga pod `environment:` servisa `app` u `docker-compose.yml`, na primer:

```yaml
    environment:
      default.language: sr-Latn-RS
```

## Kad nešto ne radi

| Šta se dešava | Zašto | Šta uraditi |
|---|---|---|
| `docker compose up` stane sa `set DB_PASSWORD` ili `set ADMIN_PASSWORD` | To podešavanje je prazno. | Popunite ga u `.env`. |
| Prijava kao da prođe, ali odmah ste opet na strani za prijavu | `COOKIE_SECURE=true`, a Formuvia se otvara preko `http`-a. | Stavite `COOKIE_SECURE=false`, ili je otvarajte preko HTTPS-a. |
| Obaveštenja se pojave tek kad se strana osveži | `CORS_URL` nije adresa iz pregledača. | Stavite tačno tu adresu. |
| `Pool overlaps with other one on this address space` | Opseg `172.30.0.0/24` je već zauzet na mašini. | Izaberite drugi `NETWORK_SUBNET`, npr. `172.31.0.0/24`. |
| Aplikacija ne može da se prijavi na bazu posle promene `DB_PASSWORD` | PostgreSQL uzima lozinku samo dok mu je volume prazan. | Promenite je i u bazi: `docker compose exec db psql -U formuvia -c "ALTER USER formuvia PASSWORD 'nova lozinka'"`. |
| `ADMIN_PASSWORD` je promenjen, a stara lozinka i dalje radi | Koristi se samo dok `admin` ne postoji. | Promenite lozinku u aplikaciji, u [Promena sopstvene lozinke](/sr/getting-started#promena-sopstvene-lozinke). |
| Poslovi idu sat ili dva pomereno | Vremenska zona nije vaša. | Podesite `TZ`, npr. `Europe/Belgrade`. |
