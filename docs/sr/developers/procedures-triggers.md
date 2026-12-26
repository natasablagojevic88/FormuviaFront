# Procedure i trigeri

I jedno i drugo se dodaje tabeli u [Modelu](/sr/model#procedure), i oboje se prvo piše u bazi. Formuvia nudi samo ono što baza već ima. Primeri koriste tabele iz [Vaše tabele u bazi](/sr/developers/database).

## Procedure tabele

Procedura tabele je posao nad **jednim zapisom** koji neko pokrene ručno: preračunavanje dokumenta, zatvaranje, slanje dalje. U aplikaciji stoji u ⋯ meniju reda i pored *Sačuvaj* u dijalogu za unos. Nudi se onome ko sme da **menja** zapise tabele.

Server je poziva ovako, sa `id` zapisa:

```sql
call vasa_procedura(?)
```

Ugovor:

- To je **procedura** (`create procedure`), ne funkcija. Nude se samo procedure.
- Prima **jedan parametar tipa `uuid`**: `id` zapisa.
- Stoji u šemi Formuvijinih tabela (vidi [Gde stoje vaše funkcije](/sr/developers/database#gde-stoje-vase-funkcije)).
- Izvršava se u jednoj transakciji. Ako podigne grešku, ništa od onoga što je uradila ne ostaje, a osoba vidi poruku.
- Dok nad zapisom ili nad zapisom iznad njega teče proces, procedure tabele ne mogu da se pokrenu nad njim: zapis menja samo proces.

Iznos fakture iz njenih stavki:

```sql
create or replace procedure faktura_preracunaj(p_id uuid)
language plpgsql
as $$
begin
  update faktura f
     set iznos = coalesce((select sum(s.iznos)
                           from faktura_stavka s
                           where s.parent = f.id), 0)
   where f.id = p_id;
end;
$$;
```

Označavanje fakture kao plaćene, odbijeno kad nema šta da se plati:

```sql
create or replace procedure faktura_placena(p_id uuid)
language plpgsql
as $$
begin
  if not exists (select 1 from faktura where id = p_id and iznos > 0) then
    raise exception 'fakturaNemaZaPlacanje';
  end if;

  update faktura set placeno = true, status = 'PLACENA' where id = p_id;
end;
$$;
```

Posle procedure lista i dijalog ponovo čitaju zapis, pa se ono što je promenila vidi odmah.

## Trigeri

Triger je funkcija koju **sama baza** izvršava kad god se piše red tabele, bez obzira ko ga piše i odakle: forma za unos, ćelija liste, uvoz, procedura, drugi triger. Ništa u Formuviji ga ne pokreće ručno. Koristite ga za ono što mora da važi svaki put.

Iz polja trigera u Modelu Formuvia pravi:

```sql
create or replace trigger <naziv>
  <before | after> <insert | update | insert or update | delete | insert or update or delete>
  on <tabela>
  for each row
  [when (<uslov>)]
  execute function <funkcija>();
```

Ugovor:

- Funkcija **vraća `trigger`** i nema parametre. Nude se samo takve funkcije.
- Radi nad `NEW` (red koji se piše) i `OLD` (red kakav je bio). `TG_OP` kaže šta ga je pokrenulo: `INSERT`, `UPDATE` ili `DELETE`.
- **Pre** upisa funkcija može da promeni `NEW` i da ga vrati, ili da odbije upis greškom. Povratna vrednost je bitna: `return NEW` zadržava red, a `return null` ga tiho preskače. **Posle** upisa povratna vrednost se zanemaruje (obično `return null`).
- **Uslov** se piše bez `WHEN` i bez zagrada, na primer `NEW.iznos <> OLD.iznos`. `NEW` postoji samo za unos i izmenu, `OLD` samo za izmenu i brisanje. Ako je prazan, triger se izvršava za svaki red.
- **Naziv** ima mala slova, cifre i donju crtu, i počinje slovom. `create_audit` i `table_listen` su Formuvijini. Kad dva trigera stoje na istom trenutku, baza ih izvršava abecednim redom naziva.
- Skidanje trigera u Modelu **briše ga iz baze**. Funkcija ostaje.

Ono što triger upiše odmah je u zapisu. Dijalog za unos se posle čuvanja ponovo popunjava, pa se vrednost koju je upisala baza vidi bez traženja.

### Broj za svaku novu fakturu

*Kada*: pre, *Na*: unos, *Uslov*: `NEW.broj is null`. Sekvenca nikad ne da isti broj dvaput, ni dvoma ljudima koji čuvaju u istom trenutku:

```sql
create sequence if not exists faktura_broj_seq;

create or replace function faktura_broj()
returns trigger
language plpgsql
as $$
begin
  NEW.broj := to_char(coalesce(NEW.datum, current_date), 'YYYY')
              || '-' || nextval('faktura_broj_seq');
  return NEW;
end;
$$;
```

### Iznos fakture prati njene stavke

Na podtabeli `faktura_stavka`. *Kada*: posle, *Na*: unos, izmena ili brisanje:

```sql
create or replace function faktura_stavka_zbir()
returns trigger
language plpgsql
as $$
declare
  faktura_id uuid;
begin
  if TG_OP = 'DELETE' then
    faktura_id := OLD.parent;
  else
    faktura_id := NEW.parent;
  end if;

  update faktura
     set iznos = coalesce((select sum(iznos)
                           from faktura_stavka
                           where parent = faktura_id), 0)
   where id = faktura_id;

  return null;
end;
$$;
```

### Plaćena faktura ne može da se menja

*Kada*: pre, *Na*: izmena, *Uslov*: `OLD.placeno`:

```sql
create or replace function faktura_placena_zakljucana()
returns trigger
language plpgsql
as $$
begin
  raise exception 'fakturaJePlacena';
end;
$$;
```

### Ko piše

Server postavlja korisnika i adresu na početku svake transakcije. Triger može da ih pročita, na primer da obeleži zapis:

```sql
NEW.izmenio := nullif(current_setting('app.app_user_id', true), '')::uuid;
```

Vrednost je `id` korisnika u tabeli `appuser`. Van Formuvie (na primer u `psql`-u) podešavanje je prazno, pa izraz daje `null`.

### Javljanje drugom sistemu

Triger ne sme da poziva drugi sistem preko HTTP-a: poziv ne može da se povuče ako se čuvanje poništi. Umesto toga upiše poruku u outbox, a posao je pošalje. Vidi [Pozivanje drugog sistema iz SQL-a](/sr/developers/http-from-sql#javljanje-drugom-sistemu-da-se-nesto-desilo).

## Greška koju korisnik razume

Tekst iz `raise exception` postaje poruka koju osoba vidi. Pre prikaza server ga traži u svojim prevodima, pa tekst može biti jedno od dvoje:

- **običan tekst**: `raise exception 'Faktura je plaćena i ne može da se menja.'` prikazuje se kako je napisan, na svakom jeziku;
- **ključ**: `raise exception 'fakturaJePlacena'` prikazuje se preveden na jezik aplikacije, kad ključ postoji.

Svoje ključeve upišite na ekranu [Administracija / Prevodi](/sr/administration#prevodi): ključ, `fakturaJePlacena`, i njegov tekst na svakom jeziku. Mogu da idu i u folder van WAR-a zadat sa `resource.bundle.path` i `resource.bundle.file.prefix` (vidi README servera), po jedan fajl za svaki jezik:

```properties
# moji_tekstovi_sr_Latn_RS.properties
fakturaJePlacena=Faktura je plaćena i ne može da se menja.
fakturaNemaZaPlacanje=Na ovoj fakturi nema šta da se plati.
```

```properties
# moji_tekstovi_en_US.properties
fakturaJePlacena=The invoice is paid and cannot be changed.
fakturaNemaZaPlacanje=There is nothing to pay on this invoice.
```

Koristi se samo poruka greške. `detail` i `hint` iz `raise exception ... using` se ne prikazuju.
