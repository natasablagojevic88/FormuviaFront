# Upiti izveštaja

Kako se izveštaj podešava, pokreće i zakazuje piše u [Izveštajima](/sr/reports). Ova strana je o SQL-u u njemu. Primeri koriste tabele iz [Vaše tabele u bazi](/sr/developers/database).

## SELECT izveštaj

Upit je **jedan** `SELECT`. Posle tačke-zareza ne sme ništa da stoji, a `select *` je dozvoljen. Redovi koje vrati prikazuju se svi odjednom, bez strana, redosledom koji upit da. Zato `order by` napišite sami.

```sql
select f.broj, f.datum, p.naziv as partner, f.iznos, f.placeno
from faktura f
left join partner p on p.id = f.partner
where f.datum between :datum_od and :datum_do
order by f.datum, f.broj
```

**Nazivi kolona.** Naslov kolone je naziv koji joj upit da. Pre prikaza naziv se traži u prevodima servera, kao i [poruka greške](/sr/developers/procedures-triggers#greska-koju-korisnik-razume). Alijas koji je ključ u tekstovima instalacije zato se prikazuje preveden na jezik aplikacije, a svaki drugi kako je napisan. Naziv sa velikim slovima, razmacima ili slovima kao što su č i ć mora da stoji pod dvostrukim navodnicima:

```sql
select p.naziv as "Partner", sum(f.iznos) as "Promet"
from faktura f
join partner p on p.id = f.partner
group by p.naziv
order by 2 desc
```

**Tipovi kolona.** Datum, vreme i broj prikazuju se kao takvi. Ispod kolone decimalnih brojeva (`numeric`) stoji njen zbir; ceo broj ga nema.

## Parametri

Parametar stoji u upitu kao `:sifra`, tamo gde bi inače stajala vrednost. Šifra je šifra parametra izveštaja. Formuvia svaki `:sifra` zamenjuje mestom za vrednost u pripremljenoj naredbi i vezuje vrednost sa tipom parametra. Vrednost se zato nikad ne lepi u SQL, i niko kroz nju ne može da ubaci svoj SQL.

Isti parametar sme da stoji u upitu više puta.

### Parametar koji nije obavezan

Prazna vrednost sama po sebi bazi ne kaže kog je tipa. Parametar koji korisnik sme da ostavi prazan mora da stoji sa izrečenim tipom:

```sql
select * from faktura
where (cast(:datum_od as date) is null or datum >= :datum_od)
  and (cast(:partner as uuid) is null or partner = cast(:partner as uuid))
```

Ovako napisan, izveštaj radi i sa vrednošću i bez nje. Bez `cast` baza odbija upit čim se polje ostavi prazno.

### Zapis iz šifarnika kao parametar

Parametar ne može da bude veza na zapis, pa se partner traži kao **tekst**. Njegova lista vrednosti daje `id`, a u upitu se kaže šta je:

```sql
-- lista vrednosti parametra "partner"
select id, naziv from partner order by naziv
```

```sql
-- u upitu
where f.partner = cast(:partner as uuid)
```

### Redosled koji bira korisnik

Parametar je **vrednost**, nikad naziv kolone. `order by :sortiranje` je ispravan SQL, ali sortira svaki red po istoj vrednosti. Ništa ne menja i ne javlja grešku. Isto važi i za `order by :sortiranje` sa brojem: `order by 2` znači „druga kolona“ samo kad je broj napisan u samom upitu.

Redosled se zato bira sa `case`, po jedan `case` za svaku kolonu, jer svaki `case` vraća jedan tip. Sa tekstualnim parametrom `sortiranje` čija je lista vrednosti `select 'datum', 'Po datumu' union all select 'iznos', 'Po iznosu' union all select 'partner', 'Po partneru'`:

```sql
select f.broj, f.datum, p.naziv as partner, f.iznos
from faktura f
left join partner p on p.id = f.partner
order by
  case when :sortiranje = 'datum'   then f.datum  end desc,
  case when :sortiranje = 'iznos'   then f.iznos  end desc,
  case when :sortiranje = 'partner' then p.naziv  end,
  f.broj
```

Poslednja kolona (`f.broj`) određuje redosled kad nijedan izbor ne odgovara.

### Podrazumevana vrednost i lista vrednosti parametra

Prate ista pravila kao u [Dizajnu forme](/sr/developers/form-sql#pravila-za-oba-upita):
- `SELECT` sa jednom kolonom za podrazumevanu vrednost;
- dve kolone za listu vrednosti: vrednost i tekst;
- bez `select *`.

Podrazumevana vrednost popunjava polje kad se izveštaj otvori:

```sql
select date_trunc('month', current_date)::date
```

## Izveštaj iz funkcije

Posao izveštaja može da stoji u funkciji baze koja vraća redove (`returns table (...)`). Izveštaj onda čita funkciju u `from`, isto kao tabelu, a parametri su njeni argumenti:

```sql
create function promet_po_partneru(datum_od date, datum_do date)
returns table (partner text, broj_faktura bigint, promet numeric)
language sql stable as $$
  select p.naziv, count(*), sum(f.iznos)
  from faktura f
  join partner p on p.id = f.partner
  where f.datum between datum_od and datum_do
  group by p.naziv
$$;
```

```sql
select * from promet_po_partneru(:datum_od, :datum_do)
order by promet desc
```

Funkcija ide u `from`, a ne u listu `select`-a. Napisana kao `select promet_po_partneru(...)`, vraća jednu kolonu u kojoj je svaki red jedna vrednost, npr. `(Alfa,6,184500.00)`. Lista `select`-a je mesto za funkciju koja vraća **jednu** vrednost, kao što je JSON [JSON izveštaja](#json-izvestaj).

Parametar se vezuje sa svojim tipom: ceo broj kao `integer` ili `bigint`, decimalni broj kao `numeric`, datum kao `date`. PostgreSQL funkciju traži po tipovima njenih argumenata. Ako tip parametra nije tip argumenta, PostgreSQL ne nađe funkciju, pa upit pretvara vrednost:

```sql
select * from fakture_godine(cast(:godina as integer))
```

## JSON izveštaj

Upit je **jedan** `SELECT` koji vraća **jedan red sa jednom vrednošću**: sam JSON. Vrednost može biti tipa `json` ili `jsonb`, ili tekst u kome je JSON. Oblik JSON-a određuje upit. Formuvia od redova ništa ne pravi: proveri da je vrednost JSON i prikaže je kakva je stigla, sa ključevima redom kojim ih je upit napisao i sa svakim brojem onako kako ga je baza napisala.

Redovi se skupljaju u jednu vrednost sa `json_agg`, a svaki red postaje objekat sa `json_build_object`:

```sql
select coalesce(json_agg(json_build_object(
         'broj',    f.broj,
         'datum',   f.datum,
         'partner', p.naziv,
         'iznos',   f.iznos) order by f.datum, f.broj), '[]'::json)
from faktura f
left join partner p on p.id = f.partner
where f.datum between :datum_od and :datum_do
```

**`coalesce(..., '[]')` nije ukras.** Nad nijednim redom `json_agg` daje `NULL`, a ne prazan niz, a izveštaj koji da `NULL` staje sa porukom *Izveštaj nije vratio nijedan red*. Sa `coalesce` isti izveštaj daje `[]`. Jedino mesto gde se izostavlja je izveštaj [koji šalje samo ono što je novo](#slanje-samo-onoga-sto-je-novo).

**Ugnežđen JSON** se pravi tako što se `json_build_object` ili podupit stavi unutar drugog. Faktura sa partnerom kao objektom i stavkama kao nizom:

```sql
select coalesce(json_agg(json_build_object(
         'broj',    f.broj,
         'partner', json_build_object('sifra', p.sifra, 'naziv', p.naziv),
         'stavke',  (select coalesce(json_agg(json_build_object(
                              'proizvod', s.proizvod,
                              'kolicina', s.kolicina,
                              'iznos',    s.iznos) order by s.proizvod), '[]'::json)
                     from faktura_stavka s
                     where s.parent = f.id)) order by f.broj), '[]'::json)
from faktura f
left join partner p on p.id = f.partner
where f.partner = cast(:partner as uuid)
```

JSON ne mora biti niz. Jedan objekat sa zbirom je sam po sebi jedan red, jer `count` i `sum` sami skupljaju redove:

```sql
select json_build_object(
         'od',     cast(:datum_od as date),
         'broj',   count(*),
         'ukupno', coalesce(sum(f.iznos), 0))
from faktura f
where f.datum >= :datum_od
```

Parametri rade kao u [SELECT izveštaju](#parametri).

**Kada izveštaj stane:**

| Šta je upit vratio | Šta korisnik vidi |
|---|---|
| nijedan red, ili `NULL` | *Izveštaj nije vratio nijedan red* |
| više od jednog reda, npr. `select row_to_json(f) from faktura f` | *JSON izveštaj mora da vrati jedan red: skupite redove u jednu vrednost sa json_agg* |
| tekst koji nije JSON, ili tekst sa nečim posle vrednosti | *Izveštaj nije vratio ispravan JSON (red:kolona)*, sa redom i kolonom gde je čitanje stalo |

Druga kolona se ne čita: JSON je samo prva kolona reda. Na strani `jsonb_pretty` nije potreban, jer strana sama složi JSON; on menja samo razmake. [Posao](/sr/reports#poslovi-izvestaj-koji-ide-sam) upisuje JSON u fajl ili poruku tačno kakav ga je upit dao, pa za fajl koji čita čovek `jsonb_pretty(...)` oko vrednosti daje redove i uvlačenje. On, doduše, prima `jsonb`, a `jsonb` drži ključeve objekta svojim redom (kraći ključevi prvo), ne redom kojim ih je upit napisao.

## Slanje samo onoga što je novo

[Posao koji šalje u RabbitMQ](/sr/reports#slanje-u-rabbitmq) može da šalje samo fakture koje još nisu otišle: funkcija izveštaja ih uzme, obeleži kao poslate i vrati kao JSON, sve u jednoj naredbi. Tabeli treba kolona koja kaže kada je red poslat, ovde `poslato` (datum i vreme), prazna za red koji još nije otišao.

```sql
create or replace function fakture_za_slanje()
returns json
language sql as $$
  with poslate as (
    update faktura
       set poslato = now()
     where poslato is null
    returning id, broj, datum, partner, iznos
  )
  select json_agg(json_build_object(
           'id',      f.id,
           'broj',    f.broj,
           'datum',   f.datum,
           'partner', p.naziv,
           'iznos',   f.iznos) order by f.datum, f.broj)
  from poslate f
  left join partner p on p.id = f.partner
$$;
```

Upit JSON izveštaja je onda samo:

```sql
select fakture_za_slanje()
```

Zašto ovo radi:

- **Ovde nema `coalesce`.** Kad nema ničeg novog, `json_agg` daje `NULL`, a za RabbitMQ posao to znači da nema šta da se pošalje: poruka ne ide, a pokretanje je uspešno. Sa `'[]'` bi primalac pri svakom pokretanju dobijao praznu poruku.
- **Obeležavanje i poruka su jedna transakcija.** RabbitMQ posao izvrši izveštaj i pošalje poruku pre nego što se išta commit-uje. Kad poruka ne stigne u red, pokretanje ne prođe i `update` se poništi: `poslato` ostaje prazno, pa sledeće pokretanje šalje iste fakture.
- **Funkcija nije `stable`.** Funkcija koja menja redove mora ostati `volatile`, a to je kad se ništa ne napiše.
- **Dva pokretanja u isto vreme nikad ne uzmu istu fakturu.** Drugi `update` čeka redove koje je prvi zaključao, a onda vidi da `poslato` više nije prazno.

::: warning Samo za RabbitMQ posao
Svako pokretanje ovog izveštaja obeleži fakture koje vrati, ko god da ga pokrene:

- **Pokretanje na strani izveštaja** ih obeleži, i one nikad ne odu u RabbitMQ. Takav izveštaj se ne pokreće rukom; dovoljno je da njegovu grupu ne dobije niko kome ne treba.
- **Posao koji šalje poštom ili upisuje u fajl** commit-uje izveštaj pre nego što se napravi poruka ili fajl, pa poruka koja ne ode ostavlja fakture obeležene, a neposlate. Samo RabbitMQ posao drži obeležavanje i poruku zajedno.
- **REST API izveštaja** ih takođe obeleži, za onoga ko ga pozove.
:::

**Ostaje jedan redak slučaj:** RabbitMQ potvrdi poruku, a commit posle toga ne uspe — baza padne baš u tom trenutku. Poruka je tada otišla, obeležavanje se poništilo, pa sledeće pokretanje ponovo šalje iste fakture, u novoj poruci sa novim id-jem. Primalac koji ne sme dva puta da proknjiži fakturu prepoznaje je po njenom `id`.

## Izveštaj koji menja podatke

Izveštaj tipa **UPDATE upit ili procedura** drži jedan `CALL`, `UPDATE`, `INSERT` ili `DELETE`. Parametre prima na isti način i izvršava se u jednoj transakciji. Kao [posao](/sr/reports#poslovi-izvestaj-koji-ide-sam) ide po rasporedu, pa je to mesto za zatvaranje perioda, čišćenje ili noćno preračunavanje:

```sql
call faktura_zatvori_mesec(cast(:mesec as date))
```

```sql
update faktura
   set status = 'ZAKASNELA'
 where not placeno
   and datum_dospeca < current_date
   and status <> 'ZAKASNELA'
```

## Jasper izveštaji

Jasper izveštaj drži upit u `.jasper` fajlu, prevedenom u Jaspersoft Studiju. Šifra parametra u Formuviji je naziv parametra izveštaja, napisan tačno kako tamo stoji, sa velikim slovima. Parametar koji preveden izveštaj ne nosi se odbija, a parametri koje JasperReports postavlja sam se ne računaju.

Parametar izveštaja iz [grupe izveštaja](/sr/reports) koji nosi `id` se u izveštaju postavlja kao `java.lang.Object` i u njegovom upitu se kaže šta je, kao i svuda:

```sql
select * from faktura where partner = cast($P{partner} as uuid)
```

Jezik osobe koja pokreće izveštaj predaje se kao `REPORT_LOCALE`, pa tekstovi iz resource bundle-a u izveštaju (`$R{...}`) i formati datuma i brojeva prate jezik aplikacije.

### Jasper izveštaj nad jednim zapisom

Izveštaj vezan za tabelu u [Modelu](/sr/model#izvestaji) pravi se nad zapisom nad kojim se izabere. Njegov `.jasper` fajl mora da ima parametar **`id` tipa `java.lang.String`**, inače se odbija. Formuvia mu predaje `id` zapisa, a upit tekst pretvara u `uuid`:

```sql
select f.broj, f.datum, f.iznos, p.naziv as partner
from faktura f
left join partner p on p.id = f.partner
where f.id = $P{id}::uuid
```

Stavke fakture dolaze iz podtabele preko `parent`, u istom upitu ili u podizveštaju koji dobije prosleđen `$P{id}`:

```sql
select s.proizvod, s.kolicina, s.cena, s.iznos
from faktura_stavka s
where s.parent = $P{id}::uuid
order by s.proizvod
```
