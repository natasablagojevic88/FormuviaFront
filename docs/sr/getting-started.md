# Prijava na sistem

Otvorite adresu na kojoj Formuvia radi i unesite korisničko ime i lozinku. Ikonica oka pored polja za lozinku prikazuje ono što ste otkucali, za slučaj da je duga lozinka ušla pogrešno.

Ako je administrator uključio [kod za prijavu](/sr/administration#podesavanja-sistema), sledi i drugi korak: na mejl adresu vašeg naloga stiže kod, koji unosite. Ako ne stigne ili mu istekne vreme, *Pošalji nov kod* šalje drugi; važi samo poslednji poslat.

![Unos koda iz mejla](/screenshots/sr/login-code.png){width=330}

Ako vam sesija istekne dok radite, Formuvia vas vraća na stranu za prijavu. Ništa što ste snimili nije izgubljeno — samo ono što je ostalo nesnimljeno u otvorenom dijalogu.

::: tip Prva prijava
Prvi nalog je `admin`, sa lozinkom izabranom pri instalaciji. Promenite je odmah, prema [Promeni lozinke](#promena-sopstvene-lozinke).
:::

## Kako se snaći

**Meni** je sa leve strane. Šta je u njemu zavisi od vaših uloga — vidite samo ono što smete da otvorite. Na telefonu je meni sakriven; otvara se dugmetom u gornjoj traci i prelazi preko strane. Stavke koje nose druge stavke počinju skupljene, pa se ceo meni vidi odjednom; klik na stavku je raširava, a grupa u kojoj je strana na kojoj se nalazite širi se sama.

**Gornja traka** nosi jezik i temu, i naziv strane na kojoj se nalazite.

**Vaše ime** je na dnu menija. Klikom na njega menjate lozinku; ikonica pored njega vas odjavljuje.

## Početna strana

Posle prijave stižete na početnu stranu. Na vrhu je, na jedan pogled, ono što se tiče vas:

- **Moji zadaci** — poslednji koraci procesa koji čekaju vas ili grupu u kojoj ste, i na kome je koji: *Na vama* ili *Na grupi*. Klik na zadatak ga otvara; *Svi* otvara [spisak zadataka](processes.md#zadaci).
- **Poslovi** — poslovi iz rasporeda koje smete da vidite, na vrhu onaj koji je poslednji završio, sa ishodom poslednjeg pokretanja i vremenom kad je završeno. *Svi* otvara ekran [Poslovi](jobs.md).
- **Moje poslednje izmene** — zapisi koje ste skoro dodali, izmenili ili obrisali, sa tabelom kojoj pripadaju. Klik na izmenu otvara taj zapis u njegovoj formi, samo za čitanje; istorija zapisa je pod ⋯ u zaglavlju forme. Od obrisanog zapisa nema šta da se prikaže, pa se njegov red ne otvara.

Svaka kartica prikazuje pet najnovijih. *Moji zadaci* stoje uvek, i kažu kad vas nijedan zadatak ne čeka; ostale kartice se prikazuju samo kad u njima nešto ima. *Svi* stoji samo kad je taj spisak u vašem meniju. Ispod kartica je kratko uputstvo početne strane. Prvi koraci administratora tu su uvek otvoreni i ne mogu se skupiti; uputstvo ostalih je skupljeno u jedan red, a otvoreno kad su sve kartice prazne.

![Početna strana sa karticama Moji zadaci, Poslovi i Moje poslednje izmene, i prvim koracima podešavanja ispod njih](/screenshots/sr/home.png)

Na telefonu kartice idu jedna ispod druge, a svaki red postaje mali blok: naziv gore, ostalo ispod njega.

![Početna strana na telefonu](/screenshots/sr/phone-home.png){width=300}

## Pomoć na svakom ekranu

Ovo uputstvo ne mora da stoji otvoreno pored aplikacije — aplikacija sama pokazuje put:

- **Prvi ekran** posle prijave kaže odakle da krenete, ispod [kartica](#pocetna-strana). Administrator dobija prve korake podešavanja Formuvie, redom kojim zavise jedan od drugog — uloge, korisnici, tabele, server za poštu, izveštaji — svaki sa *Otvori*, koje vodi na njegov ekran; uvek su prikazani i ne mogu se skupiti. Svi ostali dobijaju kratko objašnjenje kako se radi sa tabelom.
- **Kratko uputstvo** stoji na vrhu glavnih ekrana administracije, modela, dizajna forme i poslova: nekoliko koraka, ili šta radi koje dugme. Otvoreno je dok je ekran još prazan — u modelu još nema tabele, nema servera za poštu, nema posla — a skupljeno u jedan red čim u njemu nešto ima, da ne zauzima mesto listi; ono na ekranu *Uloge* uvek počinje skupljeno. Klik na taj red ga otvara ili skuplja, a vaš izbor se pamti u browseru.
- **Pročitajte u uputstvu**, ispod naslova svakog ekrana, otvara stranu ovog uputstva o tom ekranu, u novom tabu i na vašem jeziku. Oba srpska pisma vode na srpsko uputstvo, koje je pisano latinicom.

![Prvi ekran administratora: Moji zadaci bez ijednog zadatka, a ispod prvi koraci podešavanja Formuvie](/screenshots/sr/home-first-steps.png)

![Ekran Uloge sa otvorenim kratkim uputstvom, menijem levo i jezikom i temom u gornjoj traci](/screenshots/sr/roles.png)

## Jezik

Formuvia govori tri jezika, biraju se u gornjoj traci:

| | |
|---|---|
| **English** | engleski |
| **Srpski** | latinica |
| **Српски** | ćirilica |

Izbor se pamti u pregledaču, pa sledeći put Formuvia otvara isti jezik. Važi za sve: dugmad, nazive kolona, stavke menija i poruke o greškama.

![Otvoren izbor jezika u gornjoj traci](/screenshots/sr/language.png)

## Svetla i tamna tema

Dugme pored jezika prolazi kroz tri stanja, ovim redom:

1. **Svetla tema**
2. **Tamna tema**
3. **Po sistemu** — Formuvia preuzima podešavanje računara ili telefona i menja se zajedno sa njim

I ovo se pamti po pregledaču. Na podatke ne utiče — menja samo izgled ekrana.

## Promena sopstvene lozinke

Kliknite na svoje ime na dnu menija i izaberite **Promena lozinke**. Unesite lozinku koju sada koristite, pa novu dvaput; dok se dva unosa nove lozinke ne poklope, dijalog neće dozvoliti snimanje. Na drugim uređajima na kojima ste već prijavljeni ostajete prijavljeni.

![Dijalog Promena lozinke](/screenshots/sr/change-password.png)

## Na telefonu

Formuvia je pravljena da se koristi na telefonu, ne samo da na njega stane:

- meni prelazi preko strane umesto da zauzme trećinu ekrana
- tabele se prikazuju kao **kartice** — jedna kartica po redu, svaka vrednost sa nazivom svoje kolone pored sebe
- pošto nema zaglavlja kolona na koje bi se kliknulo, kolonu za sortiranje birate u traci iznad liste, a filtrirate kroz **Naprednu pretragu**
- dijalozi se skroluju iznutra umesto da izađu van ekrana

Sve što možete na računaru možete i na telefonu; neke stvari samo stoje na drugom mestu.

## Licenca i izvorni kod

Na dnu menija, i ispod kartice za prijavu, stoje dva sitna linka: **AGPL-3.0** i **Izvorni kod**.

Formuvia je slobodan softver pod licencom GNU Affero General Public License, verzija 3. Smete da je koristite za bilo šta, uključujući i posao, da proučavate kako radi i da je menjate. Licenca zauzvrat traži jedno: ko Formuviu izmeni i pusti druge ljude da tu izmenjenu verziju koriste preko mreže, mora tim ljudima ponuditi izvorni kod svoje verzije.

Drugi link je upravo ta ponuda. Vodi na izvorni kod verzije koju koristite, pa u instalaciji koju je neko menjao vodi na izvorni kod te izmenjene verzije. Adresu iza njega postavlja onaj ko je Formuviu instalirao; to je jedno podešavanje, opisano u README-u projekta.
