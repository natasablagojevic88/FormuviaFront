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

Parametar koji nosi `id` se u izveštaju postavlja kao `java.lang.Object` i u njegovom upitu se kaže šta je, kao i svuda:

```sql
select * from faktura where partner = cast($P{partner} as uuid)
```

Jezik osobe koja pokreće izveštaj predaje se kao `REPORT_LOCALE`, pa tekstovi iz resource bundle-a u izveštaju (`$R{...}`) i formati datuma i brojeva prate jezik aplikacije.

### Jasper izveštaj nad jednim zapisom

Izveštaj vezan za tabelu u [Modelu](/sr/model#izvestaji) pravi se nad zapisom nad kojim se izabere. Njegov `.jasper` fajl mora da ima parametar **`id` tipa `java.lang.Object`**, inače se odbija. Formuvia mu predaje `id` zapisa:

```sql
select f.broj, f.datum, f.iznos, p.naziv as partner
from faktura f
left join partner p on p.id = f.partner
where f.id = cast($P{id} as uuid)
```

Stavke fakture dolaze iz podtabele preko `parent`, u istom upitu ili u podizveštaju koji dobije prosleđen `$P{id}`:

```sql
select s.proizvod, s.kolicina, s.cena, s.iznos
from faktura_stavka s
where s.parent = cast($P{id} as uuid)
order by s.proizvod
```
