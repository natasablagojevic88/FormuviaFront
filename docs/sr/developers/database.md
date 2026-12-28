# Vaše tabele u bazi

Svaka tabela napravljena u [Modelu](/sr/model) je prava PostgreSQL tabela, pa se čita i piše običnim SQL-om. Ova strana kaže šta Formuvia pravi, da vaši upiti, funkcije i procedure pogode prave nazive. Navodi i svako mesto u Formuviji gde se piše SQL.

Primeri koriste tabelu faktura sa stavkama i šifarnik partnera:

| U Modelu | Šifra tabele | Polja (nazivi kolona) |
|---|---|---|
| tabela *Partneri* (šifarnik) | `partner` | `sifra`, `naziv`, `dani_placanja` |
| tabela *Fakture* | `faktura` | `broj`, `datum`, `datum_dospeca`, `partner` (veza na *Partneri*), `osnovica`, `stopa`, `porez`, `iznos`, `placeno`, `status` |
| podtabela *Stavke* ispod *Fakture* | `faktura_stavka` | `proizvod`, `kolicina`, `cena`, `iznos` |

## Šta Formuvia pravi

- **Tabela** dobija ime po **šifri** tabele u Modelu (`faktura`). Šifra ne može da se promeni posle pravljenja tabele.
- **`id`** je primarni ključ: `uuid`, koji baza popunjava sa `uuidv7()`, pa vaš `insert` može da ga izostavi.
- **Podtabela** dobija još jednu kolonu, `parent uuid not null`, sa stranim ključem na `id` tabele iznad nje i indeksom. Redovi `faktura_stavka` pripadaju fakturi preko `parent`.
- **Svako polje** je kolona sa **nazivom kolone** iz Dizajna forme (`datum_dospeca`). Tip prati tip podatka polja:

| Tip podatka polja | Tip kolone |
|---|---|
| Tekst | `varchar(n)`, sa dužinom zadatom na polju |
| Dugačak tekst | `text` |
| Ceo broj | `integer` ili `bigint` |
| Decimalni broj | `numeric(p, s)`, sa dužinom i decimalama zadatim na polju |
| Datum / datum i vreme / vreme | `date` / `timestamp` / `time` |
| Da / Ne | `boolean` |
| Veza na šifarnik | `uuid`, strani ključ na `id` tabele šifarnika (`fk_faktura_partner`) |
| Fajl | `uuid`, strani ključ na `model_file`, tabelu sa nazivom i tipom svakog poslatog fajla |

**Veza na šifarnik** zato čuva `id` zapisa, nikad njegov opis. Za opis se spaja šifarnik:

```sql
select f.broj, f.datum, p.naziv as partner, f.iznos
from faktura f
left join partner p on p.id = f.partner
where not f.placeno
order by f.datum_dospeca;
```

Podtabela se spaja preko `parent`:

```sql
select f.broj, count(s.id) as stavki, sum(s.iznos) as ukupno
from faktura f
left join faktura_stavka s on s.parent = f.id
group by f.id, f.broj;
```

## Trigeri koje Formuvia stavlja na svaku tabelu

Na svakoj tabeli iz Modela stoje dva trigera, i Formuvia odbija vaš triger sa bilo kojim od ta dva imena:

- **`create_audit`** upisuje svaki unos, izmenu i brisanje u tabelu **`track`**, koju čita panel *Istorija*. Jedan red po promeni ima ove kolone:
  - `table_name`, `data_id` (`id` zapisa) i `action`;
  - `old_data` i `new_data`, ceo red pre i posle, kao JSON u kolonama tipa `text` (za čitanje polja pretvorite ih sa `::jsonb`);
  - `date_time`, `app_user` i `ip_address`, koje baza popunjava iz podešavanja koja server postavi na početku svake transakcije (`app.app_user_id`, `app.ip_address`).

  Izmena koja ništa ne menja se ne upisuje.
- **`table_listen`** šalje `pg_notify('listen_<tabela>')`, pa server sazna da se tabela promenila. Liste vrednosti koje iz nje dolaze se tada čitaju ponovo.

Promene koje napravi vaš SQL prolaze kroz iste trigere: vide se u istoriji, sa korisnikom operacije koja je pokrenula vaš SQL.

```sql
-- iznos jedne fakture kroz vreme
select t.date_time, t.action,
       t.old_data::jsonb ->> 'iznos' as bilo,
       t.new_data::jsonb ->> 'iznos' as postalo
from track t
where t.table_name = 'faktura'
  and t.data_id = '0193f8a2-0000-7000-8000-000000000001'
order by t.date_time;
```

## Gde stoje vaše funkcije

Formuvia u svojim izbornicima nudi samo funkcije i procedure iz **trenutne šeme** svoje konekcije, one u kojoj su njene tabele. Formuvijine pomoćne funkcije (`create_audit`, `table_listen` i slične) drže se u posebnoj šemi, pa se u tim spiskovima nikad ne pojavljuju.

Izbornici prikazuju i samo rutine prave vrste: proceduru za *Proceduru*, funkciju koja vraća `trigger` za triger, funkciju koja vraća `json` za polje. Rutina koju ste upravo napravili pojavljuje se sledeći put kad se izbornik otvori.

## Svako mesto gde se piše SQL

| Gde | Šta se piše | Šta dobija | Šta vraća | Detalji |
|---|---|---|---|---|
| Dizajn forme: *Podrazumevana vrednost (SQL)* | `SELECT` sa jednom kolonom | u podtabeli `:parent`, inače ništa | vrednost polja novog zapisa | [SQL u formi](/sr/developers/form-sql#podrazumevana-vrednost) |
| Dizajn forme: *Lista vrednosti (SQL)* | `SELECT` sa dve kolone | ništa | vrednost i tekst | [SQL u formi](/sr/developers/form-sql#lista-vrednosti) |
| Dizajn forme: *Vrednost koju izračunava baza* | funkcija `json → json` | zapis kako je unet | izmenjena polja | [SQL u formi](/sr/developers/form-sql#funkcija-iza-polja) |
| Model: *Procedure* | procedura | `id` zapisa | – | [Procedure i trigeri](/sr/developers/procedures-triggers#procedure-tabele) |
| Model: *Trigeri* | funkcija `returns trigger` + uslov | `NEW`, `OLD` | red, ili `null` | [Procedure i trigeri](/sr/developers/procedures-triggers#trigeri) |
| Model: *Izveštaji* (Jasper nad zapisom) | upit unutar `.jasper` | `$P{id}`, `id` zapisa | PDF | [Upiti izveštaja](/sr/developers/report-sql#jasper-izvestaj-nad-jednim-zapisom) |
| Proces: početna / završna procedura | procedura | `id` pokretanja | – | [Procesi u SQL-u](/sr/developers/processes-sql) |
| Proces: korak *Procedura*, procedura posle zadatka | procedura | `id` koraka | – | [Procesi u SQL-u](/sr/developers/processes-sql) |
| Proces: *Uslov za ulazak (SQL)* | `SELECT` sa jednim `boolean` | `:kolona` zapisa | uđi ili preskoči | [Procesi u SQL-u](/sr/developers/processes-sql#uslov-za-ulazak) |
| Proces: naslov i tekst obaveštenja | tekst sa `#kolona#` | zapis | – | [Procesi u SQL-u](/sr/developers/processes-sql#polja-zapisa-u-obavestenju) |
| Izveštaj: *SELECT upit* | `SELECT` sa `:parametrima` | vrednosti parametara | redovi | [Upiti izveštaja](/sr/developers/report-sql) |
| Izveštaj: *SELECT upit koji vraća JSON* | `SELECT` sa `:parametrima` koji daje jedan red sa jednom JSON vrednošću | vrednosti parametara | JSON | [Upiti izveštaja](/sr/developers/report-sql#json-izvestaj) |
| Izveštaj: *UPDATE upit ili procedura* | jedan `CALL`, `UPDATE`, `INSERT` ili `DELETE` sa `:parametrima` | vrednosti parametara | – | [Upiti izveštaja](/sr/developers/report-sql#izvestaj-koji-menja-podatke) |
| Izveštaj: *Jasper izveštaj* | upit unutar `.jasper` | `$P{sifra}` parametara | PDF | [Upiti izveštaja](/sr/developers/report-sql#jasper-izvestaji) |
| Parametar izveštaja: podrazumevana vrednost, lista vrednosti | kao u Dizajnu forme | ništa | – | [Upiti izveštaja](/sr/developers/report-sql#podrazumevana-vrednost-i-lista-vrednosti-parametra) |

Svako od ovih mesta može i da pozove drugi sistem preko HTTP-a, ekstenzijom `http` za PostgreSQL. Gde je to bezbedno, a gde nije, piše u [Pozivanje drugog sistema iz SQL-a](/sr/developers/http-from-sql).

Svaki upit upisan u polje Formuvie proverava se pri čuvanju: mora biti jedan `SELECT`, `select *` se odbija, a broj kolona mora biti tačan. Upit izveštaja se proverava blaže: mora biti jedna naredba one vrste koju tip izveštaja dozvoljava, a `select *` je tu dozvoljen.

Formuvia svaki od ovih upita čita svojim SQL parserom pre nego što ga baza vidi, da bi ga proverila i ubacila `:parametre`. Taj parser golo `number` smatra rečju SQL-a, iako PostgreSQL to ne radi. Kolona nazvana `number` se zato piše sa tabelom ispred, `f.number`, ili pod dvostrukim navodnicima, `"number"`. Inače se upit odbija kao neispravan, iako radi u `psql`-u.
