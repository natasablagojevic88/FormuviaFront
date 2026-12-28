# SQL u formi

[Dizajn forme](/sr/form-design) ima tri mesta gde polje dobija ponašanje iz baze: podrazumevanu vrednost, listu vrednosti i funkciju iza polja. Primeri koriste tabele opisane u [Vaše tabele u bazi](/sr/developers/database).

## Podrazumevana vrednost

**Podrazumevana vrednost (SQL)** je `SELECT` sa tačno **jednom** kolonom. Izvršava se kad se otvori forma za unos **novog** zapisa, a vrednost iz prvog reda popunjava polje. Izvršava se i kad se nov zapis čuva sa tim poljem praznim, ako je polje obavezno: tako ga dobija zapis koji ne ide kroz formu, iz uvoza iz Excel-a, REST API-ja ili RabbitMQ-a. Upit ne vidi ostatak zapisa; u podtabeli može da pita za zapis iznad sebe, vidi [niže](#vrednost-iz-nadredjenog-zapisa). Zapis otvoren za izmenu zadržava ono što je sačuvano.

```sql
select current_date
```

```sql
-- partner kome je otišlo najviše faktura
select partner
from faktura
group by partner
order by count(*) desc
limit 1
```

Vrednost mora da odgovara polju: datum za datum, `id` zapisa za vezu na šifarnik, `true` ili `false` za Da / Ne.

### Vrednost iz nadređenog zapisa {#vrednost-iz-nadredjenog-zapisa}

U **podtabeli** upit sme da koristi `:parent`: `id` zapisa kome nov zapis pripada. Tako stavka krene sa datumom svoje fakture:

```sql
select datum from faktura where id = :parent
```

- `:parent` je jedini parametar koji postoji i sme da se koristi više puta. Tabela koja nije podtabela nema `:parent`, pa se takvo polje odbija pri čuvanju.
- Upit čita nadređeni zapis onako kako je **sačuvan** u bazi.
- Vrednost se uzima jednom, pri unosu stavke. Ako se datum fakture kasnije promeni, stavke zadržavaju svoj.
- Da jedno polje popuni drugo na **istoj** formi, koristite [funkciju iza polja](#funkcija-iza-polja).

::: warning Podrazumevana vrednost je samo predlog
`select coalesce(max(broj), 0) + 1 from faktura` liči na numeraciju, ali dvoje ljudi koji otvore formu u isto vreme dobiju isti broj. Broj koji mora biti jedinstven dodeljuje [triger](/sr/developers/procedures-triggers#trigeri) u trenutku čuvanja.
:::

## Lista vrednosti

**Lista vrednosti (SQL)** je `SELECT` sa tačno **dve** kolone:
- prva je vrednost koja se čuva, pa je njen tip tip polja;
- druga je tekst koji osoba vidi u izboru.

Lista se čita svaki put kad se forma otvori. Ako je polje prazno, vrednost se kuca slobodno.

```sql
select sifra, naziv from valuta order by naziv
```

Stalnoj listi ne treba tabela:

```sql
select 'NACRT', 'Nacrt'
union all select 'POSLATA', 'Poslata'
union all select 'PLACENA', 'Plaćena'
```

Druga kolona prolazi kroz prevode servera. Ako je tekst ključ koji tamo postoji, osoba vidi prevod na jeziku aplikacije. Svoje ključeve jedna instalacija dodaje na ekranu [Administracija / Prevodi](/sr/administration#prevodi) ili preko `resource.bundle.path` (vidi README servera); ni za jedno ne treba nov build. Sačuvana vrednost je ista na svim jezicima:

```sql
select 'NACRT', 'faktura.status.nacrt'
union all select 'POSLATA', 'faktura.status.poslata'
union all select 'PLACENA', 'faktura.status.placena'
```

Polje *Da / Ne* nema listu vrednosti. Za vezu na zapis druge tabele koristite **vezu na šifarnik**, a ne listu vrednosti: šifarnik svuda prikazuje svoj opis, a listu ažurira sama Formuvia.

## Pravila za oba upita

- Mora biti jedan `SELECT`, ništa drugo.
- `select *` nije dozvoljen: navedite kolone.
- Broj kolona mora biti tačan: jedna za podrazumevanu vrednost, dve za listu vrednosti.

Formuvia sve to proverava kad se polje čuva i kaže šta ne valja.

## Funkcija iza polja

Polje *Vrednost koju izračunava baza* bira funkciju baze. Kad god neko promeni to polje u formi za unos, Formuvia funkciji preda zapis kako je u tom trenutku popunjen. Forma onda preuzme ono što funkcija vrati. Tako jedno polje popunjava ili ispravlja druga: porez iz stope i osnovice, datum dospeća iz datuma fakture, vrednost prepisana iz šifarnika.

Server je poziva ovako:

```sql
select * from vasa_funkcija(?::json)
```

### Ugovor

- Funkcija prima **jedan argument tipa `json`** i vraća **`json`**. Nude se samo funkcije koje vraćaju `json`, pa funkcija napisana drugačije uopšte nije u spisku.
- Dobija zapis pod **nazivima kolona tabele**. Veza na šifarnik stiže kao `id` zapisa. Vrednosti stižu kao tekst, a `json_populate_record` nad tipom reda tabele pretvara ih u vrednosti pravog tipa. `to_json` vraća zapis nazad.
- Kolona o kojoj odgovor ništa ne kaže **zadržava ono što piše u formi**. Funkcija može da vrati ceo zapis ili samo ono što je promenila, a ključ koji tabela nema se zanemaruje.
- Funkcija **ništa ne čuva**. Ono što vrati samo se prikaže u formi, a u bazu stiže kad se zapis sačuva, kao i sve drugo što je uneto. Ne pišite iz nje u tabele: osoba još može da zatvori formu bez čuvanja.
- Greška podignuta u funkciji prikazuje se osobi kakva jeste (vidi [poruke grešaka](/sr/developers/procedures-triggers#greska-koju-korisnik-razume)).

### Primeri

Porez iz osnovice i stope. Funkcija se stavlja na oba polja, `osnovica` i `stopa`:

```sql
create or replace function faktura_porez(zapis json)
returns json
language plpgsql
as $$
declare
  r faktura%rowtype;
begin
  r := json_populate_record(null::faktura, zapis);

  r.porez := round(coalesce(r.osnovica, 0) * coalesce(r.stopa, 0) / 100, 2);
  r.iznos := coalesce(r.osnovica, 0) + r.porez;

  return to_json(r);
end;
$$;
```

Datum dospeća iz datuma fakture i dana plaćanja partnera, na poljima `datum` i `partner`. Vraća se samo izmenjeno polje:

```sql
create or replace function faktura_datum_dospeca(zapis json)
returns json
language plpgsql
as $$
declare
  r faktura%rowtype;
  dana integer;
begin
  r := json_populate_record(null::faktura, zapis);

  select p.dani_placanja into dana
  from partner p
  where p.id = r.partner;

  return json_build_object('datum_dospeca', r.datum + coalesce(dana, 0));
end;
$$;
```

Polje koje funkcija popunjava obično niko ne treba da kuca. Isključite mu **Može se menjati**: zaključano polje zadržava ono što u njemu piše, i to se čuva.

### Kada se funkcija poziva

- Izvršava se **samo kad neko promeni polje**. Otvaranje zapisa za izmenu prikazuje sačuvano i ne računa ponovo, pa samo otvaranje forme nikad ne pregazi sačuvanu vrednost.
- **Brisanje vrednosti je promena.** Pražnjenje izbora, brisanje otkucanog ili uklanjanje fajla pokreće funkciju isto kao unos vrednosti, pa se ono što je izračunato iz stare vrednosti može poništiti. Funkcija zato mora da podnese `null`; `coalesce` u primerima iznad je tu zbog toga.
- Polje **fajl** poziva funkciju u trenutku kad se fajl pošalje i kad se ukloni. Funkcija dobija `id` fajla: sačuvanog, ili poslatog za fajl koji je tek izabran, pa dok se zapis ne sačuva po njemu nema šta da se traži. Funkcija ne može da postavi fajl.

Kada se poziv šalje zavisi od vrste polja, da kucanje ne bi slalo poziv za svako slovo:

| Polje | Funkcija se poziva |
|---|---|
| Da / Ne | čim se prekidač prebaci |
| Lista vrednosti, veza na šifarnik | čim se vrednost izabere |
| Datum, datum i vreme | kad se izađe iz polja, ili odmah kad se datum izabere iz kalendara |
| Tekst, dugačak tekst, broj, vreme | kad se izađe iz polja |
| Fajl | čim se fajl pošalje, i čim se ukloni |

Još dve stvari zadržavaju pozive:
- Ništa se ne šalje dok se čeka odgovor. Polje promenjeno u međuvremenu šalje se kad taj odgovor stigne, pa držanje strelica brojnog polja završi jednim pozivom više, a ne po jednim za svaki klik.
- Ništa se ne šalje dvaput za isti zapis, pa izlazak iz polja bez promene, ili ponovni izbor iste vrednosti, ne košta ništa.

Preuzima se samo ono što je funkcija stvarno promenila. Polje koje vrati onakvo kakvo je dobila ostaje tačno kakvo jeste, pa vrednost otkucana u drugo polje dok baza radi ne biva pregažena. Funkcije se **ne** pokreću kad se ćelija menja direktno u listi. One pripadaju formi za unos.
