# Administracija

Ekrani pod *Administracijom* odlučuju ko ulazi u Formuviu i šta sme kad uđe — **Korisnici** i **Uloge** — i drže podešavanja same aplikacije, kao što su **serveri za poštu** preko kojih šalje, **RabbitMQ serveri** sa kojima se povezuje i **prevodi** njenih naziva.

Korisnici, uloge i grupe korisnika za procese su obični ekrani sa tabelom, pa sve iz [Rada sa tabelama](/sr/tables) — filtriranje, sortiranje, istorija, export u Excel — važi i za njih.

## Uloge

Uloga je naziv za dozvolu. Ima **šifru**, po kojoj aplikacija proverava pravo pristupa, i **opis**, koji ljudi čitaju kad je dodeljuju.

Dve uloge postoje od početka:

| | |
|---|---|
| `admin` | administracija — implicitno ima sve ostale uloge |
| `user` | običan korisnik |

Svoje dodajete kako aplikacija raste. U [Modelu](/sr/model) svaka tabela dobija četiri odvojene uloge — pregled, unos, izmena, brisanje — i one se biraju iz ove liste, pa se isplati nazvati ih po onome što dozvoljavaju: `faktura_pregled`, `faktura_izmena`.

::: warning Brisanje uloge
Brisanje uloge je uklanja i sa svakog korisnika koji je ima. Formuvia to kaže pre nego što uradi.
:::

## Korisnici

Korisnik ima podatke za prijavu i kontakt, i skup uloga.

**Dodaj** otvara formu za nov nalog. Kad **menjate** postojeći, polje za lozinku se ponaša drugačije od ostalih: **ostavite ga prazno i trenutna lozinka ostaje**. Popunite ga samo kad zaista hoćete da postavite novu.

Lozinke se nikad ne vraćaju pregledaču, ni administratoru — polje je uvek prazno kad se forma otvori.

### Dodela uloga

Na dnu forme korisnika uloge stoje kao čipovi. Dodate jednu iz liste, uklonite je preko × na čipu. Korisnik može imati koliko god mu treba.

Ono što korisnik vidi sledi direktno iz ovoga: meni se gradi iz njegovih uloga, kao i to šta sme unutar svake tabele. Neko ko ima `faktura_pregled` a nema `faktura_brisanje` otvori fakture i u ⋯ meniju nema *Obriši*.

Pošto `admin` implicitno ima sve uloge, administrator vidi sve i nije mu potrebno dodeljivati ništa drugo.

![Dijalog Izmena korisnika sa ulogama](/screenshots/sr/user-dialog.png)

## Grupe korisnika za procese

*Administracija / Grupe korisnika za procese* čuva grupe korisnika za korake [procesa](/sr/processes). To je obična tabelarna strana, pa pretraga, sortiranje, strane, istorija i izvoz u Excel rade kao i svuda.

*Dodaj* traži **naziv** grupe, koji dve grupe ne mogu deliti, i njene **korisnike**: prikazuju se kao čipovi, dodaju se sa spiska ispod njih, a izbacuju sa × na čipu. Spisak nudi samo korisnike koji su uključeni i još nisu u grupi; jedan korisnik može biti u koliko god grupa treba. Korisnik koji se kasnije isključi ostaje u grupi, precrtan, dok ga ne izbacite.

Brisanje grupe samo izbacuje korisnike iz nje; sami korisnici ostaju.

U [dizajneru procesa](/sr/processes) zadatak može da se da grupi umesto jednom korisniku, a obaveštenje može da ide grupi umesto izabranim korisnicima.

![Dijalog Nova grupa za grupe korisnika za procese](/screenshots/sr/process-group-dialog.png)

## Serveri za poštu

*Administracija / Serveri za poštu* čuva servere preko kojih aplikacija šalje poštu: probnu poruku iz menija reda, i sve što [posao izveštaja](/sr/reports#poslovi-izvestaj-koji-ide-sam) šalje sam — izveštaj, i javljanje o poslu koji nije prošao. To je obična tabelarna strana, pa pretraga, sortiranje, strane, istorija i izvoz u Excel rade kao i svuda.

*Dodaj* traži:

- **Naziv** — kako se server zove unutar Formuvia-e. Dva servera ne mogu nositi isti naziv.
- **Pošiljalac** — adresa sa koje pošta odlazi, na primer `info@firma.rs`.
- **Server** — adresa servera za poštu, na primer `smtp.gmail.com`.
- **Port** — broj na kom server sluša: najčešće 25 bez zaštite, 587 za STARTTLS i 465 za SSL/TLS.
- **Zaštita** — kako je veza zaštićena: *Bez zaštite*, *STARTTLS* ili *SSL/TLS*.
- **Prijava** — uključuje se kad server traži korisnika. Tada se traže i **korisničko ime** i **lozinka**.

Lozinka se samo upisuje: sa servera nikad ne izlazi, pa je polje prazno svaki put kad se forma otvori. Ostavljena prazna pri izmeni, sačuvana lozinka ostaje kakva je; mora se uneti kad server tek počne da se prijavljuje. Isključena *Prijava* briše i korisničko ime i lozinku.

![Dijalog Nov server za poštu](/screenshots/sr/mail-server-dialog.png)

### Proba servera

U ⋯ meniju reda stoji **Probna pošta**. Traži jednu adresu i aplikacija preko tog servera pošalje jednu jedinu poruku. Ako poruka stigne, podešavanja su dobra.

Ako server ne primi poruku, crvena poruka nosi ono što je sam server rekao — najčešće se svede na pogrešan port, pogrešnu vrstu zaštite ili korisničko ime i lozinku koje server nije prihvatio. Svaka proba se upisuje na serveru, i uspela i neuspela, zajedno sa razlogom.

## RabbitMQ serveri

*Administracija / RabbitMQ serveri* čuva RabbitMQ servere sa kojima se Formuvia povezuje. RabbitMQ je posrednik za poruke: jedan sistem u njemu ostavi poruku, a drugi je preuzme kad je spreman. To je obična tabelarna strana, pa pretraga, sortiranje, strane, istorija i izvoz u Excel rade kao i svuda.

*Dodaj* traži ono što da administrator RabbitMQ-a:

- **Naziv** — kako se server zove unutar Formuvie. Dva servera ne mogu nositi isti naziv.
- **Server** — adresa servera, na primer `rabbitmq.example.com`, ili `localhost` kad radi na istoj mašini.
- **Šifrovana veza (TLS)** — uključuje se kad se do servera ide preko mreže, a server prima šifrovane veze. Bez nje korisnik, lozinka i svaka poruka putuju kao običan tekst.
- **Port** — obično 5672, a 5671 uz šifrovanu vezu. Prekidač iznad sam menja uobičajeni port; port upisan rukom ostaje kakav jeste.
- **Virtual host** — deo servera u kome korisnik radi; `/` kad server ima samo podrazumevani.
- **Korisničko ime** i **Lozinka** — korisnik napravljen za Formuviju na RabbitMQ serveru.

Lozinka se samo upisuje: sa servera nikad ne izlazi, pa je polje prazno svaki put kad se forma otvori. Ostavljena prazna pri izmeni, sačuvana lozinka ostaje kakva je; nov server mora da je ima.

![Dijalog Nov RabbitMQ server](/screenshots/sr/rabbit-server-dialog.png)

**Proveri vezu** u ⋯ meniju reda servera proverava da li radi veza koju Formuvia drži sa tim serverom: zelena poruka kaže da radi, crvena da ne radi. To je najbrži način da saznate, pre nego što posao koji tamo šalje ne prođe, da server ne radi ili da su mu adresa ili korisnik pogrešni. Poslovi koji šalju na server opisani su u [Slanje u RabbitMQ](/sr/reports#slanje-u-rabbitmq), a redovi koje tabele imaju na njemu u [RabbitMQ redovi](/sr/model#rabbitmq-redovi).

## Prevodi

*Administracija / Prevodi* čuva vaše tekstove za nazive u Formuviji, na svakom jeziku aplikacije. Tabela, kolona ili izveštaj imaju jedan naziv; ovde taj naziv dobija tekst na engleskom, srpskoj latinici i srpskoj ćirilici, i svaki korisnik ga vidi na jeziku koji je izabrao. To je običan ekran sa tabelom, pa pretraga, sortiranje, strane, istorija i izvoz u Excel rade kao i svuda.

*Dodaj* traži:

- **Ključ** — tekst tačno kako stoji tamo gde se koristi, na primer naziv kolone `Datum fakture`. Velika slova i razmaci se računaju: `Datum fakture` i `datum fakture` su dva ključa. Dva prevoda ne mogu imati isti ključ.
- **Engleski**, **Srpski (latinica)** i **Srpski (ćirilica)** — tekst na svakom jeziku. Jezik koji ostane prazan prikazuje ono što aplikacija već ima za taj ključ; za vaš naziv to je sam naziv.

**Prepiši iz latinice**, iznad polja za ćirilicu, prepisuje tekst sa srpske latinice u ćirilicu, slovo po slovo. Pročitajte ga pre čuvanja: i strana reč ili naziv kao Excel se prepiše ćirilicom.

![Dijalog Izmena prevoda](/screenshots/sr/translation-dialog.png)

Šta se ovako prevodi: nazivi tabela i menija iz [Modela](/sr/model), kolone u tabelama i formama, vrednosti šifarnih lista, izveštaji sa opisima i parametrima, koraci procesa, meni aplikacije i njene poruke.

Tekst se traži ovim redom, i prikazuje se prvi koji se nađe:

1. prevod sa ovog ekrana;
2. folder sa fajlovima prevoda instalacije, ako ga ima (zadaje se pri instalaciji);
3. tekstovi sa kojima aplikacija dolazi;
4. sam ključ.

Ovde može da se upiše i ključ same aplikacije, na primer `menu.smtp` za *Serveri za poštu* u meniju, i njegov tekst tada zamenjuje onaj sa kojim aplikacija dolazi. Ključevi su u fajlovima prevoda servera; developer može da vam kaže koji ključ ima neki tekst.

Sačuvan prevod za nekoliko sekundi stiže do svih servera instalacije. Ekran koji je već otvoren prikazuje ga kad se ponovo učita, a meni posle ponovnog učitavanja strane. Kad se prevod obriše, vraća se tekst aplikacije.

## Prenos šeme

*Administracija / Prenos šeme* izvozi ono što ste napravili u Formuviji u jedan JSON fajl. **Izvezi šemu** ga preuzima; u aplikaciji se ništa ne menja.

![Ekran Prenos šeme](/screenshots/sr/schema-transfer.png)

U fajlu su:

- meniji i tabele iz [Modela](/sr/model), sa formama, uslovima, dokumentima, procedurama i trigerima;
- grupe izveštaja i [izveštaji](/sr/reports), sa parametrima i Jasper fajlovima;
- poslovi sa rasporedom;
- uloge, serveri za poštu i RabbitMQ serveri sa lozinkama, i prevodi.

U fajlu nisu podaci uneti u tabele, korisnici, [procesi](/sr/processes) i grupe korisnika za njih, REST API i webhook ključevi, ni [RabbitMQ redovi](/sr/model#rabbitmq-redovi) tabela. Ključevi i redovi vezuju jednu instalaciju za druge sisteme, pa se na drugoj prave novi.

### Funkcije i procedure

Funkcije i procedure koje model koristi uvek su u fajlu: funkcija koju kolona poziva pri promeni vrednosti, procedure tabele i funkcije njenih trigera. Ako u bazi ima i drugih, **Izvezi šemu** ih prvo sve prikaže. One koje model koristi su čekirane i zaključane, a od ostalih čekirajte one koje želite da prenesete. Formuvia ne zna koje se funkcije pozivaju iz SQL-a — iz upita izveštaja, podrazumevane vrednosti, liste vrednosti ili druge funkcije — pa njih izaberite sami. **Izvezi** zatim preuzima fajl.

![Izbor funkcija i procedura](/screenshots/sr/schema-transfer-routines.png)

Druga baza mora da koristi **šemu istog naziva** kao ova. Definicije funkcija se upisuju sa nazivom šeme iz koje potiču (`formuvia.stanje_partnera`), a funkcija može da ga pominje i u svom SQL-u. Naziv same baze može biti drugačiji. Naziv šeme daje `SELECT current_schema();` preko konekcije koju koristi Formuvia.

::: warning Čuvajte fajl kao rezervnu kopiju baze
U njemu su lozinke vaših servera za poštu i RabbitMQ servera, i može da ih pročita svako ko ga otvori. Ne šaljite ga okolo, ne stavljajte ga na javno mesto i obrišite ga kad vam više ne treba.
:::

### Uvoz u drugu instalaciju

Uvoz pravi sve iz fajla u drugoj instalaciji Formuvije. Namenjen je novoj, u kojoj još nije napravljen nijedan meni, tabela, izveštaj ni posao.

Pre uvoza proverite:

- da baza koristi šemu istog naziva, kao što je gore opisano;
- da su instalirane PostgreSQL ekstenzije koje vaše funkcije koriste, na primer [`http`](/sr/developers/http-from-sql). One nisu u fajlu.

Zatim u novoj instalaciji, na *Administracija / Prenos šeme*, pritisnite **Izaberi fajl**, izaberite izvezeni fajl i pritisnite **Uvezi šemu**. Kad se završi, pritisnite **Učitaj ponovo** da biste videli nove menije. Ako uvoz stane, poruka kaže kod kog dela fajla, kod kog zapisa i zašto.

Posle uvoza:

- **Poslovi koji su bili aktivni u drugoj instalaciji odmah počinju da rade.** Ako ne treba, isključite ih tamo pre izvoza.
- Uloge koje ovde već postoje, na primer `admin`, ostaju, a ostale se dodaju. Napravite korisnike i dodelite im uloge.
- REST API i webhook ključeve, RabbitMQ redove tabela i procese napravite ponovo. Ako je u nekoj funkciji upisan REST API ključ, upišite nov.
- [Uslov](/sr/form-design) koji poredi polje sa jednim zapisom iz šifarnika treba ponovo podesiti, jer zapisi nisu u fajlu.

## Promena sopstvene lozinke

Svako može promeniti svoju lozinku bez administratora: klik na svoje ime na dnu menija pa **Promena lozinke**. Nova lozinka se unosi dvaput i dva unosa moraju da se poklope.

## Sesije

Prijava postavlja sesiju koja se obnavlja dok radite. Kad ipak istekne, Formuvia vas vraća na stranu za prijavu; sve što je snimljeno je bezbedno.

Koliko sesija traje je podešavanje na serveru, izabrano pri instalaciji.
