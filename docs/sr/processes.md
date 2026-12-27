# Procesi

**Proces** je put kojim ide zapis tabele kad se unese: ko treba da ga odobri, šta baza usput radi sa njim i ko se o tome obaveštava. Zahtev za nabavku, na primer, prvo ide šefu; ako je iznos veliki, ide dalje direktoru; kad se odobri, pravi se narudžbenica i obaveštava nabavka, a ako se odbije, obaveštava se onaj ko je tražio.

Tabela može imati više procesa. Do njih se stiže iz [Modela](/sr/model): ⋯ → **Procesi** na tabeli. I **podtabela** na isti način može imati svoje procese. Oni teku nad jednim redom podtabele, na primer nad jednom stavkom fakture, a ne nad celom fakturom.

::: info Šta danas ima dejstvo
Procesi mogu da se nacrtaju, provere i sačuvaju, a proces može da se [pokrene nad zapisom](#pokretanje-procesa) svoje tabele. Njegovi koraci koji nisu zadaci izvršavaju se odmah; zadatak tu zaustavlja proces, a njegov korisnik — ili svako iz njegove grupe — dobija obaveštenje. Zadaci se nalaze i rešavaju pod [Moji zadaci](#zadaci), a put kojim je proces išao na zapisu vidi se iz njegovog reda ([Praćenje procesa](#pracenje-procesa)).
:::

## Spisak procesa

Strana prikazuje procese tabele po nazivu, sa početnom i završnom procedurom. *Dodaj* otvara dizajner za nov proces, *Izmeni* otvara dizajner za taj proces, a ⋯ → *Obriši* briše proces zajedno sa svim njegovim koracima. Proces koji je već pokretan na nekom zapisu ne može da se obriše, jer ga čuva istorija tog zapisa. ⋯ → *Webhook* drži ključeve kojima se proces pokreće izvan aplikacije ([Pokretanje procesa izvan aplikacije](#pokretanje-procesa-izvan-aplikacije)).

## Dizajner

Dizajner ima dva dela: **tablu**, na kojoj se proces crta odozgo nadole, i **panel** pored nje (ispod nje na telefonu), u kom se podešava kutija na koju ste kliknuli. Ništa ne ide na server dok ne kliknete **Sačuvaj** na vrhu; tačka na dugmetu kaže da ima nesačuvanih izmena, a *Nazad* pita pre nego što ih odbaci.

![Dizajner: levo tabla sa procesom od dva zadatka, procedure i obaveštenja, desno panel izabranog zadatka, a ispod table poruka da je proces potpun](/screenshots/sr/process-designer.png)

### Početak: naziv, server za poštu i procedure

Plava kutija na vrhu je sam proces. Kliknite je da procesu date **naziv**, koji mora biti jedinstven u tabeli, i **server za poštu**, onaj kroz koji idu obaveštenja procesa. Serveri za poštu se unose u [Administracija / Serveri za poštu](/sr/administration#serveri-za-postu); bez njega se proces ne može sačuvati. Ako vam trebaju, dodajte i:

- **Početnu proceduru** — proceduru baze koja se izvršava kad proces krene
- **Završnu proceduru** — onu koja se izvršava kad proces stigne do bilo kog kraja

Obe se biraju iz procedura koje postoje u bazi; šta svaka od njih dobija, sa primerima, piše u [Procesi u SQL-u](/sr/developers/processes-sql#procedure). U istom panelu *Dodajte prvi korak* stavlja prvu kutiju ispod početka.

### Vrste koraka

Svaka kutija ispod početka je korak, i to jedne od tri vrste, svaka svoje boje:

- **Zadatak** (plavo) — prihvata se ili odbija. Pod **ko odlučuje** izaberite *Jedan korisnik* i korisnika, ili *Grupa* i jednu od [grupa korisnika za procese](/sr/administration#grupe-korisnika-za-procese), kad sme da odluči bilo ko iz te grupe — nikad oboje. Izaberite i **polja koja korisnik sme da menja** dok odlučuje; ostala polja zapisa ostaju kakva jesu. Može da se izabere i **procedura posle odluke**: izvršava se kad je zadatak prihvaćen ili odbijen, pre nego što proces nastavi, i dobija identifikator koraka, pa može da pročita koja je odluka doneta. Nude se samo uključeni korisnici, ovde i među primaocima obaveštenja; korak čiji je korisnik kasnije isključen zadržava ga, sa oznakom *isključen*, dok ne izaberete nekog drugog.
- **Procedura** (ljubičasto) — izvršava se procedura baze i proces ide dalje.
- **Obaveštenje** (narandžasto) — ili izabrani **primaoci** ili svi iz izabrane grupe — jedno ili drugo, ne oboje — dobijaju obaveštenje sa **naslovom** i **tekstom** koje napišete, i proces ide dalje. Polje zapisa se u naslov ili tekst stavlja kao `#kolona#`, na primer `Faktura #broj#`, a polje koje bira iz šifarnika upisuje se kao izabrani naziv, ne kao njegov identifikator; *Ubaci polje zapisa* ispod teksta nudi polja tabele, uz pretragu po nazivu ili šifri, a izabrano se upisuje tamo gde je kursor, u naslov ili tekst, u zavisnosti od toga u šta ste poslednje kucali (vidi [Procesi u SQL-u](/sr/developers/processes-sql#polja-zapisa-u-obavestenju)).

Vrsta može da se promeni u panelu u svakom trenutku. Korak koji od zadatka postane nešto drugo zadržava korake posle sebe, ali oni više ne zavise od odluke.

Svaki korak mora imati naziv, i dva koraka istog procesa ne smeju imati isti; polje za naziv to kaže čim upišete ime koje je zauzeto. Kad isti korak treba da dođe i posle nekog drugog koraka, ne pravite drugi sa istim imenom: povežite onaj koji već postoji, kako je opisano u [Korak posle više koraka](#korak-posle-vise-koraka).

### Grane i kraj

Šta dolazi posle koraka podešava se na dnu njegovog panela:

- posle **zadatka** postoje dve grane: **Posle prihvatanja** (zelena linija na tabli) i **Posle odbijanja** (crvena linija)
- posle bilo kog drugog koraka postoji jedna: **Posle ovog koraka** (siva linija)

U svakoj grani ili dodate sledeći korak — *Zadatak*, *Procedura* ili *Obaveštenje* — ili uključite **Završava proces**, što na tablu stavlja malu kutiju *Kraj*. Grana može da se podeli na više koraka; svaki od njih može imati **uslov za ulazak**, pa se ulazi samo u korake čiji uslov važi. Prekidač je zaključan dok u toj grani slede koraci: obrišite ih, ili uklonite njihove strelice, da bi se proces tu završio.

**Uslov za ulazak (SQL)** je `SELECT` koji odgovara sa da ili ne, na primer da li je iznos fakture preko neke granice. Piše se u panelu koraka koji čuva i prikazuje se na liniji koja vodi do tog koraka. Ako je prazan, u korak se ulazi uvek. Kad više nijedan korak nije u toku, jer su svi koji slede preskočeni, proces se završava. Kako se piše, piše u [Procesi u SQL-u](/sr/developers/processes-sql#uslov-za-ulazak).

### Korak posle više koraka

Ispod *Dodajte sledeći korak* postoji i **Ili korak koji već postoji**: grana tada ide na korak koji je već na tabli umesto na nov. Taj korak sada dolazi posle više koraka; ostaje jedna kutija, sa linijom od svakog od njih. Nude se samo koraci koji ne bi zatvorili krug — nikad sam korak ni neki koji dolazi pre njega.

Korak do kog vodi više koraka pokazuje koliko ih čeka, na primer **2/3** u gornjem levom uglu. U njegovom panelu **Dolazi posle više koraka** nabraja te korake sa odlukom kojom vode do njega, i podešava koliko njih mora da stigne: **Ulazi se kad se stigne sa bar N od M**. U korak se ulazi jednom, čim ih toliko dovede do njega. Kad se doda druga strelica, korak čeka sve; smanjite broj kad je jedan dovoljan, na primer *1 od 2* kad oba puta vode do istog obaveštenja, ili *2 od 3* kad su dovoljna dva od tri odobrenja.

::: warning Korak u koji se možda nikad neće ući
Prethodni korak ne vodi ovde sigurno kad ima uslov za ulazak (može biti preskočen), ili kad je zadatak čija druga odluka ide dalje umesto da završi proces. Kad je koraka koji sigurno vode ovde manje od broja koji korak čeka, njegova oznaka na tabli postaje narandžasta, a panel kaže koji su to koraci: u korak se možda nikad neće ući, i proces bi se tada završio bez njega. To je samo upozorenje i ne sprečava čuvanje; smanjite broj ili neka druga odluka završava proces, kad to ne sme da se desi.
:::

Dugme pored prethodnog koraka uklanja njegovu strelicu. Poslednja strelica ne može da se ukloni: korak mora da dolazi posle nečega.

### Šta još fali

Ispod table dizajner odjednom nabraja sve što bi server odbio: proces bez servera za poštu, korak bez naziva, zadatak o kom niko ne odlučuje, obaveštenje bez primalaca, granu koja nikud ne vodi, korak koji čeka više koraka nego što ih vodi do njega ili proces koji se nikad ne završava. Klik na stavku otvara korak na koji se odnosi; korak kom nešto fali nosi i narandžastu oznaku na tabli. Proces se čuva tek kad je spisak prazan i kaže da je proces potpun.

### Brisanje koraka

*Obriši korak* na dnu panela briše korak. Koraci posle njega do kojih ništa drugo ne vodi brišu se zajedno sa njim, a dizajner pre toga kaže koliko ih je; korak do kog vodi još neki korak ostaje i gubi samo strelicu od obrisanog. Kao i svaka druga izmena u dizajneru, konačno je tek posle *Sačuvaj*. Korak kroz koji je proces već prošao na nekom zapisu ne može da se obriše: *Sačuvaj* to javlja i ništa se ne menja.

## Pokretanje procesa

Proces se pokreće nad jednim zapisom, iz ⋯ menija njegovog reda u tabeli. Proces podtabele se pokreće isto, nad jednim njenim redom: otvorite podtabelu iz reda iznad nje, i ⋯ meni svake stavke nosi procese podtabele. U tom meniju svaki proces tabele stoji pod svojim nazivom. Pre pokretanja Formuvia pita, a pokretanje se nudi samo onome ko sme da menja zapis. Izvrši se početna procedura, pa prvi koraci; kad završe, red se ponovo iscrta sa onim što su ostavili.

Dok proces traje nad zapisom, taj zapis ne može ručno da se menja ni briše, i njegove procedure ne mogu da se pokrenu — menja ga samo proces, kroz polja koja njegovi zadaci smeju da menjaju. Isto važi za sve što je ispod tog zapisa, na bilo kom nivou: dok proces traje nad fakturom, ni njene stavke ne mogu da se dodaju, menjaju ni brišu. Proces nad stavkom zaključava tu stavku i ono što je ispod nje; faktura i dalje može da se menja, ali ne i da se briše, jer bi se sa njom obrisale i njene stavke. Isti proces ne može dvaput da se pokrene nad istim zapisom dok se prvo pokretanje ne završi; drugi proces tabele, ili isti nad drugim zapisom, može. Proces koji traje ne može da se menja ni briše u dizajneru.

### Pokretanje procesa izvan aplikacije

Drugi program može da pokrene proces nad zapisom bez prijave, **webhook ključem** tog procesa. Ključevi su na spisku procesa, ⋯ → *Webhook* u redu procesa, i prave se, opisuju i ukidaju isto kao ključevi posla ([Pokretanje posla izvan aplikacije](/sr/jobs#pokretanje-posla-izvan-aplikacije)), uključujući i sertifikat ([Sertifikat uz ključ](/sr/jobs#sertifikat-uz-kljuc)).

Adresa ključa procesa završava se **id-jem zapisa** nad kojim se proces pokreće. Dijalog na tom mestu piše `ID_ZAPISA`, a onaj ko poziva tu stavlja id; zapis zna program koji poziva, jer ga je on upisao ili ga čita:

```
curl -X POST -H "Authorization: Bearer <ključ>" https://vas-server/api/execute/webhook/processes/<adresa ključa>/ID_ZAPISA
```

Tako pokrenut, proces ide isto kao kad se pokrene iz reda: početna procedura, prvi koraci, zadaci, mejlovi i obaveštenja. Uloge tabele se ne traže, jer niko nije prijavljen: ko ima ključ, sme da pokrene proces, nad bilo kojim zapisom tabele. Pravila pokretanja i dalje važe. Odbija se zapis nad kojim isti proces već traje, kao i id koji nije zapis te tabele. Izmene koje proces napravi upisuju se u istoriju zapisa bez korisnika.

## Zadaci

**Moji zadaci** u meniju prikazuju svaki zadatak koji čeka na vas, najnoviji prvi: zadatke dodeljene vama po imenu, zadatke koje ste preuzeli i zadatke vaših [grupa](/sr/administration#grupe-korisnika-za-procese) koje još niko nije preuzeo. Uz svaki stoji naziv koraka, na kome je — **Na vama** kad je samo vaš, **Na grupi** dok čeka da ga neko iz grupe preuzme — grupa i kad je stigao. Pretraga iznad liste traži po nazivima i grupama; **Osveži** ponovo učitava listu.

Klik na zadatak ga otvara. Strana prikazuje zapis na koji se zadatak odnosi, raspoređen kao u njegovoj formi, i čiji je zadatak:

- Zadatak koji je na grupi čeka da ga neko **Preuzme**. Kad ga preuzmete, na vama je, i ostali iz grupe ga više ne vide.
- Na zadatku koji je na vama olovkom su označena polja koja zadatak sme da menja i ona mogu da se popune; ostala polja se samo čitaju. Fajl zapisa se preuzima sa samog zadatka, a PDF se gleda u aplikaciji, i bez pristupa tabeli kojoj zapis pripada. Zadatak koji ste preuzeli od grupe možete da **vratite grupi**, posle čega bilo ko iz grupe može ponovo da ga preuzme; zadatak dodeljen vama po imenu ne može da se vrati.

![Zadatak koji je na korisniku: polja zapisa, od kojih su tri označena olovkom, a ispod njih Odluka](/screenshots/sr/task.png)

### Odluka o zadatku

Ispod zapisa zadatka koji je na vama stoji **Odluka**. Po želji napišite **Napomenu** — ostaje uz ovaj korak procesa — i izaberite jedno od:

- **Prihvati** ili **Odbij** — označena polja se čuvaju zajedno sa odlukom, izvršava se procedura posle odluke ako je korak ima, i proces ide dalje granom za prihvatanje ili za odbijanje; gde ta grana nema sledeći korak, proces se završava. Oba dugmeta su siva dok je neko obavezno označeno polje (sa *) prazno ili broj nije dobro upisan, i dok je izabran korisnik pod **Prebaci na** — obrišite taj izbor da sami odlučite.
- **Prebaci** — prvo izaberite korisnika pod **Prebaci na**. Zadatak je tada samo na tom korisniku, koji dobija obaveštenje; ništa od upisanog u polja se ne čuva i proces ne ide dalje.

Svaki izbor se još jednom potvrđuje, a posle toga se vraćate odakle ste otvorili zadatak: na [početnu stranu](getting-started.md#pocetna-strana) kad je otvoren tamo, a inače na Moje zadatke. Dugme na vrhu zadatka vraća na isto mesto.

Zadatak koji je završen, ili koji je u međuvremenu preuzeo neko drugi, više ne može da se otvori.

## Praćenje procesa

⋯ → **Procesi** u redu zapisa (ili u zaglavlju njegovog dijaloga za unos) prikazuje svaki proces pokrenut nad njim, najnoviji prvi: naziv, da li je još **U toku** ili je **Završen**, i kad je počeo i završio se. Nudi se na svakoj tabeli koja ima procese, svakome ko sme da vidi tabelu.

Klik na proces ga otvara nacrtanog kao u dizajneru, od početka nadole. Koraci do kojih je proces stigao imaju okvir u boji onoga gde su sada — *U toku* (korak na kom proces čeka, koji polako pulsira), *Prihvaćen*, *Odbijen*, *Prebačen*, *Završen*, *Preskočen* (uslov za ulazak nije bio ispunjen) ili *Greška* — a strelice kojima je prošao nacrtane su punom linijom. Strelica kojom nije prošao ostaje bleda i isprekidana. Nacrtan je ceo proces, pa se vide i koraci koji tek slede: korak do kog proces nije stigao je bled, sa isprekidanim okvirom, kao i kraj do kog nije došao. Tabla se pomera u oba pravca.

![Proces u toku: prvi zadatak je prihvaćen, proces čeka direktora, a ostali koraci su bledi](/screenshots/sr/process-run.png)

Svaka kutija gore kaže gde je korak, a ispod naziva na kome je bio zadatak — korisnika i grupu; za korak do kog proces još nije stigao, kome je dodeljen. Prebačen zadatak dobija kutiju za svakog korisnika kome je išao, jednu ispod druge, spojene narandžastom strelicom *Prebačen*; koraci posle zadatka nastavljaju od poslednje.

Klik na korak prikazuje pored table (ispod nje na telefonu) kad se u njega ušlo i izašlo, na kome je bio, napomenu uz odluku i grešku koraka koji nije uspeo. Kad se prozor otvori, već je izabran korak na kom proces čeka, ili onaj koji nije uspeo.

Zatvaranje prozora vraća spisak procesa zapisa.
