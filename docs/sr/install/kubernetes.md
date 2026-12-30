# Kubernetes

Ovaj način postavlja Formuviju sa bazom na Kubernetes klaster koji već imate, jednom komandom. Popunite jedan fajl sa podešavanjima, kao kod [Docker-a](/sr/install/docker), a skripta napravi sve ostalo:

| | Šta je |
|---|---|
| **Baza** | PostgreSQL 18 sa svojim volume-om. Aplikacija joj pristupa preko servisa `formuvia-db`; spolja se ne vidi. |
| **Aplikacija** | Formuvia, server i web klijent zajedno, sa volume-om za fajlove koje korisnici otpreme. |
| **Adresa** | Ingress na imenu koje izaberete, preko HTTPS-a. Ko dođe preko `http`-a, preusmeri se na `https`. |
| **Sertifikat** | Pravi ga skripta preko openssl-a, ili je vaš. |
| **Middleware-i** | Ono što Traefik dodaje usput: preusmeravanje, bezbednosni header-i i kompresija. |

Fajlovi su u folderu [`kubernetes`](https://github.com/natasablagojevic88/Formuvia/tree/main/kubernetes) repozitorijuma servera:

| Fajl | Šta je |
|---|---|
| `.env.example` | Sva podešavanja, sa podrazumevanim vrednostima. Kopirajte ga u `.env` i popunite. |
| `install.sh` | Skripta koja sve postavlja. |
| `formuvia.yaml` | Ono što skripta primenjuje. Ne morate ga menjati. |

## Šta vam treba

- Klaster sa nodovima tipa `amd64` i sa **Traefik-om**, na primer k3s, koji ga već ima. Za drugi ingress controller pogledajte [ispod](#drugi-ingress-controller).
- `kubectl` koji vidi klaster, `envsubst` (paket `gettext-base` na Debian-u i Ubuntu-u) i `openssl` na mašini sa koje instalirate.
- **Ime** koje pokazuje na klaster. Ne mora da bude javno: dovoljno je ime u DNS-u vaše mreže, ili red u fajlu `hosts` na svakom računaru, npr. `192.168.1.50 formuvia.example.com`. Sama IP adresa ne može, jer je Ingress ne prihvata.
- Podrazumevani `StorageClass` (`kubectl get storageclass` prikazuje jedan sa oznakom `default`), ili naziv onog koji želite.

## 1. Popunite podešavanja

```bash
git clone https://github.com/natasablagojevic88/Formuvia.git
cd Formuvia/kubernetes
cp .env.example .env
```

Otvorite `.env`. Tri vrednosti moraju da se zadaju:

| Podešavanje | Šta je |
|---|---|
| `HOST` | Ime na kom se Formuvia otvara, bez `https://`, npr. `formuvia.example.com`. |
| `DB_PASSWORD` | Lozinka korisnika baze. PostgreSQL pravi korisnika sa njom pri prvom startu. |
| `ADMIN_PASSWORD` | Lozinka prvog naloga, `admin`. Koristi se samo jednom, dok je baza još prazna. |

Izaberite svoje, dugačke lozinke i ostavite jednostruke navodnike oko njih. Fajl `.env` ne stavljajte u Git i ne šaljite nikome.

Ostalo može da ostane kako jeste:

| Podešavanje | Podrazumevano | Šta je |
|---|---|---|
| `HTTPS_PORT` | `443` | Port za `https` u pregledaču. Menjajte ga samo ako se do klastera dolazi preko drugog porta, npr. `8443`. |
| `APP_PORT` | `8080` | Port servisa `formuvia` unutar klastera. |
| `CERT_FILE`, `KEY_FILE` | prazno | Vaš sertifikat i njegov ključ. Vidi [Sertifikat](#sertifikat). |
| `CLIENT_CERT` | `false` | `true` ako se [webhook-ovi](/sr/jobs) pozivaju sa klijentskim sertifikatom. |
| `DB_STORAGE`, `FILES_STORAGE` | `10Gi` | Veličina volume-a za bazu i za fajlove. |
| `STORAGE_CLASS` | prazno | `StorageClass` za volume-e; prazno je podrazumevani u klasteru. |
| `NAMESPACE` | `formuvia` | Namespace u koji sve ide. |
| `DB_NAME`, `DB_USER` | `formuvia` | Naziv baze i njenog korisnika. |
| `APP_IMAGE` | `…/formuvia:latest` | Image aplikacije. |
| `APP_HOSTNAME` | `formuvia` | RabbitMQ vezu prikazuje kao `formuvia@<ovo ime>`. |
| `TZ` | `Europe/Belgrade` | Vremenska zona. Po njoj idu [rasporedi poslova](/sr/jobs). |
| `APP_MEMORY` | `2Gi` | Najviše memorije koju aplikacija sme da uzme. Java polovinu koristi za podatke. |
| `JAVA_OPTS` | prazno | Dodatne opcije za Javu. |

### Sertifikat

Skripta pravi sertifikat preko openssl-a, pa Formuvia radi preko HTTPS-a i na zatvorenoj mreži, a ništa ne mora da se naručuje. Veza je šifrovana, ali za sertifikat niko ne garantuje, pa **pregledač prvi put prikaže upozorenje**: izaberite *Napredno* i nastavite na stranu.

Sertifikat važi 825 dana. Kad `./install.sh` pokrenete u poslednjih 30 dana, ili pošto promenite `HOST`, skripta pravi novi.

Programi koji pozivaju Formuviju, na primer njene [webhook-ove](/sr/jobs), odbijaju takav sertifikat dok im ga ne date. Sačuvajte ga u fajl:

```bash
kubectl -n formuvia get secret formuvia-tls -o 'jsonpath={.data.tls\.crt}' | base64 -d > formuvia.crt
```

Za `curl` je to onda `curl --cacert formuvia.crt …`.

Ako imate **svoj sertifikat**, od firme ili kupljen, putanju do njega, zajedno sa lancem, upišite u `CERT_FILE`, a putanju do ključa u `KEY_FILE`. Tada upozorenja nema. Kad ga obnovite, ponovo pokrenite `./install.sh`.

## 2. Pokrenite

```bash
./install.sh
```

Na k3s-u, kad `kubectl` nije posebno podešen: `sudo KUBECTL="k3s kubectl" ./install.sh`.

Skripta čeka da se baza i aplikacija podignu i na kraju ispiše adresu. Prvi start traje nekoliko minuta, jer se image-i preuzimaju. Otvorite adresu, prijavite se kao **`admin`** sa lozinkom iz `ADMIN_PASSWORD` i odmah je promenite, kako je opisano u [Promena sopstvene lozinke](/sr/getting-started#promena-sopstvene-lozinke).

Ako prvo želite da vidite šta će biti primenjeno, pokrenite `./install.sh --show`. Lozinke se ne ispisuju.

Posle izmene u `.env` ponovo pokrenite `./install.sh`.

## Šta radi Traefik

| Middleware | Šta radi |
|---|---|
| `formuvia-https` | Preusmerava `http` sa porta 80 na `https`. |
| `formuvia-headers` | Kaže pregledaču da ne pogađa tip fajla, da Formuviju ne prikazuje unutar tuđe strane i da joj ne daje kameru, mikrofon ni lokaciju, a uz vaš sertifikat i da ubuduće koristi samo `https`. Sa zahteva briše `X-Forwarded-Tls-Client-Cert`, da niko ne može da lažira sertifikat za webhook. |
| `formuvia-compress` | Kompresuje odgovore. |
| `formuvia-no-cache` | Pregledač svaki put ponovo traži samu stranu, pa se nova verzija vidi odmah. |
| `formuvia-client-cert` | Samo uz `CLIENT_CERT='true'`: prosleđuje sertifikat onoga ko poziva webhook. |

Uz `CLIENT_CERT='true'` pregledač u kom postoji lični sertifikat pita korisnika koji da pošalje. To može da se otkaže i nastavi dalje.

### Drugi ingress controller

Skripta očekuje Traefik. Sa drugim controller-om fajlove koristite kao primer: sve do middleware-a ostaje isto, a vaš Ingress treba da vodi na servis `formuvia`. On mora da propušta fajlove veličine koja vam treba, da drži otvorene veze za [obaveštenja](/sr/notifications) i da briše header `X-Forwarded-Tls-Client-Cert` koji je poslao pozivalac. Kako se prosleđuje sertifikat sa poziva webhook-a piše u README-u servera, u odeljku [Webhook calls with a certificate](https://github.com/natasablagojevic88/Formuvia#webhook-calls-with-a-certificate) (na engleskom).

## Rezervna kopija

Kopirajte i bazu i fajlove, u isto vreme: zapis u bazi pokazuje na svoj fajl u volume-u.

```bash
# baza, u formuvia.dump
kubectl -n formuvia exec deploy/formuvia-db -- pg_dump -U formuvia -Fc formuvia > formuvia.dump

# fajlovi, u formuvia-files.tgz
kubectl -n formuvia exec deploy/formuvia -- tar czf - -C /opt/formuvia-files . > formuvia-files.tgz
```

::: danger Brisanje namespace-a briše podatke
`kubectl delete namespace formuvia` uklanja i volume-e, a sa njima svaki zapis i svaki fajl.
:::

## Ažuriranje

Napravite [rezervnu kopiju](#rezervna-kopija), pa:

```bash
kubectl -n formuvia rollout restart deploy/formuvia
kubectl -n formuvia rollout status deploy/formuvia
```

Preuzima se najnoviji image i aplikacija kreće ponovo, pa je kratko nema. Baza i fajlovi ostaju, a nova verzija doda u bazu tabele i kolone koje joj trebaju.

## Ostala podešavanja

Sva podešavanja Formuvije su u README-u servera, u odeljku [Configure](https://github.com/natasablagojevic88/Formuvia#2-configure) (na engleskom). Svako može da se doda u `formuvia.yaml`, pod `env` aplikacije, sa istim imenom:

```yaml
            - name: default.language
              value: sr-Latn-RS
```

## Kad nešto ne radi

| Šta se dešava | Zašto | Šta uraditi |
|---|---|---|
| `Traefik was not found in the cluster` | Traefik-a nema, stariji je od 2.10, ili `kubectl` ne vidi klaster. | Proverite sa `kubectl get nodes` i `kubectl get crd middlewares.traefik.io`. |
| Pregledač upozorava da veza nije privatna | Sertifikat je napravila skripta. | Nastavite na stranu, ili postavite [svoj sertifikat](#sertifikat). |
| Adresa se uopšte ne otvara | Ime ne pokazuje na klaster. | Proverite sa `ping` i tim imenom, pa DNS ili fajl `hosts`. |
| Pod stoji na `Pending` | Volume nije napravljen, ili nijedan nod nema dovoljno memorije. | `kubectl -n formuvia describe pod` kaže šta je. |
| Aplikacija stoji na `Init:0/1` | Čeka bazu. | `kubectl -n formuvia logs deploy/formuvia-db`. |
| Aplikacija kreće iznova i iznova | Nije se podigla za pet minuta, ili je pukla. | `kubectl -n formuvia logs deploy/formuvia --previous`. |
| Pod je `OOMKilled` | Premalo memorije. | Povećajte `APP_MEMORY`. |
| Obaveštenja se pojave tek kad se strana osveži | Adresa u pregledaču nije ona iz `HOST` i `HTTPS_PORT`. | Otvarajte tu adresu, ili ispravite podešavanja. |
| `DB_PASSWORD` je promenjen, pa aplikacija ne može do baze | PostgreSQL uzima lozinku samo dok mu je volume prazan. | Promenite je i u bazi: `kubectl -n formuvia exec deploy/formuvia-db -- psql -U formuvia -c "ALTER USER formuvia PASSWORD 'nova lozinka'"`, pa `kubectl -n formuvia rollout restart deploy/formuvia`. |
| `ADMIN_PASSWORD` je promenjen, a stara lozinka i dalje radi | Koristi se samo dok `admin` ne postoji. | Promenite lozinku u aplikaciji. |
