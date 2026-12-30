# Model: meniji i tabele

**Model** je mesto gde živi sama struktura Formuvie. Ono što ovde dodate postaje stavka menija sa leve strane, a za tabelu i prava tabela u bazi.

Do njega se stiže preko *Administracija / Model*. To je drvo, i to drvo jeste aplikacija.

::: warning
Sve na ovoj strani menja bazu. Dodavanje tabele je pravi, brisanje tabele je briše sa svim što je u njoj. Pročitajte [Brisanje](#brisanje) pre nego što upotrebite ⋯ → *Obriši*.
:::

## Kako se drvo gradi

Koren je **Model**. Ispod njega su pravila fiksna:

- ispod korena idu **meniji** — meni samo grupiše stvari u navigaciji, nema sopstvene podatke
- ispod menija idu **tabele**
- ispod tabele idu **podtabele** — tabela čiji zapisi pripadaju zapisu tabele iznad

Podtabela je ono što u ⋯ meniju reda pravi *Povezane tabele*: otvorite kupca i stignete do njegovih porudžbina. Lanac može biti dubok koliko treba.

Svaki red drveta ima dugme **+** koje dodaje odgovarajuće dete — *Dodaj meni*, *Dodaj tabelu* ili *Dodaj podtabelu*, u zavisnosti od toga gde ste — i dugme ⋯ sa stavkama *Izmeni*, *Obriši*, *Dizajn forme*, *[Procesi](/sr/processes)*, *[REST API](#rad-sa-tabelom-izvan-aplikacije-rest-api)* i *[RabbitMQ redovi](#rabbitmq-redovi)* (samo za tabele), *Uvoz iz foldera* (samo tabela direktno ispod menija) i *Istorija*.

![Drvo modela sa otvorenim ⋯ menijem tabele](/screenshots/sr/model-tree.png)

## Dodavanje menija

Meniju trebaju samo **naziv** i **ikona**. Naziv je ono što ljudi vide u navigaciji, a ikona se bira iz liste sa pretragom.

![Dijalog Dodaj meni](/screenshots/sr/model-add-menu.png)

## Dodavanje tabele

Tabeli treba više, jer je tabela stvarna.

### Naziv i šifra

**Naziv** je ono što se čita. **Šifra** je naziv tabele u bazi: mala slova, cifre i donja crta, počinje slovom, najviše 56 znakova.

Birajte šifru pažljivo — kad tabela jednom postoji u bazi, ne može da se preimenuje i polje je od tada zaključano.

### Ko šta sme

Tabela ima četiri uloge, i one su namerno odvojene:

| | |
|---|---|
| **Uloga za pregled** | sme da otvori tabelu i čita je |
| **Uloga za unos** | sme da unosi nove zapise |
| **Uloga za izmenu** | sme da menja postojeće zapise |
| **Uloga za brisanje** | sme da briše zapise |

Neko može imati pravo da unosi porudžbine a da ih ne sme brisati. Same uloge se vode u [Korisnicima i ulogama](/sr/administration#uloge).

### Dijalog za unos

Poslednji deo opisuje formu za unos podataka u ovu tabelu — koliko je široka i koliko mesta ima za polja:

- **Širina dijaloga** u pikselima, najmanje 400
- **Broj kolona u dijalogu** — od 1 do 12
- **Broj redova u dijalogu** — najmanje 1

Pregled ispod polja prikazuje mrežu dok menjate brojeve. Ovde još ne postavljate polja; to je [Dizajn forme](/sr/form-design). Ovde samo odlučujete koliko je forma velika.

::: tip
Ako tabela već ima polja, mreža ne može da se smanji ispod onoga što ta polja zauzimaju. Formuvia kaže koji je najmanji broj koji još staje. Prvo pomerite ili obrišite polja, pa onda smanjite mrežu.
:::

Tabela se pravi u bazi onog trenutka kad snimite.

![Dijalog Dodaj tabelu, sa dijalogom za unos, pregledom njegove mreže i četiri uloge](/screenshots/sr/model-add-table.png)

### Procedure

U dnu dijaloga stoje **Procedure**: procedure baze koje se mogu pokrenuti nad jednim zapisom ove tabele. Procedura je posao koji baza radi sama — preračunavanje dokumenta, zatvaranje perioda, numerisanje fakture — a Formuvia je samo okida i prikazuje rezultat.

Ovaj deo se pojavljuje kad je tabela sačuvana. **Dodaj proceduru** traži tri stvari:

- **Naziv** — ono što korisnik vidi u ⋯ meniju liste. Dajte naziv koji kaže šta radi: *Preračunaj*, *Zatvori*.
- **Ikona** — sličica koja stoji uz taj naziv u meniju, bira se isto kao ikona tabele. Ako se ostavi prazna, procedura dobija zupčanike.
- **Procedura baze** — bira se među procedurama koje baza ima. Ovde može da stoji samo procedura koja prima **jedan parametar, identifikator zapisa**; naziv koji baza ne poznaje Formuvia odbija.

Kako se takva procedura piše, sa primerima, piše u [Procedure i trigeri](/sr/developers/procedures-triggers#procedure-tabele).

Klik na proceduru u spisku je otvara za izmenu, a korpa je skida sa tabele. Skidanjem se briše samo stavka u Formuvia-i — sama procedura ostaje u bazi.

Ko sme da je pokrene prati tabelu: ista uloga koja sme da **menja** zapis sme i da pokrene proceduru nad njim, jer to procedura i radi. Nudi se na dva mesta: u ⋯ meniju liste i u ježičku pored dugmeta *Sačuvaj* u dijalogu za unos. Kako se pokreće piše u [Rad sa tabelama](/sr/tables#sta-jos-red-moze).

### Trigeri

Ispod procedura stoje **Trigeri**: funkcije baze koje baza sama pokreće kad se upisuje red ove tabele. Ništa u Formuvia-i ih ne okida — za njih nema ni dugmeta ni stavke u meniju. Triger je za ono što mora da se odigra svaki put, bez obzira na to ko upisuje red i odakle: upis zbira u zaglavlje, pečat na zapisu, odbijanje vrednosti koju forma sama ne može da proveri.

Ovaj deo se pojavljuje kad je tabela sačuvana. **Dodaj triger** traži naziv, trenutak, radnju i funkciju, a uslovom može i da se suzi:

- **Naziv** — naziv koji triger dobija u bazi: mala slova, cifre i donja crta, počinje slovom. Posle se ne menja; da bi se preimenovao, obriše se i doda ponovo. Dva naziva su zauzeta: `create_audit` i `table_listen` stoje na svakoj tabeli zbog istorije i javljanja izmene, pa ih Formuvia odbija.
- **Kada** — *Pre upisa* ili *Posle upisa*. Pre upisa funkcija još drži red u rukama i može da ga promeni ili odbije; posle upisa red je već zapisan i funkcija radi oko njega. Između toga nema ničega, a kad dva trigera stoje na istom trenutku, baza odlučuje kojim redom se pokreću — pa na taj red ne treba računati.
- **Na** — šta ga okida: unos, izmena, oboje, brisanje ili bilo šta od toga troje.
- **Funkcija baze** — bira se među funkcijama koje baza ima i koje **vraćaju `trigger`**. Takva funkcija ne prima parametre i radi nad `NEW` i `OLD`. Naziv koji baza ne poznaje Formuvia odbija.
- **Uslov** — nije obavezan, piše se nad `NEW` i `OLD` bez `WHEN`, na primer `NEW.iznos <> OLD.iznos`. Ako se ostavi prazan, triger radi nad svakim redom.

Kako se piše funkcija trigera, sa primerima (numeracija, zbir iz podtabele, odbijanje izmene), piše u [Procedure i trigeri](/sr/developers/procedures-triggers#trigeri).

Klik na triger u spisku ga otvara za izmenu, a korpa ga skida sa tabele. Skidanje trigera **briše ga i iz baze** — to je razlika od procedure, gde se briše samo stavka u Formuvia-i. Sama funkcija u bazi ostaje u oba slučaja.

Ono što triger upiše odmah je u zapisu: dijalog za unos se posle snimanja ponovo popunjava, pa vrednost koju je baza upisala stoji u formi i u listi, a da je niko nije tražio.

### Izveštaji

Poslednji deo su **Izveštaji**: JasperReports izveštaji vezani za ovu tabelu, svaki se pravi nad jednim njenim redom.

Ovaj deo se pojavljuje kad tabela bude sačuvana. **Dodaj izveštaj** traži dve stvari:

- **Naziv izveštaja** — ono što korisnik čita nad zapisom. Jedinstven je u okviru tabele.
- **Fajl izveštaja** — izveštaj preveden u Jaspersoft Studiju, onaj sa ekstenzijom `.jasper`; izvorni `.jrxml` se ne prima. Fajl se čita u trenutku slanja i prihvata se samo ako je zaista preveden izveštaj i ako ima parametar **`id` tipa `String`** — taj parametar je zapis nad kojim se izveštaj pravi. Sve drugo se odbija, sa objašnjenjem. Identifikator se predaje kao tekst, pa ga upit izveštaja pretvara u `uuid`: `where id = $P{id}::uuid`.

Klik na izveštaj u spisku ga otvara za izmenu. Izmena samo naziva zadržava postojeći fajl, a izbor novog fajla ga zamenjuje. Korpa skida izveštaj sa tabele i sa njim ide i fajl izveštaja.

Izveštaj se zatim nudi u ⋯ meniju svakog reda te tabele, pod svojim nazivom: kad ga izaberete, pravi se nad tim zapisom, a gotov PDF se otvori u čitaču unutar aplikacije. Nudi se svakome ko sme da čita tabelu, jer pravljenje izveštaja ništa ne menja. Ježičak pored dugmeta *Sačuvaj* u dijalogu za unos nudi iste te, kao *Sačuvaj i štampaj*: zapis se snimi i izveštaj se odmah napravi nad njim. Vidi [Šta još red može](/sr/tables#sta-jos-red-moze).

::: tip
Ako u izveštaju ne navedete font, dobiće onaj koji server nudi, a u njemu ima š, đ, č, ć i ž. Izveštaj koji navede svoj font traži taj isti font i na serveru; ako ga tamo nema, pravljenje izveštaja pukne i kaže koji font fali.
:::

## Uvoz iz foldera

Tabela može da dobija podatke i iz fajlova, ne samo od ljudi. ⋯ → **Uvoz iz foldera** na tabeli otvara poslove koji to rade, u prozoru preko drveta: svaki u zadato vreme pogleda u folder na serveru, uzme popunjene [šablone za unos](/sr/tables#sablon-za-unos) ove tabele koje tamo nađe i upiše njihove redove u tabelu. Ko god pravi podatke — drugi program, kolega, izvoz iz starog sistema — treba samo da ostavi fajl u tom folderu.

Stavka stoji samo na tabeli koja je direktno ispod menija. Podtabela je nema: njeni redovi pripadaju zapisu tabele iznad nje, a fajl ostavljen u folderu ne može da kaže kom zapisu.

### Kako ide

Prozor to kaže iznad spiska, pod *Kako radi uvoz*, i uvek su to ista četiri koraka:

1. **Popunite šablon.** Preuzima se iz liste tabele dugmetom *Šablon* i popunjava kao i inače. Preuzmite ga ponovo kad se promeni dizajn forme, inače uvoz neće prepoznati njegove kolone.
2. **Stavite fajl u folder posla.** Uzimaju se samo `.xlsx` fajlovi. Kad posao ima naziv fajla, uzimaju se samo fajlovi čije ime počinje njime: uz `konta` ulaze i `konta.xlsx` i `konta-mart.xlsx`, a `racuni.xlsx` ne.
3. **Posao ga uvozi** — u vreme zadato rasporedom, odmah dugmetom ▶ na strani [Poslovi](/sr/jobs), ili kad drugi program pozove njegov webhook.
4. **Proverite ishod.** Fajl koji je ušao premešta se u folder `backup` unutar foldera posla; fajl koji nije ušao premešta se u `error`. U oba slučaja ga više nema u folderu, pa ga sledeće pokretanje ne uzima ponovo.

Svaki fajl ulazi **u celini**, isto kao kod *Uvoza* u listi: ako jedan red nije prihvaćen, iz tog fajla se ne upisuje ništa. Ostali fajlovi istog pokretanja zbog toga ne čekaju. Pokretanje u kom neki fajl nije ušao označeno je sa *Nije prošao*, njegova greška navodi te fajlove i stiže na adresu za greške posla.

Greška posla kaže koji fajl, ne i koji red. Da vidite red i šta u njemu ne valja, uvezite isti taj fajl ručno dugmetom *Uvoz* u listi tabele — tamošnja poruka to kaže — pa ispravite fajl i vratite ga u folder posla.

::: tip
Strana se otvara sa raširena četiri koraka dok tabela još nema nijedan posao, a sa skupljenim čim ga ima, da lista dobije prostor. Klik na naslov ih otvara ili skuplja; strana pamti izbor.
:::

### Forma posla uvoza

*Dodaj* otvara kraću formu od one za izveštaj: posao uvoza samo uvozi, pa mu se vrsta ne bira, i ništa o pošti ili vrsti fajla se ne pita.

- **Naziv** — pod njim posao stoji u rasporedu i posle se ne menja, isto kao kod [poslova izveštaja](/sr/reports#poslovi-izvestaj-koji-ide-sam).
- **Folder** — folder **na serveru**, napisan ceo, na primer `/var/formuvia/import/konta`. Ne folder na vašem računaru: posao radi na serveru i tamo gleda. Server mora smeti da čita folder i da piše u njega, jer sam pravi `backup` i `error` u njemu.
- **Naziv fajla** — nije obavezan. Uvoze se samo fajlovi čije ime počinje njime; ako ostane prazan, uvozi se svaki `.xlsx` iz foldera.
- **Server za poštu** i **Adresa za greške** — kuda ide vest kad pokretanje ne prođe; bez njih se greška samo upiše.
- **Uloga**, **Uključen** i **raspored** — isto kao kod svakog drugog posla; vidi [Kada se pokreće](/sr/reports#kada-se-pokrece).

Posao upisuje redove ne pitajući za ulogu za dodavanje u tabelu: posao pravi administrator, a od tada svako ko može da stavi fajl u folder unosi podatke u tabelu. Folder birajte imajući to u vidu.

Webhook ključevi posla uvoza su u meniju reda, pod *Webhook*, isto kao kod posla izveštaja ([Pokretanje posla izvan aplikacije](/sr/jobs#pokretanje-posla-izvan-aplikacije)).

## Rad sa tabelom izvan aplikacije (REST API)

Drugi sistem — veb prodavnica, portal, program partnera — može bez prijave da dodaje, menja i briše zapise tabele. ⋯ → **REST API** na tabeli otvara njene **ključeve**, u prozoru preko drveta.

Svaki ključ kaže **šta sme**: da dodaje zapise, da ih menja, da ih briše, u bilo kom spoju, ali bar jedno. Bira se kad se ključ pravi i može se promeniti kasnije prekidačima na samom ključu; izmena važi od sledećeg poziva. Svakom sistemu dajte ključ koji sme samo ono što mu treba: prodavnica koja samo šalje porudžbine dobija ključ koji sme samo da dodaje.

![REST API ključevi tabele, sa onim što svaki ključ sme i njegovim pozivima](/screenshots/sr/model-rest-api.png)

Prozor kaže kako se šalju pozivi, i to važi za svaki ključ te tabele:

| | |
|---|---|
| **Zaglavlje** | `Authorization: Bearer <ključ>` |
| **Dodavanje** | `POST` na adresu ključa; telo je JSON objekat sa šifrom svake kolone i njenom vrednošću, napisanom kao tekst, npr. `{"broj":"2026-001","iznos":"1250.00"}`. Zapis podtabele u `parent` navodi i zapis iznad sebe. |
| **Izmena** | `PUT` na istu adresu; telo ima `id` zapisa i samo kolone koje se menjaju. Kolona koja se ne pošalje zadržava vrednost; poslata kao `null` se briše. |
| **Brisanje** | `DELETE` na adresu ključa sa `id`-jem zapisa na kraju |
| **Odgovor** | dodavanje i izmena vraćaju zapis kako je sačuvan, sa svim kolonama — tu je i `id` novog zapisa; brisanje ne vraća ništa |

Za svaki poziv koji ključ sme postoji dugme koje ga kopira celog, spremnog za terminal, sa svim kolonama tabele u telu i `VREDNOST` umesto svake vrednosti:

```bash
curl -X POST -H "Authorization: Bearer <ključ>" -H "Content-Type: application/json" -d '{"broj":"VREDNOST","iznos":"VREDNOST"}' https://vas-server/api/execute/rest-api/<adresa ključa>
```

Zapis se čuva isto kao iz njegovog [dijaloga za unos](/sr/tables#kroz-formu): proveravaju se obavezna polja i uslovi polja, a zapis na kome proces još traje ne može da se menja ni briše. Polje tipa **fajl** ne može da se popuni ovako, jer fajl podiže samo neko ko je prijavljen; kad se zapis menja, fajl koji ima ostaje kakav jeste.

Uloge tabele se ne traže: niko nije prijavljen, pa je sam ključ dozvola. U [istoriji](/sr/tables#sta-jos-red-moze) takvog zapisa izmena nema korisnika, samo adresu sa koje je došla. Ključ se ukida kantom na njemu, i od tog trenutka njegovi pozivi se odbijaju, a ostali ključevi rade i dalje. Ključ može da nosi i sertifikat servera koji ga koristi, isto kao ključ posla (vidi [Sertifikat uz ključ](/sr/jobs#sertifikat-uz-kljuc)). Svaki odbijen poziv — pogrešna adresa, pogrešan ključ, sertifikat koji nedostaje ili je drugi — dobija isti odgovor; ključ koji je ispravan, ali ne sme ono što je traženo, dobija poruku o tome.

Sve što treba programeru drugog sistema — svaki poziv sa primerom, kako se pišu vrednosti, odgovori i greške — je na posebnoj strani: [Povezivanje drugog sistema](/sr/rest-api).

## RabbitMQ redovi

Tabela može da se veže za redove na [RabbitMQ serveru](/sr/administration#rabbitmq-serveri). ⋯ → **RabbitMQ redovi** na tabeli otvara njene veze, u prozoru preko drveta. Svaka veza daje tabeli njen red, u koji drugi sistem šalje svoje poruke.

![RabbitMQ redovi tabele](/screenshots/sr/model-rabbit.png)

*Dodaj* otvara formu veze:

![Forma nove RabbitMQ veze](/screenshots/sr/model-rabbit-link.png)

| Polje | Šta je |
|---|---|
| **RabbitMQ server** | Server na kom se pravi red, jedan od onih iz *Administracija → RabbitMQ serveri*. |
| **Red** | Naziv reda na tom serveru, na primer `formuvia.uplata`. Jedan red servera pripada samo jednoj vezi: za drugu tabelu, ili za poruke druge vrste, dodajte drugu vezu sa drugim redom. |
| **Exchange** | Naziv exchange-a na koji drugi sistem šalje, na primer `banka.uplata`. I jedan exchange servera pripada samo jednoj vezi. |
| **Routing key** | Ključ kojim je red vezan za exchange, na primer `uplata`. U red stiže samo poruka poslata na exchange baš sa ovim ključem; poruka sa drugim ključem do njega uopšte ne dolazi. |
| **Čemu služi veza** | Nije obavezno — ko šalje u ovaj red i zašto. |
| **Poruka sme da dodaje / menja / briše zapise** | Šta poruka iz ovog reda sme da radi sa zapisima tabele, bar jedno. |
| **Aktivna** | Uključena za novu vezu. Kad se isključi, veza se više ne koristi: njen red i exchange se brišu na serveru, zajedno sa porukama koje su još u redu, a ono što se pošalje u međuvremenu ne čuva se. Kad se ponovo uključi, red i exchange se prave iznova, prazni. |

Odmah posle *Sačuvaj* Formuvia na serveru pravi ono što nedostaje: red, ako red tog naziva još ne postoji, i exchange, kao `direct` exchange; zatim vezuje red za exchange sa routing key-em. Red ili exchange koji već postoji koristi se kakav jeste. Prozor ne čeka server, pa se server koji nije dostupan, ili koji odbije — exchange tog naziva koji nije `direct`, korisnik servera koji ne sme da pravi redove — samo upiše u log aplikacije. Korisnik sa kojim se Formuvia prijavljuje treba da ima prava *configure*, *write* i *read* na virtuelnom hostu.

Server, red, exchange i routing key **ne mogu da se menjaju** kad se veza sačuva, jer su red i exchange već napravljeni pod tim nazivima; forma ih prikazuje zaključane. Za drugi red dodajte novu vezu. Čemu služi veza, šta poruka sme i da li je veza aktivna može da se menja kad god.

::: warning Brisanje i isključivanje veze brišu i na serveru
Brisanje veze, ili njeno isključivanje, briše njen **red i njen exchange na RabbitMQ serveru**, zajedno sa porukama koje još čekaju u redu i svim ostalim što je vezano za taj exchange. Isto se dešava sa svim vezama tabele kad se tabela obriše. Naziv tuđeg exchange-a upišite samo ako sme da nestane sa vezom.
:::

### Poruka {#rabbitmq-message}

Formuvia sama čita poruke, jednu po jednu, i svaku odmah upisuje u tabelu. Poruke koje stignu dok Formuvia ne radi čekaju u redu i pročitaju se kad se pokrene.

| U poruci | Šta je |
|---|---|
| **type** | `INSERT`, `UPDATE` ili `DELETE`, velikim slovima. Veza mora da dozvoljava tu radnju. |
| **body** | JSON sa kolonama zapisa, napisan isto kao u [REST API-ju](/sr/rest-api). Za `UPDATE` trebaju `id` i kolone koje se menjaju, za `DELETE` samo `id`. |
| **message_id** ili **correlation_id** | Nije obavezno. Vaša oznaka poruke; vraća se u odgovoru, pa znate na šta se odgovor odnosi. |
| **reply_to** | Nije obavezno. Red u koji ide odgovor. Taj red mora da postoji; Formuvia ga ne pravi. |

Na primer, poruka tipa `INSERT`:

```json
{"number": "2026-001", "amount": "1250.00"}
```

Uz `reply_to`, u odgovoru je ceo zapis, sa svojim `id`:

```json
{
  "success": true,
  "errorMessage": null,
  "body": {"id": "0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f", "number": "2026-001", "amount": 1250.00}
}
```

Kad zapis ne može da se upiše, `success` je `false`, u `errorMessage` piše zašto, na primer *Obavezno polje: Broj*, a `body` je prazan. Takva poruka se **ne vraća u red**: ispravite je i pošaljite ponovo. I posle brisanja je `body` prazan.

Svaka poruka ostaje u bazi, u tabeli `rabbit_log`, sa sadržajem, vremenom i greškom, i kad `reply_to` nije poslat.

## Izmena

⋯ → *Izmeni* otvara istu formu. Naziv, opis, ikona, uloge i veličina dijaloga za unos mogu se menjati kad god.

**Šifra ne može** — tabela u bazi postoji pod tim imenom.

## Brisanje

⋯ → *Obriši* nad tabelom **briše tabelu iz baze zajedno sa svim zapisima u njoj**. To se ne može poništiti, i Formuvia to kaže pre nego što uradi. Sa njom se na RabbitMQ serveru brišu i redovi i exchange-i njenih [RabbitMQ veza](#rabbitmq-redovi).

Meni koji još ima stavke ispod sebe ne može da se obriše; prvo obrišite ono što je u njemu.

## Istorija

⋯ → *Istorija* prikazuje izmene nad tim čvorom modela — ko je dodao tabelu, ko je menjao njene uloge, ko je proširio njen dijalog i kada. Ista ona istorija koju ima i svaki običan zapis.

## Šta dalje

Tabela sada postoji, ali još nema polja. Otvorite ⋯ → **Dizajn forme** i postavite ih.
