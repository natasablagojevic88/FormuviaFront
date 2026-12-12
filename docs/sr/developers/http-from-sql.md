# Pozivanje drugog sistema iz SQL-a

Ponekad vaš SQL treba da razgovara sa drugim sistemom: da pošalje fakturu knjigovodstvenom programu, da proveri broj kod spoljnog servisa, da javi partneru da je stigla porudžbina. PostgreSQL sam ne govori HTTP. **Ekstenzija `http`** ga tome uči: sa njom funkcija ili procedura šalje zahtev i čita odgovor.

Drugi sistem može da bude i druga Formuvia, preko [REST API-ja njene tabele](/sr/rest-api). Primeri niže rade upravo to. Koriste tabele iz [Vaše tabele u bazi](/sr/developers/database).

## Instalacija ekstenzije

Ekstenzija se instalira na **serveru baze**, jednom, i to radi administrator baze:

1. Instalirajte paket ekstenzije za svoju verziju PostgreSQL-a, na primer `postgresql-18-http` iz PostgreSQL apt repozitorijuma.
2. U bazi Formuvie, kao superuser:

```sql
create extension http;
```

3. Proverite da server baze sme da dođe do adresa koje će pozivati: firewall ili proxy između zaustavlja poziv.

Funkcije ekstenzije se ne pojavljuju u izborima Formuvie: nisu procedure, funkcije trigera ni funkcije koje vraćaju `json`.

## Šta ekstenzija daje

| Funkcija | Šta radi |
|---|---|
| `http_get(url)` | `GET` |
| `http_post(url, telo, content_type)` | `POST` sa telom |
| `http_put(url, telo, content_type)` | `PUT` sa telom |
| `http_delete(url)` | `DELETE` |
| `http(zahtev)` | bilo koji zahtev, i **sa zaglavljima** |

Svaka vraća `http_response` sa `status`, `content_type`, `headers` i `content` (telo odgovora, kao tekst).

Poziv sa ključem u zaglavlju pravi se sa `http(...)`, od metode, adrese, zaglavlja, tipa i tela:

```sql
select r.status, r.content
from http((
  'POST',
  'https://partner.example.com/api/orders',
  array[http_header('Authorization', 'Bearer <ključ>')],
  'application/json',
  '{"broj":"2026-001"}'
)::http_request) r;
```

Tri stvari treba znati:

- **Status greške nije greška.** Odgovor `400` ili `500` vraća se kao svaki drugi, pa `status` proverite sami.
- **Poziv koji se nije desio jeste greška.** Ako adresa ne postoji ili druga strana ne odgovori na vreme, baza baca grešku, pa se poništava cela radnja Formuvie i osoba vidi tehničku poruku ekstenzije. Uhvatite je i bacite [grešku koju korisnik razume](/sr/developers/procedures-triggers#greska-koju-korisnik-razume).
- **Postavite vremensko ograničenje.** Bez njega poziv ka serveru koji ne odgovara može dugo da drži radnju. `perform http_set_curlopt('CURLOPT_TIMEOUT', '5');` postavlja pet sekundi. Podešavanje važi za konekciju, a Formuvia ponovo koristi svoje konekcije, pa ga postavite na početku **svake** funkcije koja poziva i ne računajte na ono što je postavila neka ranija.

## Zamka: poziv ne može da se povuče

Svaka radnja Formuvie ide u **jednoj transakciji**: čuvanje zapisa, korak procesa, pokretanje posla. Vaše procedure i trigeri rade unutar nje. Ako bilo šta u njoj padne, baza poništava sve, ali **zahtev koji je već poslat ostaje poslat.** Drugi sistem tada ima fakturu koja u Formuviji ne postoji.

A dok poziv čeka odgovor, i transakcija čeka sa njim: osoba čeka na *Sačuvaj*, a zapis ostaje zaključan.

Zato:

| Gde | Pozivati? |
|---|---|
| [Procedura tabele](/sr/developers/procedures-triggers#procedure-tabele), procedura procesa | **da**: osoba ju je pokrenula i čeka je, a greška s pravom zaustavlja posao |
| [JSON izveštaj](/sr/developers/report-sql#json-izvestaj), SELECT izveštaj | **da**, za čitanje |
| [Izveštaj koji menja podatke](/sr/developers/report-sql#izvestaj-koji-menja-podatke) kao posao | **da**: mesto za slanje onoga što čeka u outbox-u (niže) |
| [Funkcija iza polja](/sr/developers/form-sql#funkcija-iza-polja) | samo za čitanje, sa kratkim ograničenjem: radi pri svakoj promeni polja, a forma je čeka |
| Podrazumevana vrednost, lista vrednosti | bolje ne: rade svaki put kad se forma otvori |
| [Triger](/sr/developers/procedures-triggers#trigeri) | **ne**: upišite poruku u outbox, a neka je pošalje posao |

## Slanje zapisa na zahtev

Procedura tabele *Fakture* koja šalje fakturu knjigovodstvenom programu — ovde drugoj Formuviji — i obeležava je kao poslatu.

Adresa i ključ se čuvaju u posebnoj tabeli, napravljenoj običnim SQL-om, ne u Modelu. Tako se ključ menja na jednom mestu i ne stoji u kodu svake procedure:

```sql
create table if not exists integration_key (
  name  text primary key,
  url   text not null,
  token text not null
);

insert into integration_key (name, url, token)
values ('knjigovodstvo', 'https://knjigovodstvo.example.com/api/execute/rest-api/<adresa ključa>', '<ključ>');
```

Procedura. Šalje fakturu u obliku koji očekuje [REST API tabele](/sr/rest-api#dodavanje-zapisa):

```sql
create or replace procedure faktura_posalji(p_id uuid)
language plpgsql
as $$
declare
  k integration_key%rowtype;
  f faktura%rowtype;
  r http_response;
begin
  select * into k from integration_key where name = 'knjigovodstvo';
  select * into f from faktura where id = p_id;

  perform http_set_curlopt('CURLOPT_TIMEOUT', '5');

  begin
    r := http((
      'POST',
      k.url,
      array[http_header('Authorization', 'Bearer ' || k.token)],
      'application/json',
      json_build_object('broj', f.broj, 'datum', f.datum, 'iznos', f.iznos)::text
    )::http_request);
  exception when others then
    raise exception 'fakturaSlanjeBezOdgovora';
  end;

  if r.status <> 200 then
    raise exception 'fakturaSlanjeOdbijeno';
  end if;

  update faktura set status = 'POSLATA' where id = p_id;
end;
$$;
```

Dodajte je tabeli u Modelu pod *Procedure*, a dva ključa stavite u tekstove instalacije. Neka poziv bude **poslednje** što u proceduri može da pođe naopako: šta god padne posle njega, faktura je već otišla.

## Javljanje drugom sistemu da se nešto desilo

Nova faktura treba sama da stigne do knjigovodstva, a da niko ništa ne pritisne. Triger je očigledno mesto, ali triger ne sme da poziva (vidi [zamku](#zamka-poziv-ne-moze-da-se-povuce)). Umesto toga triger upiše poruku u **outbox**, a **posao** pošalje ono što tamo čeka. Poruka upisana u transakciji koja se poništi nestaje zajedno sa njom, pa se šalje samo ono što je stvarno sačuvano.

Outbox, posebna tabela:

```sql
create table if not exists outbox (
  id         bigint generated always as identity primary key,
  target     text not null,
  payload    json not null,
  created    timestamptz not null default now(),
  sent       timestamptz,
  attempts   integer not null default 0,
  last_error text
);
```

Triger na *Fakture* — *Kada*: posle, *Na*: unos:

```sql
create or replace function faktura_u_outbox()
returns trigger
language plpgsql
as $$
begin
  insert into outbox (target, payload)
  values ('knjigovodstvo',
          json_build_object('broj', NEW.broj, 'datum', NEW.datum, 'iznos', NEW.iznos));
  return null;
end;
$$;
```

Procedura koja šalje. Svaka poruka se pokušava zasebno: ona koja ne prođe se zapiše i ne zaustavlja ostale.

```sql
create or replace procedure outbox_send()
language plpgsql
as $$
declare
  m outbox%rowtype;
  k integration_key%rowtype;
  r http_response;
begin
  perform http_set_curlopt('CURLOPT_TIMEOUT', '5');

  for m in
    select * from outbox
    where sent is null and attempts < 10
    order by id
    limit 100
    for update skip locked
  loop
    select * into k from integration_key where name = m.target;
    begin
      r := http((
        'POST',
        k.url,
        array[http_header('Authorization', 'Bearer ' || k.token)],
        'application/json',
        m.payload::text
      )::http_request);

      if r.status between 200 and 299 then
        update outbox set sent = now() where id = m.id;
      else
        update outbox
           set attempts = attempts + 1,
               last_error = r.status || ' ' || left(r.content, 500)
         where id = m.id;
      end if;
    exception when others then
      update outbox set attempts = attempts + 1, last_error = sqlerrm where id = m.id;
    end;
  end loop;
end;
$$;
```

Pokreće se kao [posao](/sr/reports#poslovi-izvestaj-koji-ide-sam) izveštaja tipa **UPDATE upit ili procedura**, na svakih nekoliko minuta:

```sql
call outbox_send()
```

- Poruka koja nije prošla deset puta ostaje u outbox-u sa svojim `last_error`, da se pogleda. Izveštaj nad `outbox` pokazuje šta čeka i šta nije prošlo.
- Poruka može da stigne **dva puta**: ako pokretanje posla padne pošto je poziv već otišao, poruka nije obeležena kao poslata i ide ponovo sledeći put. Neka druga strana prepozna ponovljenu, na primer po broju fakture.
- `limit 100` drži jedno pokretanje kratkim, jer je transakcija posla otvorena dok poziva.

## Čitanje iz drugog sistema u izveštaju

JSON izveštaj može da pokaže šta drugi sistem odgovori, svaki put kad se izveštaj otvori:

```sql
select content::json from http_get('https://kursevi.example.com/danas')
```

Strana izveštaja čeka dok drugi sistem odgovara.

## Imajte na umu

- Pozivajte samo adrese preko `https`: ključ putuje u zaglavlju.
- Ko može da čita funkcije baze, može da pročita i ključ upisan u neku od njih. Ključeve držite u tabeli kao što je `integration_key`, da se ne prepisuju u svaku funkciju.
- Ekstenzija poziva sa **servera baze**, ne sa servera Formuvie. Adrese moraju da budu dostupne odande.
