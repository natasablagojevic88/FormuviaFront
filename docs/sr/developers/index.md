# Kako je Formuvia napravljena

Ovaj deo uputstva je za developere: one koji pišu SQL unutar Formuvie (upite, funkcije, procedure, trigere) i one koji čitaju ili menjaju njen kod. Korisnicima aplikacije ništa od ovoga ne treba. Kako se Formuvia instalira piše u delu [Instalacija](/sr/install/).

## Tri dela

| Deo | Repozitorijum | Napravljen sa |
|---|---|---|
| Web klijent | [FormuviaFront](https://github.com/natasablagojevic88/FormuviaFront) | Angular 21, Angular Material, Font Awesome, Vitest; ovo uputstvo (VitePress) je u njegovom `docs/` |
| Server | [Formuvia](https://github.com/natasablagojevic88/Formuvia) | Java 25, Jersey 4 (JAX-RS), HK2, JSON-B, Quartz, Log4j2; pakuje se kao `Formuvia.war` za Tomcat 11 |
| Baza | – | PostgreSQL 18 ili noviji |

Na serveru nema Spring-a ni Hibernate-a. Server sa bazom razgovara preko čistog JDBC-a, kroz mali sloj koji je njegov.

## Ideja: tabele su podaci, ne kod

Formuvia nema kod za pojedinačnu poslovnu tabelu. Tabela napravljena u [Modelu](/sr/model) je red u Formuvijinim tabelama. Kad se sačuva, u bazi nastaje ili se menja **prava tabela**, sa po jednom kolonom za svako polje iz [Dizajna forme](/sr/form-design).

Jedan skup endpointa (`/api/preview/...`) služi svaku takvu tabelu. Pročita opis tabele, napravi SQL i vrati redove. Web klijent ima jednu generičku listu i jedan generički dijalog za unos koji se crtaju iz onoga što server pošalje. Zato nova tabela ne traži nov kod, build ni deploy.

Gde generičko ponašanje nije dovoljno, logika ide u bazu: [funkcija iza polja](/sr/developers/form-sql#funkcija-iza-polja), [procedura ili triger](/sr/developers/procedures-triggers), [korak procesa](/sr/developers/processes-sql). Ostatak ovog dela opisuje ta mesta.

## Kako ide jedan zahtev

1. Strana web klijenta zove server samo preko servisa `SendRequest`. On dodaje cookie sesije i jezik (`X-Language`: `en-US`, `sr-Latn-RS` ili `sr-RS`). Pozive šalje **jedan za drugim**, nikad istovremeno.
2. Jersey predaje poziv kontroleru. Kontroler proverava ulogu (`@RolesAllowed`) i zove servis.
3. Servis čita i piše preko `DatabaseService`. Jedna operacija (čuvanje zapisa, pokretanje procesa, odluka o zadatku) ide u jednoj transakciji. Greška bilo gde u njoj, i greška podignuta u vašem SQL-u, poništava sve što je operacija uradila. Na početku transakcije server postavlja ko radi i odakle: u vašem SQL-u se mogu pročitati `current_setting('app.app_user_id', true)` i `current_setting('app.ip_address', true)`.
4. Greška se vraća kao `ErrorDetail` sa porukom već prevedenom na jezik zahteva. Web klijent je prikazuje u crvenom prozorčiću, pa strane same ne obrađuju greške.

Tekstovi se prevode na dva mesta:

- **Server** prevodi ono što šalje: nazive kolona i tabela, meni, vrednosti šifarnih lista, poruke grešaka. Oni su u `resources/resource_bundle_*.properties`; instalacija svaki od njih može da promeni na ekranu [Administracija / Prevodi](/sr/administration#prevodi), koji ima prednost nad svim ostalim, ili iz svog foldera (vidi README servera, `resource.bundle.path`).
- **Web klijent** prevodi svoja dugmad, naslove i napomene (`src/app/i18n/ui-texts.ts`).

Tekst koji se ne nađe prikazuje se kakav jeste. Zato ključ može da se koristi i u vašem SQL-u: vidi [poruke grešaka](/sr/developers/procedures-triggers#greska-koju-korisnik-razume).

## Server

Paketi ispod `rs.formuvia`, po jedan za svaku oblast:

| Paket | Šta drži |
|---|---|
| `administration` | korisnike, uloge, servere za poštu |
| `model` | Model, Dizajn forme, generičku listu i dijalog za unos, procedure, trigere, poslove uvoza |
| `bpm` | procese: dizajn, izvršavanje, zadatke |
| `report` | grupe izveštaja, izveštaje, parametre, pokretanje, Jasper |
| `quartz` | raspoređivač i njegove poslove (izveštaji, uvoz, slušanje baze) |
| `common` | istoriju, fajlove, obaveštenja, pokretanje aplikacije |
| `database` | sloj podataka: `DatabaseService`, njegove anotacije, SQL koji piše |
| `utils` | `ApiRoute` (svaka putanja API-ja), `RoleList`, filter zahteva, `StaticData` |
| `websocket` | obaveštenja web klijentu uživo |

Svaka oblast ima isti raspored: `entity/`, `dto/`, `service/` sa `service/impl/`, `controller/`. Klase u `utils/` jedne oblasti drže duže poslove, obično jedna klasa po operaciji (`UpdateModel`, `ExecuteProcess`).

**Sloj podataka.** Entity klasa opisuje tabelu i koristi anotacije `jakarta.persistence` samo kao oznake. DTO klasa opisuje `SELECT`: polje imenovano putanjom, kao `appUserUsername`, postaje spoj preko polja `appUser` entiteta do `username` tog korisnika. Migracija nema. Pri pokretanju server poredi entitete sa bazom i pravi ili menja tabele, kolone, ključeve i indekse da se slažu.

**Keš.** Ono što se čita skoro u svakom zahtevu drži se u memoriji, u `StaticData`: korisnici, uloge, modeli, kolone, procesi, izveštaji. Tabele od kojih se keš pravi, i svaka tabela iz Modela, imaju triger `table_listen` koji pri promeni šalje `pg_notify('listen_<tabela>')`. Quartz posao sluša i ponovo učitava deo koji se promenio. Zato i promena napravljena direktno u bazi, na primer vašim SQL-om, stiže do keša.

**Pokretanje**, redom:
1. skeniraju se klase;
2. čita se `application.properties`;
3. otvara se pul konekcija;
4. prave se ili menjaju tabele;
5. prave se admin korisnik i uloge;
6. puni se keš;
7. izvršavaju se skripte iz `resources/queries/`;
8. čita se `menu.xml`;
9. pokreće se Quartz.

API je opisan OpenAPI-jem na `/Formuvia/api/openapi.json`, a pored njega je Swagger UI.

## Web klijent

Folderi ispod `src/app`:

| Folder | Šta drži |
|---|---|
| `layout` | okvir: bočni meni, zaglavlje, obaveštenja |
| `main-pages` | prijavu i početnu stranu |
| `administration` | korisnike, uloge, grupe korisnika za procese, servere za poštu |
| `model` | Model, Dizajn forme, dizajner procesa, poslove uvoza |
| `model-preview`, `table-page` | generičku listu tabele iz Modela i njen dijalog za unos |
| `task` | zadatke procesa |
| `report`, `report-preview` | izveštaje: podešavanje i pokretanje |
| `job`, `notification` | poslove raspoređivača, obaveštenja |
| `shared` | `app-data-table` (generička lista sa servera), panele istorije i procesa, dijaloge, izbornike, `ApiRoute.ts` |
| `services` | `SendRequest`, prevod, jezik, temu, obaveštenja |
| `i18n` | tekstove interfejsa na tri jezika |

Klijent koristi NgModule (ne standalone komponente), module koji se učitavaju tek kad zatrebaju (lazy) i signale za stanje. Lista (`app-data-table`) dobija kolone, njihove nazive, tipove i liste vrednosti od servera, zajedno sa redovima (`DatabaseTable`). Ne zna koju tabelu prikazuje.

## Odakle početi čitanje

- Jedna cela funkcionalnost, od početka do kraja: `administration` na obe strane (korisnici). To je obrazac koji ostatak prati.
- Sloj podataka: `database/service/impl/SqlQueryWriterServiceImpl.java` (SQL u koji se DTO pretvara).
- Tabele iz Modela: `model/utils/` na serveru (`UpdateModel`, `UpdateColumnModel`, `CreateForm`, `UpdateObject`) i `model-preview/` u klijentu.
- Procesi: `bpm/utils/ExecuteProcess.java` na serveru i `shared/process-panel/process-run.ts` u klijentu.

## Testovi

- Server: `mvn test`. Testovima ne trebaju baza, mreža ni pokrenut server.
- Web klijent: `npm test`.
- Uputstvo: `npm run docs:build`. Pada na pokvarenom linku.
