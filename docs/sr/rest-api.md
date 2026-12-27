# Povezivanje drugog sistema (REST API)

Drugi sistem — veb prodavnica, portal, knjigovodstveni program, program partnera — može da radi sa Formuviom **a da se niko ne prijavljuje**. To radi preko **REST API ključa**: adrese i tajne koje napravite u Formuviji i predate tom sistemu.

Sa ključem drugi sistem može da:

- **čita izveštaj** koji vraća JSON — na primer otvorene fakture partnera ili stanje magacina;
- **dodaje, menja i briše zapise tabele** — na primer prodavnica koja šalje svoje porudžbine u tabelu *Porudžbine*.

Strana ima dva dela. Prvi je za **onoga ko pravi ključeve** u Formuviji. Drugi je za **programera drugog sistema**, i može mu se poslati takav kakav je.

## Kako ide, korak po korak

1. **Napravite ključ** u Formuviji: na izveštaju ili na tabeli, sa napomenom kome je namenjen. Za tabelu birate i šta ključ sme.
2. **Predate poziv**: adresu ključa i sam ključ. Dugmad *Kopiraj* u prozoru daju ceo poziv, spreman za upotrebu.
3. **Drugi sistem poziva** adresu kad god mu treba. Formuvia proverava ključ i radi posao kao da ga je čovek uradio u aplikaciji.
4. **Ukinete ključ** kad sistemu više ne treba. Od tog trenutka njegovi pozivi se odbijaju; ostali ključevi rade i dalje.

## Pravljenje ključa

| Šta drugom sistemu treba | Gde se pravi ključ | Detalji |
|---|---|---|
| da čita podatke | ⋯ → *REST API* na izveštaju vrste **SELECT upit koji vraća JSON** | [Čitanje JSON izveštaja izvan aplikacije](/sr/reports#citanje-json-izvestaja-izvan-aplikacije-rest-api) |
| da upisuje podatke | ⋯ → **REST API** na tabeli u Modelu | [Rad sa tabelom izvan aplikacije](/sr/model#rad-sa-tabelom-izvan-aplikacije-rest-api) |

Ključ tabele kaže **šta sme**: *Da dodaje zapise*, *Da menja zapise*, *Da briše zapise*, u bilo kom spoju, ali bar jedno. Svakom sistemu dajte samo ono što mu treba: prodavnica koja samo šalje porudžbine dobija ključ koji sme samo da dodaje. Šta ključ sme može se promeniti bilo kad prekidačima na samom ključu, i izmena važi od sledećeg poziva.

![REST API ključevi tabele, sa onim što svaki ključ sme i njegovim pozivima](/screenshots/sr/model-rest-api.png)

### Šta se predaje

- **poziv** kopiran dugmetom — u njemu su adresa i ključ;
- **šifre kolona** i šta se u njih upisuje; kopiran poziv već ima sve kolone tabele u telu;
- za ključ sa sertifikatom, sa kojim sertifikatom sistem mora da poziva;
- link na [Za programera drugog sistema](#za-programera-drugog-sistema) niže.

### Kako se ključevi čuvaju

- **Ključ je dozvola.** Uloge tabele ili izveštaja se ne traže, jer niko nije prijavljen. Ko ima ključ, može sve što ključ sme.
- **Jedan ključ za jedan sistem.** U *Čemu služi ključ* upišite ko ga je dobio. Kad jedan sistem prestane, ukida se samo njegov ključ.
- **Ključ predajte kao što biste predali lozinku**, ne u javnom kanalu.
- Ključ može da nosi i **sertifikat** servera koji ga koristi; takav ključ prolazi samo kad poziv dođe sa tim sertifikatom. Vidi [Sertifikat uz ključ](/sr/jobs#sertifikat-uz-kljuc).
- Ključ ne ističe. Ključ koji je možda procureo menja se ovako: napravite nov ključ, predajte ga, i tek onda obrišite stari.
- U [istoriji](/sr/tables#sta-jos-red-moze) zapisa upisanog preko ključa izmena nema korisnika, samo adresu računara sa kog je došla.

## Za programera drugog sistema

### Svaki poziv

| | |
|---|---|
| **Adresa** | `https://vas-server/api/execute/rest-api/<adresa ključa>`, kopirana iz Formuvie kakva jeste |
| **Zaglavlje** | `Authorization: Bearer <ključ>` |
| **Zaglavlje** | `Content-Type: application/json`, kad god poziv ima telo |
| **Zaglavlje**, nije obavezno | `X-Language: en-US`, `sr-Latn-RS` ili `sr-RS` — jezik poruka o greškama; bez njega jezik podešen na serveru |

- Jedan poziv radi **jednu stvar**: čita jedan izveštaj, ili dodaje, menja ili briše **jedan zapis**.
- Poziv se šalje **sa servera ili iz programa**, ne iz JavaScript-a na veb strani. Strana u pregledaču bi pokazala ključ svakome ko je otvori, a Formuvia ionako ne dozvoljava pozive sa strana drugih sajtova.
- Koristite `https`. Ključ putuje u zaglavlju, a preko običnog `http` mogao bi da ga pročita svako usput.

### Čitanje izveštaja

`POST` na adresu ključa. Telo nosi parametre izveštaja, po njihovoj šifri; parametar koji se ne pošalje ostaje prazan, a bez ijednog parametra telo može i da se izostavi.

```bash
curl -X POST \
  -H "Authorization: Bearer <ključ>" \
  -H "Content-Type: application/json" \
  -d '{"datum_od":"2026-01-01","datum_do":"2026-03-31"}' \
  https://vas-server/api/execute/rest-api/<adresa ključa>
```

Odgovor je `200` sa JSON-om koji izveštaj napravi — istim koji pokazuje njegova strana u Formuviji. Ključ izveštaja može samo da čita: `PUT` i `DELETE` sa njim se odbijaju.

Primeri niže koriste tabelu *Fakture* sa šifrom `faktura` i kolonama `broj`, `datum`, `partner` (veza na šifarnik *Partneri*), `iznos`, `placeno` i `status`.

### Dodavanje zapisa

`POST` na adresu ključa. Telo je zapis: šifra svake kolone i njena vrednost. Telo **ne sme** da ima `id` — Formuvia ga daje novom zapisu.

```bash
curl -X POST \
  -H "Authorization: Bearer <ključ>" \
  -H "Content-Type: application/json" \
  -d '{"broj":"2026-001","datum":"2026-03-15","partner":"0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b","iznos":"1250.00","placeno":"false"}' \
  https://vas-server/api/execute/rest-api/<adresa ključa>
```

Odgovor je `200` sa zapisom kako je sačuvan, sa svim kolonama tabele. U njemu je i `id` — **sačuvajte ga**, jer se po njemu zapis menja i briše:

```json
{
  "id": "0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f",
  "broj": "2026-001",
  "datum": "2026-03-15",
  "partner": "0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b",
  "iznos": 1250.00,
  "placeno": false,
  "status": null
}
```

Kolona koja se ne pošalje ostaje prazna.

### Izmena zapisa

`PUT` na istu adresu. Telo ima `id` zapisa i **samo kolone koje se menjaju**:

```bash
curl -X PUT \
  -H "Authorization: Bearer <ključ>" \
  -H "Content-Type: application/json" \
  -d '{"id":"0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f","placeno":"true"}' \
  https://vas-server/api/execute/rest-api/<adresa ključa>
```

- Kolona koja se **ne pošalje zadržava vrednost**.
- Kolona poslata kao **`null` se briše**: `{"id":"…","status":null}`.
- Odgovor je `200` sa celim zapisom posle izmene.

### Brisanje zapisa

`DELETE` na adresu ključa sa `id`-jem zapisa na kraju. Tela nema.

```bash
curl -X DELETE \
  -H "Authorization: Bearer <ključ>" \
  https://vas-server/api/execute/rest-api/<adresa ključa>/0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f
```

Odgovor je `204`, bez sadržaja. Sa zapisom odlaze i zapisi njegovih podtabela (stavke fakture) i fajlovi koje je imao. Ne može da se vrati.

### Zapisi podtabele

Podtabela je tabela ispod druge tabele, kao stavke ispod fakture. Nov zapis podtabele u `parent` navodi zapis kome pripada:

```json
{"parent":"0195a3d0-1b2c-7d3e-8f40-5a6b7c8d9e0f","proizvod":"Kabl 3 m","kolicina":"2","cena":"14.50"}
```

Prozor ključa u Formuviji prikazuje `parent` u kopiranom pozivu kad je tabela podtabela. Izmena ne premešta zapis pod drugi: `parent` ostaje kakav je bio.

### Kako se pišu vrednosti

Vrednosti je najbolje slati **kao tekst**, pod navodnicima. Prihvataju se i brojevi i `true`/`false` bez navodnika.

| Polje u Formuviji | Kako se piše | Primer |
|---|---|---|
| Tekst | kakav jeste | `"Acme d.o.o."` |
| Ceo broj | cifre, bez decimala | `"12"` |
| Decimalni broj | **tačka** pred decimalama, bez razdvajanja hiljada | `"1250.00"` |
| Da / Ne | `true` ili `false` — sve drugo se čuva kao **ne** | `"true"` |
| Datum | godina-mesec-dan | `"2026-03-15"` |
| Datum i vreme | datum, slovo `T`, vreme | `"2026-03-15T14:30:00"` |
| Vreme | sati:minuti, ili sa sekundama | `"14:30"` |
| Polje sa listom vrednosti | sama vrednost, kako je lista drži | `"nacrt"` |
| Veza na šifarnik | `id` zapisa u šifarniku, ne njegov naziv | `"0195a3c2-7d41-7b8e-9f10-2c3d4e5f6a7b"` |
| Fajl | ne može da se popuni preko API-ja | — |

::: tip Odakle drugi sistem dobija id zapisa iz šifarnika?
Iz same Formuvie: napravite JSON izveštaj koji vraća šifarnik (na primer `id`, `sifra` i `naziv` svakog partnera) i dajte sistemu ključ i za taj izveštaj. Sistem ga pročita jednom i po šifri nađe `id` koji mu treba.
:::

Dobro je znati:

- **Kolona napisana pogrešnom šifrom ne prijavljuje se — samo se preskoči.** Proverite odgovor: zapis koji se vrati pokazuje šta je stvarno sačuvano.
- **Zapis se proverava isto kao u formi za unos**: obavezna polja i uslovi polja. Baza odbija ono što u nju ne staje — tekst duži od polja, `id` zapisa iz šifarnika koji ne postoji. Zapis na kome proces još traje ne može da se menja ni briše, a ni zapisi podtabela ispod njega; ni novi se tada tu ne dodaju.
- **Podrazumevana vrednost** se koristi samo za **obavezno** polje bez kog nov zapis stigne; ako njen upit ne vrati vrednost, poziv se odbija. Polje koje nije obavezno ostaje prazno, a obavezno polje koje izmena isprazni se odbija.
- **Vrednost koju računa baza** pri promeni polja pripada formi za unos: za poziv se ne pokreće, pa je drugi sistem šalje sam. Trigeri u bazi se pokreću.
- **Fajl** ne može da se podigne preko API-ja, jer fajlove diže samo neko ko je prijavljen. Kad se zapis menja, fajl koji ima ostaje kakav jeste.

### Odgovori i greške

| Odgovor | Kada |
|---|---|
| `200` | izveštaj je pročitan, ili je zapis dodat ili izmenjen; telo nosi rezultat |
| `204` | zapis je obrisan |
| `400` | poziv nije ispravan; telo kaže zašto |
| `401` | adresa, ključ ili sertifikat nisu ispravni |

Greška stiže kao JSON sa porukom na jeziku iz `X-Language`:

```json
{"status": 400, "message": "Obavezno polje: Iznos"}
```

Uobičajene poruke (latinicom):

| Poruka | Šta uraditi |
|---|---|
| *Poziv nije dozvoljen: adresa, ključ ili sertifikat nije ispravan* (`401`) | proverite adresu i ključ; ključu sa sertifikatom trebaju i sertifikat i njegov privatni ključ. Poruka je ista šta god da nije valjalo, namerno |
| *Ovaj ključ to ne sme da radi* | ključ nema to pravo; javite se administratoru Formuvie |
| *Novi zapis se dodaje bez id; zapis se menja sa PUT* | `POST` je poslat sa `id`; izostavite ga, ili koristite `PUT` |
| *Zapis se menja samo sa njegovim id* | `PUT` je poslat bez `id` |
| *Poziv nema zapis u telu* | `POST` ili `PUT` je poslat bez tela |
| *Traženi podatak ne postoji* | u ovoj tabeli nema zapisa sa tim `id` |
| *Obavezno polje: …* | obavezno polje nije poslato, ili je poslato prazno |
| *Zapis ne može da se menja dok je nad njim ili nad zapisom iznad njega proces u toku* (kod brisanja i *ili nad zapisom ispod njega*) | sačekajte da se proces završi |
| *Broj mora biti ceo i u dozvoljenom opsegu* | polje za ceo broj je dobilo decimale ili prevelik broj |

Vrednost napisana u pogrešnom obliku (datum kao `15.03.2026`, broj sa zarezom) takođe se odbija sa `400`, sa porukom koju server za nju da. Iz odbijenog poziva ništa se ne čuva.

## Česta pitanja

**Može li drugi sistem da čita zapise tabele?**
Ne ključem tabele — on samo upisuje. Za čitanje napravite JSON izveštaj nad tom tabelom i ključ za njega.

**Može li više zapisa u jednom pozivu?**
Ne. Svaki poziv je jedan zapis; za deset zapisa ide deset poziva.

**Šta ako dva sistema menjaju isti zapis?**
Pobeđuje kasniji poziv: zapis zadržava ono što je stiglo poslednje.

**Kako da vidim šta je sistem uradio?**
U [istoriji](/sr/tables#sta-jos-red-moze) svakog zapisa: izmene napravljene preko ključa nemaju korisnika, samo adresu računara koji je pozvao.

**Može li procedura u bazi da pozove ovaj API?**
Može, ekstenzijom `http` za PostgreSQL — na primer da pošalje fakturu u drugu Formuviju. Vidi [Pozivanje drugog sistema iz SQL-a](/sr/developers/http-from-sql).

**Sistem dobija `401`, a ključ je dobar.**
Proverite da je adresa cela, kopirana iz Formuvie, da ključ nije obrisan, i, za ključ sa sertifikatom, da poziv dolazi preko `https` sa tim sertifikatom.
