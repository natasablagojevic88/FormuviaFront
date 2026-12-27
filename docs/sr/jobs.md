# Poslovi

**Poslovi** su jedno mesto na kom stoji sve što Formuvia pokreće sama. Dolazi se iz menija, preko *Poslovi*, i za to nije potrebna posebna uloga: svaki korisnik dobija poslove vezane za ulogu koju ima, a posao bez uloge vidi samo administrator.

Sam posao se unosi uz izveštaj kom pripada — u *Administraciji / Izveštaji*, u meniju reda izveštaja, pod *Poslovi* ([Izveštaji](/sr/reports#poslovi-izvestaj-koji-ide-sam) opisuju šta forma traži). Posao koji uvozi fajlove u tabelu unosi se uz tu tabelu, u *Administraciji / Model*, preko ⋯ → *Uvoz iz foldera* ([Model](/sr/model#uvoz-iz-foldera)). Ova strana je druga strana toga: šta je raspored napravio od tih poslova i kako su prolazili.

## Šta spisak pokazuje

Jedan red je jedan posao iz rasporeda, sa svim što je o njemu pročitano u trenutku otvaranja strane:

| | |
|---|---|
| **Naziv** | naziv pod kojim posao stoji u rasporedu |
| **Uključen** | *Da* dok posao ima svoje mesto u rasporedu; *Ne* za posao koji je isključen |
| **Poslednje pokretanje** | kada je počelo poslednje pokretanje posla: po rasporedu, ručno ili preko webhook-a |
| **Sledeće pokretanje** | kada ga preuzima ponovo, po rasporedu tog posla |
| **Ishod** | kako se to pokretanje završilo: *Prošao*, *Nije prošao* ili *U toku* dok još radi |
| **Završeno** | kada je to poslednje pokretanje bilo gotovo |

*Poslednje pokretanje*, *Ishod* i *Završeno* čitaju se iz pokretanja koja su za posao upisana, pa ostaju i kad se posao ponovo sačuva i kad se server ponovo pokrene. Posao koji se još nikad nije pokretao to i piše umesto ishoda. Isključen posao zadržava poslednje pokretanje, njegov ishod i kada je završeno, a prazno je samo *Sledeće pokretanje*: isključivanje vadi posao iz rasporeda, a sledeće pokretanje se čita iz rasporeda.

Ceo spisak dolazi odjednom, bez strana: poslovi jedne aplikacije se broje u desetinama, ne u hiljadama. *Osveži* u zaglavlju čita sve ponovo, i to je način da se vidi kako se završio posao koji je upravo radio.

![Strana Poslovi sa poljem za pretragu i dugmadima svakog reda](/screenshots/sr/jobs.png)

## Pronalaženje posla

Polje iznad spiska traži po **nazivu**, i traži dok se piše. Gleda u spisak koji je već na ekranu, pa se serveru ništa ne šalje, a iks vraća ceo spisak.

## Pokretanje posla odmah

Dugme ▶ u redu prvo pita — posao se pokreće stvarno, a pošta koja je otišla ne vraća se — pa onda predaje posao rasporedu bez čekanja. To je isto pokretanje koje bi raspored sam započeo — ista pošta, isti fajl, isti posao nad podacima — samo ne čeka svoje vreme. Posao uvoza uzima fajlove koji u tom trenutku čekaju u njegovom folderu. Raspored se pri tome ne pomera: *Sledeće pokretanje* ostaje gde je bilo, a ručno pokretanje se vidi u kolonama *Poslednje pokretanje*, *Ishod* i *Završeno*, kao i svako drugo.

Dugme govori samo da je posao preuzet, ne i da je završen: pokretanje ide dalje samo, i može trajati koliko traje izveštaj. Red se čita ponovo u trenutku predaje, pa pokretanje koje još nije završeno tamo stoji kao *U toku*; ⟳ u redu, ili *Osveži* u zaglavlju, pokazuje kako se završilo.

Pokretanje rukom se upisuje kao i svako drugo, pa stoji u *Ishodu* i stiže na adresu za greške koju posao nosi ako ne prođe.

## Kada posao ne prođe

Pokretanje koje nije prošlo nosi grešku sa sobom, a ⚠ pored ishoda je otvara: prvo poruku, a pod njom trag koji je server upisao. To je isti tekst koji posao šalje na svoju *Adresu za greške*, pa se ništa ne gubi time što ona nije uneta.

Kod posla koji šalje mejl *Prošao* znači da je izveštaj napravljen i da je Formuvia pokušala da ga pošalje. Ako server za poštu ne primi mejl, pokretanje i dalje stoji kao *Prošao*, a razlog je upisan u tabeli `mail_log` u bazi i u logu aplikacije.

## Sva pokretanja posla

Spisak nosi **poslednje** pokretanje posla; ona pre njega otvara 🕘 u redu. Pokretanja tamo stoje od najnovijeg, svako svoj red:

| | |
|---|---|
| **Počelo** | kada je raspored preuzeo posao |
| **Završeno** | kada je pokretanje bilo gotovo; pokretanje koje još traje tu nema ništa |
| **Ishod** | *Prošao*, *Nije prošao* ili *U toku* |
| **Greška** | na čemu je puklo pokretanje koje nije prošlo; ono koje je prošlo tu nema ništa |

To je uobičajena tabela aplikacije, pa se pokretanja sortiraju po bilo kojoj koloni, pretražuju kroz *Naprednu pretragu* (po ishodu, ili po danu kada je pokretanje počelo), čitaju stranu po stranu i izvoze u Excel. Pokretanje pokrenuto rukom preko ▶ upisuje se isto kao ono koje je započeo raspored, pa ovde stoje jedno uz drugo.

## Izmena posla

✎ u redu otvara formu posla, istu koju otvara i strana izveštaja. Stoji samo za posao koji još pripada izveštaju, i samo korisniku koji može da dođe do *Administracije / Izveštaji* — posao se menja tamo gde je unet, a ta strana pripada administratoru. Posao uvoza otvara se u svojoj, kraćoj formi, za korisnika koji može da dođe do *Administracije / Model*.

Ono što se izmeni — raspored među tim — ima dejstvo odmah: red se posle snimanja čita ponovo, pa je novo *Sledeće pokretanje* na ekranu bez učitavanja celog spiska.

::: tip
Posao iza kog nema ni izveštaja ni tabele ne može se odavde pokrenuti, niti menjati: posao radi nad jednim od njih, a toga nema. Ono što je upisano o njegovim ranijim pokretanjima ostaje i čita se preko 🕘.
:::

## Pokretanje posla izvan aplikacije

🔗 u redu otvara **webhook ključeve** posla: sa takvim ključem drugi program pokreće ovaj posao kad mu zatreba, bez prijave. Dugme stoji pored ✎, za istog korisnika i za posao koji još pripada izveštaju ili tabeli.

Kako se poziv šalje, piše u dijalogu, i isto je za svaki ključ tog posla:

| | |
|---|---|
| **Poziv** | `POST` |
| **Zaglavlje** | `Authorization: Bearer <ključ>` |
| **Telo** | nema ga; poslu ne treba ništa od onoga ko ga poziva |

*Napravi ključ*, u okviru *Pravljenje ključa*, pravi jedan, a svaki ključ dobija **svoju adresu**: ukidanje jednog ključa ostavlja ostale da rade. Pored ključa stoji napomena čemu služi — kome je dat — i ta napomena se zapisuje samo ovde, onaj ko poziva je ne vidi. Adresa i ključ se kopiraju dugmetom pored njih, a *Kopiraj ceo poziv* daje liniju za terminal:

```
curl -X POST -H "Authorization: Bearer <ključ>" https://vas-server/api/execute/webhook/<adresa ključa>
```

Posao tada radi isto što radi i kad ga pokrene raspoređivač, a pokretanje se zapisuje među pokretanja posla, pa se čita sa 🕘 kao i svako drugo. Odgovor se vraća kad se posao završi, a ne kad bude primljen.

::: warning
Ključ pokreće posao i kad je posao **isključen**: *Uključen* važi samo za vremenski raspored. Posao koji ne sme da se pokreće ostaje bez ključeva.
:::

Ključ ostaje kakav je napravljen i ovde se u svakom trenutku čita, pa ga dajte samo onome za koga je napravljen. *Obriši* ga ukida, i od tog trenutka poziv sa njim ne radi ništa.

### Sertifikat uz ključ

Ključ može da nosi **sertifikat servera koji poziva** sa njim. Sertifikat pripada tom jednom ključu, a ne poslu: svaki ključ posla ima svoj sertifikat ili nijedan. Dok se ključ pravi, uključite *Koristi sertifikat* u okviru *Pravljenje ključa* i izaberite fajl sertifikata: `.crt`, `.cer` ili `.pem`, kao tekst (sa redom `BEGIN CERTIFICATE`) ili binarno. Ključ se ne pravi dok fajl nije izabran. Server čita sertifikat pri otpremanju i odbija:

- fajl koji nije jedan sertifikat ili ih ima više;
- sertifikat koji danas ne važi, jer je istekao ili još ne važi;
- **privatni ključ** poslat greškom. Otprema se samo sertifikat: privatni ključ nikad ne napušta server kome pripada.

Ključ sa sertifikatom označen je sa *Sertifikat*, a ispod ključa stoji **SHA-256 otisak** sertifikata, napisan kako ga pokazuju pregledači i `openssl x509 -fingerprint -sha256`, da bi onaj ko ima sertifikat mogao da proveri da je njegov. *Zameni sertifikat* stavlja drugi na njegovo mesto, *Dodaj sertifikat* daje sertifikat ključu koji ga nema, a *Ne koristi sertifikat* ostavlja ključ bez njega. Sam ključ i njegova adresa ostaju isti u sva tri slučaja.

Za ključ sa sertifikatom *Kopiraj ceo poziv* navodi i dva fajla sa kojima onaj ko poziva šalje zahtev: svoj sertifikat i svoj privatni ključ. Formuvia privatni ključ nema, pa oba stoje kao nazivi, a onaj ko poziva na njihovo mesto stavlja putanje svojih fajlova:

```
curl -X POST --cert sertifikat.crt --key privatni-kljuc.key -H "Authorization: Bearer <ključ>" https://vas-server/api/execute/webhook/<adresa ključa>
```

Sertifikat putuje samo uz poziv preko `https`. Preko običnog `http` curl sertifikat uopšte ne šalje.

Koji pozivi prolaze:

| Ključ | Poziv | Šta se dešava |
|---|---|---|
| bez sertifikata | bez sertifikata ili sa bilo kojim | posao se pokreće; poslat sertifikat se ne gleda |
| sa sertifikatom | sa tim sertifikatom i njegovim privatnim ključem | posao se pokreće |
| sa sertifikatom | bez sertifikata, sa drugim ili sa onim koji više ne važi | odbijen |

Odbijen poziv dobija odgovor `401` sa porukom *Poziv nije dozvoljen: adresa, ključ ili sertifikat webhook-a nije ispravan*. Poruka je ista šta god da nije u redu, pa onaj ko pogađa ključeve ne saznaje šta je pogodio. Odbijen poziv ništa ne pokreće i ne upisuje se među pokretanja posla.

![Pravljenje ključa sa njegovim sertifikatom](/screenshots/sr/webhook-keys.png)

![Ključ sa sertifikatom, pored ključa bez njega](/screenshots/sr/webhook-key-certificate.png)
