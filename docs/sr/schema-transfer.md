# Prenos šeme: izvoz i uvoz

Ono što ste napravili u Formuviji može da se prenese u drugu instalaciju: na primer iz one u kojoj isprobavate u onu u kojoj ljudi rade. *Administracija / Prenos šeme* ima obe strane: **izvoz** sve upisuje u jedan JSON fajl, a **uvoz** to iz fajla pravi u novoj, praznoj instalaciji.

Ukratko:

1. U instalaciji u kojoj ste pravili aplikaciju pritisnite **Izvezi šemu** i sačuvajte fajl.
2. Pripremite drugu instalaciju: praznu bazu sa [šemom istog naziva](#pre-uvoza).
3. Tamo, na istom ekranu, [izaberite fajl i uvezite ga](#uvoz).
4. Uradite ono što fajl [ne nosi](#posle-uvoza): korisnike, procese, ključeve.

Prenosi se samo ono što ste napravili, a ne i podaci uneti u tabele. Za kopiju svega, zajedno sa podacima, napravite [rezervnu kopiju baze](/sr/install/docker#rezervna-kopija).

## Izvoz

**Izvezi šemu** preuzima fajl; u aplikaciji se ništa ne menja.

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

## Uvoz

Uvoz pravi sve iz fajla u drugoj instalaciji Formuvije. Namenjen je novoj, u kojoj još nije napravljen nijedan meni, tabela, izveštaj ni posao. Ako u bazi već postoji neki meni ili tabela, uvoz se odbija.

### Pre uvoza

Proverite:

- da baza koristi šemu istog naziva, kao što je gore opisano;
- da su instalirane PostgreSQL ekstenzije koje vaše funkcije koriste, na primer [`http`](/sr/developers/http-from-sql). One nisu u fajlu.

### Sam uvoz

U novoj instalaciji, na *Administracija / Prenos šeme*, pritisnite **Izaberi fajl**, izaberite izvezeni fajl i pritisnite **Uvezi šemu**. Kad se završi, pritisnite **Učitaj ponovo** da biste videli nove menije. Ako uvoz stane, poruka kaže kod kog dela fajla, kod kog zapisa i zašto, a u bazi se ništa ne menja. Posle uspelog uvoza server briše svoju kopiju fajla.

### Posle uvoza

- **Poslovi koji su bili aktivni u drugoj instalaciji odmah počinju da rade.** Ako ne treba, isključite ih tamo pre izvoza.
- Uloge koje ovde već postoje, na primer `admin`, ostaju, a ostale se dodaju. Napravite korisnike i dodelite im uloge.
- REST API i webhook ključeve, RabbitMQ redove tabela i procese napravite ponovo. Ako je u nekoj funkciji upisan REST API ključ, upišite nov.
- [Uslov](/sr/form-design) koji poredi polje sa jednim zapisom iz šifarnika treba ponovo podesiti, jer zapisi nisu u fajlu.
