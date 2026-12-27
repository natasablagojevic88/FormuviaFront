# Izveštaji

**Izveštaji** su ono što Formuvia pravi iz onoga što je u bazi: spisak podataka, posao nad tim podacima ili dokument koji se predaje kao PDF. Do njih se stiže preko *Administracija / Izveštaji*.

Izveštaj uvek pripada **grupi**. Grupa stoji zbog dve stvari: drži izveštaje urednim i kaže kome su dostupni — grupa nosi jednu ulogu, a izveštaje iz nje dobija samo korisnik koji tu ulogu ima.

## Grupe

Spisak prikazuje naziv grupe, ulogu koja uz nju ide i njenu ikonu. To je isti spisak kao svuda u Formuvia-i: pretraga, sortiranje, strane, izvoz u Excel i ⋯ na redu sa *Izveštajima*, *Istorijom* i *Obriši*. Naziv grupe može i da se menja pravo u spisku — *Brza izmena* u traci ili dvoklik na ćeliju; ćelija sa ikonom otvara isti izbor kao forma.

### Dodavanje grupe

*Dodaj* traži:

- **Naziv** — ono što ljudi čitaju nad izveštajima grupe. Dve grupe ne mogu nositi isti naziv; Formuvia to kaže kad je naziv zauzet.
- **Uloga** — uloga koja sme da čita izveštaje grupe. Uloge se vode u [Korisnicima i ulogama](/sr/administration#uloge).
- **Ikona** — nije obavezna, bira se iz spiska sa pretragom: sličica koja stoji uz grupu u meniju, tamo gde se njeni izveštaji i nude.

Naziv i uloga su obavezni. Izborom uloge je pravilo pristupa završeno: ko ima tu ulogu dobija izveštaje grupe, ko je nema ne vidi ih nikada.

![Dijalog Nova grupa za izveštaje](/screenshots/sr/report-group-dialog.png)

### Izmena i brisanje grupe

⋯ → *Izmeni* otvara istu formu; naziv, uloga i ikona mogu da se menjaju kad god, a promena uloge od tog trenutka menja i to kome su izveštaji dostupni. ⋯ → *Obriši* skida grupu zajedno sa izveštajima u njoj.

## Izveštaji grupe

⋯ → **Izveštaji** na grupi otvara izveštaje te grupe. *Nazad* u zaglavlju vodi ponovo na spisak grupa, tačno onakav kakav je ostavljen — ista strana, isti filteri i sortiranje, i grupa u koju se ušlo i dalje označena.

Spisak prikazuje vrstu, naziv i opis svakog izveštaja grupe. *Dodaj* i *Izmeni* otvaraju njegovu formu, a ⋯ na redu nosi *Parametre*, *Poslove*, *Istoriju* i *Obriši*, a za izveštaj koji vraća JSON i *REST API* ([niže](#citanje-json-izvestaja-izvan-aplikacije-rest-api)). Naziv, opis i sam upit mogu i da se menjaju pravo u spisku, isto kao u grupama; za duži upit je forma udobnija.

### Šta izveštaj može da bude

**Vrsta** odlučuje šta izveštaj radi, a forma to prati:

| | |
|---|---|
| **SELECT upit** | jedan `SELECT`; izveštaj prikazuje redove koje upit vrati |
| **SELECT upit koji vraća JSON** | jedan `SELECT` koji vraća jednu JSON vrednost; izveštaj je prikazuje kao stablo |
| **UPDATE upit ili procedura** | jedan `CALL`, `UPDATE`, `INSERT` ili `DELETE`; izveštaj odradi posao i kaže kako je prošlo |
| **Jasper izveštaj** | izveštaj preveden u Jaspersoft Studiju (`.jasper`), predaje se kao PDF |

### Dodavanje izveštaja

- **Naziv** — ono što ljudi čitaju u spisku grupe. Dva izveštaja iste grupe ne mogu nositi isti naziv.
- **Vrsta** — jedna od četiri gore, i bira se ovde, pri dodavanju izveštaja. Sačuvan izveštaj svoju vrstu samo prikazuje: nosi ili upit ili fajl, a jedno se posle ne menja za drugo.
- **Ikona** — sličica koja stoji uz izveštaj u meniju, bira se iz istog spiska sa pretragom kao i ikona grupe. Može da ostane prazna.
- **Opis** — nije obavezan, red o tome čemu izveštaj služi.
- **Upit** — traže ga sve vrste osim Jasper izveštaja. Čita se u trenutku snimanja: mora biti jedna naredba, one vrste koju vrsta dozvoljava, i posle tačke i zapeta ne sme da stoji ništa. Upit koji se ne može pročitati, upit pogrešne vrste i druga naredba podmetnuta posle prve — svaki se odbija, sa objašnjenjem.
- **Fajl izveštaja** — traži ga samo Jasper izveštaj, i za nov izveštaj je obavezan: izveštaj preveden u Jaspersoft Studiju, sa ekstenzijom `.jasper`. Fajl druge ekstenzije se odmah prijavi kao pogrešan; onaj koji se primi odlazi na server u trenutku izbora, a čita se pri snimanju izveštaja, pa se fajl koji nije preveden izveštaj tada odbija.

Jasper izveštaj nema upit, a ostale vrste ne čuvaju fajl. Izmena Jasper izveštaja bez izbora fajla zadržava postojeći — forma to i kaže — a nov fajl dolazi na mesto starog.

![Dijalog Nov izveštaj](/screenshots/sr/report-dialog.png)

Kako se piše upit JSON izveštaja — skupljanje redova sa `json_agg`, ugnežđeni objekti i šta raditi kad nema podataka — stoji u [Upitima izveštaja](/sr/developers/report-sql#json-izvestaj).

## Parametri izveštaja

⋯ → **Parametri** na izveštaju otvara parametre tog izveštaja u prozoru preko spiska izveštaja. *Dodaj* je u zaglavlju prozora; *Zatvori* vas ostavlja na izveštajima grupe, sa tim izveštajem i dalje označenim.

Parametar je ono što izveštaj traži pre pokretanja: datum od kog se gleda, komitent, ogranak. U upitu stoji kao `:sifra`, tamo gde bi inače stajala vrednost:

```sql
select * from racun where datum >= :datum_od and komitent = :komitent
```

Spisak prikazuje redosled, tip podatka, šifru, naziv i da li je vrednost obavezna. *Dodaj* i *Izmeni* otvaraju formu, ⋯ na redu nosi *Istoriju* i *Obriši*, a sve se može menjati i pravo u spisku.

- **Šifra** — ono pod čim parametar stoji u upitu, bez dvotačke. Za upitni izveštaj su dozvoljena mala slova, cifre i donja crta, a šifra počinje slovom — isto pravilo kao za šifru kolone u Modelu; i šifra mora stvarno da stoji u upitu, jer parametar koji se u upitu ne pojavljuje nikad ne bi bio popunjen. Za Jasper izveštaj je šifra naziv parametra iz `.jasper` fajla, napisan tačno kako tamo stoji, pa i velikim slovima; parametar koji preveden izveštaj ne nosi se odbija. Dva parametra istog izveštaja ne mogu nositi istu šifru.
- **Naziv** — ono što čita onaj ko pokreće izveštaj, nad poljem za unos.
- **Tip podatka** — koja se vrednost traži: tekst, broj, datum, da/ne. Fajl ne može da se traži, a ne može ni veza na zapis: takva vrednost se ne predaje kao identifikator. Parametar koji bira zapis iz šifarnika se zato traži kao tekst, a upit kaže šta je (vidi [Upiti izveštaja](/sr/developers/report-sql#zapis-iz-sifarnika-kao-parametar)).
- **Redosled** — kojim redom se parametri traže. Nudi se prvi slobodan broj, a dva parametra istog izveštaja ne mogu imati isti.
- **Nije obavezno** — izveštaj može da se pokrene i bez te vrednosti.
- **Podrazumevana vrednost (SQL)** — `SELECT` upit sa tačno jednom kolonom; njegova vrednost se nudi u polju kad se izveštaj zatraži, na primer `select now()`. Može ostati prazno.
- **Lista vrednosti (SQL)** — `SELECT` upit sa tačno dve kolone: prva je vrednost koja se koristi, druga je tekst koji se vidi u spisku, na primer `select id, naziv from partner order by naziv`. Prazno znači slobodan unos.

Oba upita se čitaju pri snimanju, po istom pravilu kao kod kolone u Modelu: moraju biti `SELECT`, bez `*`, sa tačno jednom odnosno tačno dve kolone.

Parametar koji korisnik sme da ostavi prazan, parametar koji bira zapis iz šifarnika, redosled redova koji bira korisnik i parametri Jasper izveštaja traže malo pažnje u upitu. Sve to, sa primerima, piše u [Upiti izveštaja](/sr/developers/report-sql#parametri).

## Poslovi: izveštaj koji ide sam

Izveštaj ne mora da čeka da ga neko zatraži. U meniju reda izveštaja stoji *Poslovi* i otvara poslove tog izveštaja u prozoru preko spiska izveštaja: svaki posao kaže kada se izveštaj pokreće i šta se tada s njim radi. *Zatvori* vas ostavlja na izveštajima grupe. Kako ti poslovi prolaze — svi oni, preko svih izveštaja — čita se na strani [Poslovi](/sr/jobs), odakle se posao može i pokrenuti rukom.

![Poslovi izveštaja, u prozoru preko izveštaja grupe](/screenshots/sr/report-jobs.png)

*Dodaj* u zaglavlju prozora otvara formu posla. Prvo se bira šta posao radi, a forma onda traži samo ono što ta vrsta posla zahteva:

- **Poslati poštom** — izveštaj ide na jednu ili više adresa. Traži adresu na koju ide, naslov, telo poruke i da li izveštaj stoji **u samoj poruci** ili ide uz nju **kao fajl**. Jasper izveštaj ne može da stoji u samoj poruci, pa se za njega nudi samo fajl. JSON izveštaj u samoj poruci je njegov JSON, kakav ga je upit dao.
- **Upisati u fajl** — izveštaj se upisuje u fajl na serveru. Traži folder i naziv fajla; folder mora biti onaj u koji server ima pravo da piše.

**Naziv fajla** se piše sa ekstenzijom (`fakture.xlsx`, `fakture.json`): fajl dobija tačno taj naziv, i kao sam fajl i kao prilog poruke.
- **Samo izvršiti** — izveštaj odradi svoje nad podacima i ništa se ne vraća. Tako se može pokrenuti samo izveštaj vrste *UPDATE upit ili procedura*, a izveštaj te vrste ne može ništa drugo.
- **Poslati u RabbitMQ** — nudi se samo za JSON izveštaj: njegov JSON odlazi kao jedna poruka na RabbitMQ server, odakle ga drugi sistem preuzima. Traži server, exchange i routing key, a može da nosi i red za odgovor i tip poruke; vidi [Slanje u RabbitMQ](#slanje-u-rabbitmq) ispod.

Kad god se pravi fajl — i kao sam fajl i kao prilog poruke — bira se **vrsta fajla**: *Excel* ili *CSV*, gde se znak između dve kolone zadaje kao **razdvajač**. Pita se samo tada, i samo za izveštaj vrste *SELECT upit*: Jasper dokument se uvek crta kao PDF, JSON izveštaj se upisuje kao svoj JSON, izveštaj koji stoji u samoj poruci ide u telo poruke, a posao koji izveštaj samo pokrene ne pravi ništa — ni u jednom od njih nema vrste fajla da se bira. U CSV fajlu se vrednost koja sadrži razdvajač, navodnik ili novi red piše u navodnicima, kao u Excel-u, pa ostaje u svojoj koloni.

Ostalo je isto za svaki posao:

- **Naziv** — pod njim posao stoji u rasporedu, pa ga dva posla ne mogu deliti. Daje se pri unosu i kasnije se ne menja: raspored drži posao pod nazivom koji je dobio, pa bi preimenovan posao ostao u njemu pod starim nazivom i nastavio da se pokreće pored novog. Posao kome treba drugi naziv isključuje se i unosi iznova.
- **Telo poruke** — tekst koji ide uz izveštaj, piše se u uređivaču: masno, kurziv, naslov, lista, link, poravnanje. Šalje se kao HTML, a ko već ima svoj HTML prelazi na prikaz `HTML` i tu ga upiše.
- **Server za poštu** — onaj unet u [Administracija / Serveri za poštu](/sr/administration#serveri-za-postu). Posao koji šalje izveštaj poštom bez njega se ne može snimiti, a traži se i za svaki drugi posao, jer kroz njega ide javljanje o grešci.
- **Adresa za greške** — kome se javlja kad posao ne prođe. Ako je prazna, greška se samo upisuje; ako je popunjena, mora se izabrati i server za poštu, inače javljanje nema kuda.
- **Uloga** — uloga vezana za posao.
- **Uključen** — samo uključen posao stoji u rasporedu; isključivanje ga zaustavlja bez brisanja.
- **Samo kad ima podataka** — posao se preskače kad upit izveštaja ne vrati ni jedan red. Nudi se samo za izveštaj vrste *SELECT upit*, jer samo takav izveštaj ima redove koje bi bilo šta izbrojalo.

Posao koji privremeno ne treba isključuje se preko **Uključen** i ostaje kakav jeste; *Obriši* u meniju reda ga uklanja zauvek i u istom koraku ga vadi iz rasporeda.

### Kada se pokreće

Ispod polja posla stoji raspored i čita se od vrha nadole: minuti, sati, dan u mesecu, mesec, dan u nedelji, godina. Svaka od šest jedinica podešava se na jedan od tri načina:

- **Bilo koji** — svaka vrednost te jedinice. Minuti na *bilo koji* znače svakog minuta dok su i sati na *bilo koji*; čim se izabere sat, znače **pun taj sat**, jer posao podešen na 8 h treba da ide u 8, a ne šezdeset puta između 8 i 9.
- **Svaki n-ti** — korak: svakih 5 minuta, svakih 6 sati, svaka 3 meseca. Korak se računa od početka veće jedinice, pa korak 5 nad minutima znači 0, 5, 10 i tako do 55, i počinje ponovo na pun sat.
- **Izbor** — samo označene vrednosti. Minuti i sati se označavaju kao brojevi, mesec i dan u nedelji po imenu. Pored oznaka stoje uobičajeni izbori — *Sve*, *Ništa*, *Svakih 15 minuta*, *Radni dani*, *Vikend* i tako dalje — i oni zamenjuju ono što je označeno, ne dodaju se na njega.

Jedinica pored svog imena pokazuje na šta je podešena, pa se ceo raspored čita bez otvaranja. Dan u nedelji nema korak: ili je svaki dan u nedelji ili su to označeni dani.

**Dan u mesecu i dan u nedelji ne mogu se zadati zajedno.** Posao ide ili po danima u mesecu (1. i 15.) ili po danima u nedelji (svakog ponedeljka) — raspored prima samo jedno od dva. Zato, čim se jedno zada, drugo ostaje na *bilo koji* i kaže zašto; kad se prvo pusti, drugo se vraća.

Na dnu stoji izraz na koji se raspored svodi, onako kako ga raspored čita:

```
0 */5 8,16 ? * 2,6 *
```

Čita se sleva: u sekundi 0, svakih 5 minuta, u 8 i u 16 sati, bez određenog dana u mesecu, svakog meseca, u ponedeljak i petak, svake godine. Znak `?` stoji tamo gde se dan prepušta drugom polju.

![Raspored u formi posla, sa izrazom na dnu](/screenshots/sr/job-schedule.png)

### Pokretanje posla izvan aplikacije

Posao pokreće i onaj koga u aplikaciji nema. *Webhook* u meniju reda posla otvara njegove **ključeve**: sa ključem drugi program — onaj koji pravi podatke, sopstveni raspoređivač, dugme u trećoj aplikaciji — pokreće ovaj posao kad mu zatreba, bez prijave.

U dijalogu piše kako se poziv šalje, i to važi za svaki ključ tog posla: `POST` na adresu ključa, sa ključem u zaglavlju kao `Authorization: Bearer <ključ>`, bez tela. Svaki ključ ima svoju adresu, pa se jedan ukida bez diranja ostalih, a pored svakog stoji napomena čemu služi. Sve o tome, i šta znači pokretanje izvan aplikacije, stoji na strani [Poslovi](/sr/jobs#pokretanje-posla-izvan-aplikacije).

## Slanje u RabbitMQ

Sistem koji želi podatke izveštaja kao poruke daje vam dva naziva: **exchange** u koji se poruka šalje i **routing key** po kome je taj exchange prosleđuje u red. Taj sistem pravi svoj exchange i svoj red i povezuje ih; Formuvia na RabbitMQ serveru ne pravi ništa, samo šalje. Sam server se unosi jednom, u [Administracija / RabbitMQ serveri](/sr/administration#rabbitmq-serveri), a svaki posao koji tamo šalje bira ga sa spiska.

![Posao koji šalje JSON izveštaja u RabbitMQ](/screenshots/sr/job-rabbit.png)

Dva polja posla nisu obavezna i popunjavaju se samo kad ih primalac traži:

- **Red za odgovor** — red u koji primalac šalje odgovor. Naziv vam daje primalac, ili ga dogovarate zajedno.
- **Tip poruke** — kratak naziv vrste poruke, npr. `faktura.dnevna`. Primalac kome u isti red stiže više vrsta poruka razlikuje ih po njemu, bez čitanja.

Ako ostanu prazna, poruka ide bez njih. Svako može imati najviše 255 znakova.

Svako pokretanje šalje **jednu poruku**: JSON izveštaja, tačno kakav ga je upit dao. Uz nju idu:

| Šta | Vrednost |
|---|---|
| Vrsta sadržaja | `application/json`, kodiran kao UTF-8 |
| Čuvanje | na disku: poruka preživi restart RabbitMQ-a |
| Id poruke | id pokretanja, pa primalac može da prepozna kad mu ista poruka stigne dva puta |
| Correlation id | takođe id pokretanja, pa se odgovor može povezati sa porukom na koju odgovara |
| Odgovor na (reply_to) | *Red za odgovor* posla, ako je upisan |
| Tip (type) | *Tip poruke* posla, ako je upisan |
| Vreme | kada je poslata |
| Pošiljalac (app id) | `formuvia` |

Pokretanje je uspešno tek kad RabbitMQ potvrdi da je poruka **u redu**. Ne prolazi kad:

- RabbitMQ server nije dostupan;
- exchange ne postoji na serveru;
- exchange postoji, ali nijedan red ne prima poruke sa tim routing key-em — bez ove provere RabbitMQ bi poruku bacio bez reči;
- upisan je *Red za odgovor*, a takav red ne postoji na serveru — poruka se tada ne šalje, jer bi se odgovor izgubio;
- RabbitMQ ne potvrdi poruku za pet sekundi;
- izveštaj ne prođe: JSON nije ispravan, vrati više redova ili upit pukne.

Kad izveštaj ne vrati nijedan red, ili vrati `NULL`, **nema ničeg novog za slanje**: poruka ne ide, a pokretanje je uspešno. Na tome se pravi izveštaj koji šalje samo ono što još nije poslato; kako, piše za developere u [Slanje samo onoga što je novo](/sr/developers/report-sql#slanje-samo-onoga-sto-je-novo).

Takvo pokretanje stoji među [pokretanjima posla](/sr/jobs#sva-pokretanja-posla) sa svojom greškom, a javljanje o njemu ide na *Adresu za greške*. Server za poštu ovog posla služi samo za to javljanje.

Šta primalac posle radi sa porukom, njegova je stvar: deo Formuvije je gotov kad je poruka u njegovom redu. Formuvia ne čeka ni odgovor, čak ni kad je upisan red za odgovor; gde odgovor ide i ko ga čita dogovarate sa primaocem.

## Pokretanje izveštaja

Svaki izveštaj stoji u meniju, pod nazivom i ikonom svoje grupe, sa svojom ikonom pored sebe ako je izabrana: ko ima ulogu grupe vidi njene izveštaje, ko je nema ne vidi ih. Strana izveštaja ima dve strane: levo ono što izveštaj traži, desno ono što je vratio.

Levo stoje parametri, onim redom kojim su uneti. Parametar sa podrazumevanom vrednošću je već popunjen njom, parametar sa listom vrednosti se bira iz te liste, datum se bira iz kalendara, a da/ne se bira kao da ili ne. Parametar koji ne sme da ostane prazan nosi crvenu zvezdicu i dok svi takvi nisu popunjeni dugme je ugašeno; parametar označen kao *Nije obavezno* može da ostane prazan i tada se šalje kao ništa.

*Prikaži* onda pokreće izveštaj, a šta dugme piše zavisi od vrste izveštaja:

- **SELECT upit** — redovi koje upit vrati se prikažu desno. Dolaze svi odjednom: nema strana, a redosled je onaj koji daje sam upit. Pod kolonom decimalnih brojeva stoji njen zbir, po svim redovima koji su došli. *Izvoz u Excel* daje iste redove kao `.xlsx` fajl; fajl se pravi na serveru, od istih vrednosti parametara.
- **UPDATE upit ili procedura** — dugme piše *Pokreni*, i izveštaj odradi posao nad podacima. Nema šta da se prikaže, pa desna strana samo kaže da je izveštaj pokrenut.
- **SELECT upit koji vraća JSON** — JSON se pojavi desno kao stablo. Objekat ili niz se otvara i zatvara klikom na strelicu ispred njega; zatvoren kaže koliko u sebi ima (*stavki: 3*, *polja: 5*), otvoren niz zadrži broj stavki pored zagrade, a na početku su otvoreni vrh i nivo ispod njega. *Otvori sve* i *Zatvori sve* (dve dvostruke strelice, kad je mesta malo) to rade svuda odjednom. *Tekst* prikazuje isti JSON kao uvučen tekst sa brojevima redova. Ključevi stoje redom kojim ih je upit napisao, a svaki broj onako kako ga je baza napisala, pa `184500.00` ostaje `184500.00`. *Kopiraj* stavlja uvučen JSON u clipboard, a *Preuzmi* ga snima kao `.json` fajl sa nazivom izveštaja. Veoma dug niz prikazuje prvih 200 stavki, a *Prikaži još* dodaje sledeće; JSON veći od 2 MB prikazuje se samo kao tekst.
- **Jasper izveštaj** — server popuni prevedeni `.jasper` fajl unetim vrednostima i od njega napravi PDF; dokument se prikaže desno, u istom čitaču kao svuda u Formuvia-i, sa svojim listanjem, uvećanjem, štampom i snimanjem. Ponovno *Prikaži* pravi izveštaj nad novim vrednostima, a dokument koji dođe dolazi na mesto onog desno.

Na telefonu dve strane idu jedna pod drugu: prvo ono što izveštaj traži, pa ono što je vratio, a svaki red odgovora je kartica sa nazivom kolone uz svaku vrednost. PDF i JSON stoje ispod parametara na isti način, visoki koliko ekran dozvoljava, a dugmad iznad JSON-a zadrže samo ikone.

![Strana izveštaja: levo parametri, desno odgovor](/screenshots/sr/report-run.png)

![JSON izveštaj: fakture jednog perioda kao stablo](/screenshots/sr/report-json.png)

## Čitanje JSON izveštaja izvan aplikacije (REST API)

Izveštaj vrste **SELECT upit koji vraća JSON** može da čita i drugi sistem — veb prodavnica, portal, program partnera — bez prijave. ⋯ → *REST API* na redu takvog izveštaja otvara njegove **ključeve**; ostale vrste izveštaja ovu stavku nemaju.

Dijalog kaže kako se šalje poziv, i to važi za svaki ključ tog izveštaja:

| | |
|---|---|
| **Poziv** | `POST` na adresu ključa |
| **Zaglavlje** | `Authorization: Bearer <ključ>` |
| **Telo** | JSON objekat sa šifrom svakog parametra i njegovom vrednošću, napisanom kao tekst, npr. `{"datum_od":"2026-01-01"}`; parametar koji se ne pošalje ostaje prazan |
| **Odgovor** | JSON koji izveštaj napravi, isti koji pokazuje njegova strana |

*Kopiraj ceo poziv* daje poziv spreman za terminal, sa svim parametrima izveštaja u telu i `VREDNOST` umesto svake vrednosti:

```bash
curl -X POST -H "Authorization: Bearer <ključ>" -H "Content-Type: application/json" -d '{"datum_od":"VREDNOST"}' https://vas-server/api/execute/rest-api/<adresa ključa>
```

Uloge izveštaja se ne traže: niko nije prijavljen, pa je sam ključ dozvola. Zato se ključ daje samo sistemu kome taj izveštaj treba, i ukida čim mu više ne treba — od tog trenutka njegovi pozivi se odbijaju, a ostali ključevi rade i dalje. Ključ može da nosi i sertifikat servera koji ga koristi, isto kao ključ posla (vidi [Sertifikat uz ključ](/sr/jobs#sertifikat-uz-kljuc)); takav ključ prolazi samo kad poziv dođe sa tim sertifikatom. Svaki odbijen poziv — pogrešna adresa, pogrešan ključ, sertifikat koji nedostaje ili je drugi — dobija isti odgovor, pa ne otkriva šta od toga nije valjalo.

Kako drugi sistem šalje poziv, sa primerima, odgovorima i greškama, je na posebnoj strani: [Povezivanje drugog sistema](/sr/rest-api).

## Izveštaj nad jednim zapisom je druga stvar

Izveštaji sa ove strane stoje sami za sebe: biraju se iz menija i prave se nad onim što izveštaj sam pročita iz baze.

Izveštaj koji se pravi nad **jednim zapisom jedne tabele** — faktura iz fakture koja je otvorena, karta komitenta koji se gleda — ne postavlja se ovde. On se stavlja na samu tabelu, u Modelu; vidi [Izveštaji tabele](/sr/model#izvestaji).
