# Procesi u SQL-u

[Proces](/sr/processes) se crta u dizajneru, ali njegov posao može da se radi u bazi:
- procedure koje se izvršavaju na početku, na kraju, kao poseban korak i posle odluke o zadatku;
- uslovi koji odlučuju da li se ulazi u korak;
- polja zapisa ubačena u tekst obaveštenja.

Ova strana kaže šta svako od toga dobija i gde proces drži svoje stanje. Primeri koriste tabele iz [Vaše tabele u bazi](/sr/developers/database).

## Gde se čuva pokretanje

Svako pokretanje procesa nad zapisom je jedan red tabele **`bpm_process_execute`**. Svaki korak u koji pokretanje uđe je jedan red tabele **`bpm_process_execute_item`**.

| `bpm_process_execute` | |
|---|---|
| `id` | pokretanje |
| `model` | proces (`bpm_model.id`) |
| `data_id` | `id` zapisa nad kojim proces teče |
| `execute_time`, `end_time` | kada je počelo, kada se završilo (`null` dok teče) |
| `active` | `true` dok teče |

| `bpm_process_execute_item` | |
|---|---|
| `id` | korak ovog pokretanja |
| `process_execute` | pokretanje (`bpm_process_execute.id`) |
| `bpm_item` | korak dizajna (`bpm_item.id`, sa `name` i `type`) |
| `parent` | korak iz kog se došlo; za prebačen zadatak, zadatak sa kog je prebačen |
| `enter_time`, `end_time` | kada se ušlo i izašlo |
| `status` | `ACTIVE`, `ACCEPT`, `REJECT`, `FORWARD`, `END`, `SKIPPED` ili `ERROR` |
| `task_user`, `task_group` | kome je zadatak dodeljen |
| `comment` | šta je osoba napisala pri odluci |
| `error` | poruka, kad korak nije uspeo |

Od bilo kog koraka do zapisa na koji se odnosi:

```sql
select e.data_id
from bpm_process_execute_item s
join bpm_process_execute e on e.id = s.process_execute
where s.id = :korak
```

## Procedure

Sve su procedure (`create procedure`) sa **jednim parametrom tipa `uuid`**, a server ih poziva kao `call vasa_procedura(?)`. Šta je taj parametar zavisi od toga gde procedura stoji:

| Gde | Kada se izvršava | Parametar je | Ako ne uspe |
|---|---|---|---|
| **Početna procedura** | odmah pošto se pokretanje napravi, pre prvih koraka | `bpm_process_execute.id` | proces se ne pokreće, a osoba vidi poruku |
| **Završna procedura** | kad proces stigne do nekog svog kraja | `bpm_process_execute.id` | poništava se ono što je dovelo do kraja (pokretanje, ili odluka o zadatku), a osoba vidi poruku |
| Korak **Procedura** | kad proces uđe u taj korak; korak se zatim završava i proces ide dalje | `bpm_process_execute_item.id` tog koraka | njen posao se poništava, korak dobija `ERROR` sa porukom, a proces tu staje **bez** završne procedure |
| **Procedura posle odluke** zadatka | posle prihvatanja ili odbijanja zadatka (ne kad se prebaci), pre nego što proces ide dalje | `bpm_process_execute_item.id` zadatka, čiji je `status` već `ACCEPT` ili `REJECT` | odluka se ne čuva, a osoba vidi poruku |

Početna procedura se izvršava pre nego što se zapis pročita za prve korake, pa ono što ona promeni već vide njihovi uslovi.

### Primeri

Faktura ide na odobrenje kad proces počne:

```sql
create or replace procedure faktura_odobrenje_pocetak(p_pokretanje uuid)
language plpgsql
as $$
begin
  update faktura
     set status = 'NA_ODOBRENJU'
   where id = (select data_id from bpm_process_execute where id = p_pokretanje);
end;
$$;
```

Posle odluke o zadatku faktura je prati:

```sql
create or replace procedure faktura_odobrenje_odluka(p_korak uuid)
language plpgsql
as $$
declare
  v_faktura uuid;
  v_status  varchar;
begin
  select e.data_id, s.status
    into v_faktura, v_status
  from bpm_process_execute_item s
  join bpm_process_execute e on e.id = s.process_execute
  where s.id = p_korak;

  update faktura
     set status = case v_status when 'ACCEPT' then 'ODOBRENA' else 'VRACENA' end
   where id = v_faktura;
end;
$$;
```

Na kraju, poslednja odluka u pokretanju kaže kako se završilo:

```sql
create or replace procedure faktura_odobrenje_kraj(p_pokretanje uuid)
language plpgsql
as $$
declare
  v_poslednja varchar;
begin
  select s.status into v_poslednja
  from bpm_process_execute_item s
  where s.process_execute = p_pokretanje
    and s.status in ('ACCEPT', 'REJECT')
  order by s.end_time desc
  limit 1;

  update faktura
     set status = case v_poslednja when 'ACCEPT' then 'ODOBRENA' else 'ODBIJENA' end
   where id = (select data_id from bpm_process_execute where id = p_pokretanje);
end;
$$;
```

Dok proces teče, zapis ne može da se menja ručno. Ove procedure i polja koja zadatak sme da menja jedini su način da se zapis pomeri.

## Uslov za ulazak

**Uslov za ulazak (SQL)** je `SELECT` sa **jednom** kolonom tipa `boolean`. Pita se kad proces treba da uđe u korak. `true` ulazi u njega, a `false` ili nijedan red ga preskače. Preskočen korak dobija status `SKIPPED`, i ništa posle njega se ne izvršava.

::: warning `null` nije odgovor
Uslov koji vrati `null` obara celu operaciju greškom: proces se ne pokreće, ili se odluka o zadatku ne čuva. Poređenje sa praznim poljem daje `null`, pa ga obavijte u `coalesce(..., false)`.
:::

Polja zapisa se pišu kao `:kolona`, sa nazivima kolona tabele, plus `:id` (i `:parent` u podtabeli). Veza na šifarnik daje `id` zapisa.

```sql
select coalesce(:iznos, 0) > 100000
```

```sql
-- fakture državnim partnerima traže još jedno odobrenje
select exists (select 1 from partner where id = :partner and sifra like 'DRZ%')
```

Parametri nose zapis kakav je pročitan kad je proces počeo, ili kad je odlučeno o poslednjem zadatku i sačuvana njegova polja. Ono što je neka procedura promenila posle toga **nije** u njima. Kad uslov zavisi od takve vrednosti, pročitajte samu tabelu:

```sql
select coalesce((select iznos > 100000 from faktura where id = :id), false)
```

## Polja zapisa u obaveštenju

Naslov i tekst koraka obaveštenja mogu da nose polja zapisa, napisana kao `#kolona#`:

```text
Faktura #broj# čeka vaše odobrenje
```

```text
Faktura #broj# od #datum#, iznos #iznos#.
```

Polje se ubacuje kako je sačuvano, bez formatiranja: datum kao `2026-11-28`, broj kao `184500.00`. Veza na šifarnik se ubacuje kao opis izabranog zapisa, isti tekst koji prikazuje padajuća lista u formi (kolone šifarnika označene za opis); zapis koji šifarnik ne poznaje daje svoj `id`. `#parent#` u podtabeli ostaje `id` zapisa iznad. Naziv koji nije kolona tabele ostaje u tekstu kako je napisan. U tekst obaveštenja, koji se šalje kao HTML, vrednost se ubacuje escape-ovana: `<`, `>`, `&` i navodnici se vide kako su upisani i nikad se ne čitaju kao HTML, a novi red dužeg teksta postaje prelom reda. Naslov je običan tekst, pa u njega vrednost ide kakva jeste.

## Proces nad redom podtabele

Podtabela ima svoje procese, i oni teku nad **jednim njenim redom**, na primer nad jednom stavkom fakture. Sve gore navedeno važi, uz ove razlike:
- `data_id` pokretanja je `id` stavke u `faktura_stavka`, a ne fakture;
- `:id` u uslovu za ulazak je stavka, a `:parent` je faktura kojoj pripada;
- `#kolona#` u obaveštenju uzima kolone stavke.

Stavka preko granice traži odobrenje, osim ako je faktura već plaćena:

```sql
select coalesce(:iznos, 0) > 10000
   and not exists (select 1 from faktura where id = :parent and placeno)
```

Procedura posle odluke označava stavku i preračunava fakturu kojoj pripada:

```sql
create or replace procedure faktura_stavka_odluka(p_korak uuid)
language plpgsql
as $$
declare
  v_stavka uuid;
  v_status varchar;
begin
  select e.data_id, s.status
    into v_stavka, v_status
  from bpm_process_execute_item s
  join bpm_process_execute e on e.id = s.process_execute
  where s.id = p_korak;

  update faktura_stavka
     set odobrena = (v_status = 'ACCEPT')
   where id = v_stavka;

  update faktura f
     set iznos = coalesce((select sum(s.iznos)
                           from faktura_stavka s
                           where s.parent = f.id and s.odobrena), 0)
   where f.id = (select parent from faktura_stavka where id = v_stavka);
end;
$$;
```

Dok proces teče nad stavkom, zaključana je samo ta stavka. Faktura iznad nje i ostale stavke i dalje mogu da se menjaju.
