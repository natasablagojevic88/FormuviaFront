# Rad sa tabelama

Svaki ekran sa tabelom u Formuvii radi isto. Naučite jednom i važi za sve: **Korisnike**, **Uloge** i podtabele do kojih se stiže iz ⋯ menija reda.

::: info Tabele iz Modela
Tabele koje sami definišete u [Modelu](/sr/model) pojavljuju se u meniju i otvaraju isti ekran kao ugrađene, pa sve sa ove strane važi i za njih — uključujući izmenu pravo u listi. Ono što imaju povrh toga — procedure, izveštaje nad zapisom, šablon za unos — opisano je niže, tamo gde dođe na red.
:::

Ekran sa tabelom ima tri dela: **zaglavlje** sa naslovom, dugmetom *Dodaj* i linkom *Pročitajte u uputstvu*, koji otvara ovu stranu, **traku** sa pretragom i izvozom, i samu **listu** sa straničenjem na dnu.

![Ekran tabele: zaglavlje sa Dodaj i linkom ka uputstvu, traka sa alatima i lista sa filterima po kolonama](/screenshots/sr/table.png)

## Kako da nađete zapis

### Filtriranje po koloni

Ispod svakog zaglavlja kolone stoji malo polje za pretragu. Kucate u njemu i lista se sužava u hodu. Filteri na više kolona rade zajedno — red mora da zadovolji sve.

Ikonica metle na desnom kraju tog reda briše sve filtere odjednom.

### Napredna pretraga

**Napredna pretraga** u traci služi za pitanja na koja polja po kolonama ne mogu da odgovore: opseg datuma, sve što je prazno, sve što *nije* jednako nečemu.

Dodate uslov, izaberete kolonu, izaberete šta se poredi i unesete vrednost:

| Uslov | Pronalazi |
|---|---|
| jednako / nije jednako | tačnu vrednost |
| sadrži / počinje sa / završava se sa | deo teksta |
| manje od / veće od | i varijante *ili jednako*, za brojeve i datume |
| između | opseg — dva polja, *Od* i *Do* |
| prazno / nije prazno | zapise kod kojih u toj koloni nema ničega |

Svi uslovi moraju da važe istovremeno. **Primeni** pokreće pretragu, a uslovi ostaju vidljivi kao čipovi u traci, da se vidi šta filtrira listu; × na čipu uklanja taj jedan uslov, a **Obriši sve** uklanja ih sve.

![Dijalog Napredna pretraga sa jednim uslovom](/screenshots/sr/advanced-search.png)

### Sortiranje i straničenje

Klik na zaglavlje kolone sortira po njoj, drugi klik obrće redosled. Kolona koja pokazuje na šifarnik i kolona sa fajlom se ne sortiraju: u njima stoji identifikator, a ne tekst koji vidite, pa bi sortiranje poređalo listu po nečemu nevidljivom. Na dnu birate koliko redova staje na stranu i krećete se kroz strane.

Filtriranje, sortiranje i straničenje rade na serveru, pa tabela sa mnogo redova ostaje brza kao i mala.

## Unos i izmena podataka

::: tip Šta vidite zavisi od vaših uloga
Tabela iz Modela ima četiri odvojena prava: pregled, unos, izmena i brisanje. Bez prava na unos nema dugmeta **Dodaj**; bez prava na izmenu se olovka na redu pretvara u **oko**, pa se zapis otvara kao forma koja se čita ali ne menja; bez prava na brisanje u ⋯ meniju nema stavke *Obriši*.
:::

### Kroz formu

**Dodaj** u zaglavlju strane otvara formu za unos. **Izmeni** na redu otvara istu formu sa tim zapisom u njoj. Polja označena sa `*` moraju biti popunjena da bi forma mogla da se snimi.

![Forma za unos sa zapisom fakture](/screenshots/sr/record-form.png)

Dugme **Sačuvaj** ima mali jezičak sa desne strane. U njemu je uvek **Sačuvaj i ostani** — zapis se snimi, a forma ostane otvorena i ponovo se popuni onim što je server upisao, pa se dugačka forma može snimati usput, a nov zapis jednostavno postane postojeći. Kad tabela ima podtabele, u jezičku stoji i po jedna stavka za svaku od njih. Kod **novog** zapisa piše *Sačuvaj i otvori: …* — zapis se snimi, a podtabela se otvori sa njim kao nadređenim, pa se zaglavlje i stavke unesu u jednom potezu. Kod **postojećeg** zapisa piše *Otvori: …*, jer je zapis već snimljen, a vi možda samo hoćete da ga pogledate i pređete na stavke; ako ste pre toga nešto izmenili na formi, dobićete upozorenje da te izmene neće biti sačuvane.

Ako tabela ima procedure, i one stoje u ježičku, kao *Sačuvaj i pokreni: …*. Prvo pita, kao i u listi, jer procedura menja zapis i to se ne može poništiti. Zapis se prvo snimi, pa procedura radi nad onim što stoji na formi, a nov zapis do tada već postoji; kad završi, forma se ponovo popuni onim što je procedura ostavila i ostaje otvorena. Procedure su u ježičku samo dok zapis sme da se menja — zapis koji samo gledate nema ni dugme Sačuvaj. Iste te procedure stoje i u ⋯ meniju liste, za zapis koji ne morate da otvarate.

Tu su i izveštaji tabele, kao *Sačuvaj i štampaj: …*. Ništa se ne pita unapred, jer izveštaj ništa ne menja: zapis se snimi, izveštaj se napravi nad onim što je upravo sačuvano, a PDF se otvori u čitaču preko dijaloga, koji ostaje otvoren iza njega.

Tu su i procesi tabele, kao *Sačuvaj i pokreni proces: …*. Prvo pita, kao i u listi. Zapis se snimi, proces se pokrene nad njim, a forma se ponovo popuni: dok proces traje zapis ne može ručno da se menja, i forma to pokazuje.

Postojeći zapis ima i dugme ⋯ u zaglavlju dijaloga, pored dugmeta za zatvaranje. U njemu su **Istorija** i, kad tabela ima procese, **Procesi** — isti paneli kao u ⋯ meniju liste. Izvlače se preko forme, pa ono što ste upisali ostaje kako jeste.

Nazivi polja na toj formi dolaze sa servera, na jeziku koji ste izabrali, pa forma i tabela uvek koriste iste reči za istu stvar.

Vrednost izabrana iz liste poništava se **×** na desnom kraju polja — isto radi i na formi, i u tabeli, i u filterima.

Polje tipa *Fajl* je dugme koje otvara izbor fajla. Fajl ide na server odmah kad ga izaberete, njegov naziv tada stoji pored dugmeta, a **×** ga vadi iz polja — za fajl koji zapis već ima pita se prvo, a tek izabran se uklanja odmah. Fajl koji je snimljen sa zapisom ima pored naziva dugme **preuzmi**, i na formi i na redu u listi, pa se fajl uzima bez otvaranja zapisa. PDF ima i **oko**, koje ga otvara u čitaču unutar aplikacije.

Polje koje pokazuje na šifarnik ima pored sebe malo **ⓘ**, i na formi i na redu u listi. Njime se otvara zapis iza izabrane vrednosti — ista forma, sa svim poljima zaključanim i bez snimanja — pa možete da proverite šta stoji iza šifre bez napuštanja onoga što radite. Dovoljno je pravo na tabelu u kojoj ste: zapis se čita kroz nju, pa sam šifarnik ne traži posebno pravo.

### Pravo u tabeli

Dvoklik na ćeliju, izmenite vrednost, `Enter` snima a `Esc` odustaje. Na telefonu prvo dodirnete red pa onda ćeliju.

Na dvoklik reaguju samo ćelije koje smeju da se menjaju; kolonu koju server označi kao nepromenljivu dvoklik ne otvara. Kolona sa fajlom reaguje: u ćeliji dobijate isto dugme za izbor fajla kao na formi, a zapis se snima čim fajl izaberete.

Gde god se lista menja na ovaj način, kolona koja nosi [uslov](/sr/form-design#uslovi) iz dizajna forme prati ga: dok uslov za taj red ne važi, ćelija je zaključana — dvoklik je ne otvara i u *Brzoj izmeni* se u nju ne može kucati — pa vrednost ostaje kakva jeste.

[Funkcija koja izračunava vrednosti](/sr/form-design#vrednost-koju-izracunava-baza) se ovde **ne** pokreće. Ona pripada formi za unos, gde može da popuni ostala polja i da ih vidite pre snimanja; u listi se menja samo ćelija koju ste otvorili. Kad hoćete i ostale vrednosti izračunate, koristite **Izmeni** na redu.

### Brza izmena

**Brza izmena** u traci služi za unos više zapisa jedan za drugim, bez otvaranja dijaloga svaki put.

Kad je uključena, prikazuje sve izmenljive kolone, ne samo one koje se inače vide. **Izmeni** tada otvara red u samoj tabeli, a **Nov red** ubacuje prazan red na vrh, spreman za popunjavanje. **Nov red** se nudi samo tamo gde bi takav red stvarno mogao da se sačuva: gde se neko obavezno polje u tabeli uopšte ne menja, unos ide kroz formu. Kad je isključite, tabela se ponaša kao i pre.

## Šta još red može

Dugme ⋯ pored *Izmeni* nosi sve ostalo:

**Istorija** — ko je i kada menjao ovaj zapis, sa starom i novom vrednošću svakog polja koje se promenilo, u panelu koji se izvlači s desne strane. Brisanja i unosi se takođe beleže, pa panel priča celu priču o zapisu.

![Panel Istorija jednog zapisa](/screenshots/sr/history-panel.png)

**Podtabele** — ako tabela ima podtabele, svaka je navedena ovde. Kad je otvorite, vidite samo redove koji pripadaju zapisu iz kog ste došli, a u zaglavlju piše koji je to zapis: *Komitenti: Acme d.o.o.*, sa dugmetom **Nazad** pored. Lanac može ići koliko god duboko model ide.

**Nazad** vraća listu tačno onakvu kakvu ste ostavili — ista strana, isti filteri i sortiranje, i red u koji ste ušli i dalje označen — pa ne morate ponovo da tražite gde ste stali. Kad tu tabelu ponovo otvorite iz menija, ili osvežite stranu, kreće ispočetka.

**Procedure** — ako je model postavio procedure na ovu tabelu, svaka stoji ovde pod nazivom i ikonom koje je dobila: *Preračunaj*, *Zatvori*. Kad izaberete jednu, Formuvia prvo pita, jer procedura menja zapis u bazi. Dok radi, ⋯ dugme tog reda se vrti; kad završi, red se ponovo iscrta sa onim što je procedura ostavila, a ostatak liste ostaje kakav je bio. Procedura se nudi samo onome ko sme da menja zapis, jer to i radi. Iste procedure stoje i u ježičku pored dugmeta *Sačuvaj* u dijalogu za unos, kao *Sačuvaj i pokreni: …*, za zapis koji ste ionako otvorili. Koje procedure tabela ima podešava se u [Modelu](/sr/model#procedure).

**Procesi** — ako su za ovu tabelu nacrtani procesi, svaki stoji ovde pod svojim nazivom. Kad izaberete jedan, posle pitanja se pokreće nad ovim zapisom; dok traje, zapis ne može ručno da se menja ni briše. Vidi [Pokretanje procesa](/sr/processes#pokretanje-procesa).

**Izveštaji** — ako je model postavio izveštaje na ovu tabelu, svaki stoji ovde pod nazivom koji je dobio, uz ikonu PDF-a. Kad izaberete jedan, izveštaj se pravi nad tim zapisom odmah i bez pitanja, jer se ništa ne menja: baza sama izračuna šta treba, a gotov PDF se otvori u čitaču unutar aplikacije, odakle može da se odštampa ili sačuva. Dok se pravi, ⋯ dugme tog reda se vrti. Isti izveštaji stoje i u ježičku pored dugmeta *Sačuvaj* u dijalogu za unos, kao *Sačuvaj i štampaj: …*, za zapis koji ste ionako otvorili. Koje izveštaje tabela ima podešava se u [Modelu](/sr/model#izvestaji).

**Obriši** — prvo traži potvrdu, jer se ne može poništiti.

## Izvoz u Excel

**Izvoz u Excel** preuzima listu kao `.xlsx` fajl.

Dobijate tačno ono što filteri i redosled sortiranja opisuju, a **ne** samo stranu koja je na ekranu: suzite na prošli mesec, sortirajte po iznosu, i fajl sadrži sve te redove, tim redosledom, sa prevedenim nazivima kolona.

## Zbirovi

Tabela sa decimalnim kolonama na dnu ima traku sa zbirovima, odmah iznad straničenja, i svaki zbir stoji ispod kolone kojoj pripada. Zbir obuhvata **sve što filteri pogađaju**, a ne samo stranu koja je na ekranu: suzite na jednog partnera i zbir je njegov, sklonite filter i zbir je cele tabele.

Kad se iznos promeni pravo u listi, zbir se odmah računa ponovo, nad istim filterima — ono što stoji ispod kolone uvek odgovara onome što je u njoj. Traka stoji u dnu tabele, bila lista duga ili kratka, i prati kolone kad se tabela skroluje u stranu. Na telefonu, gde je lista niz kartica, zbirovi idu jedan ispod drugog, svaki sa nazivom svoje kolone.

## Šablon za unos

**Šablon**, pored izvoza, preuzima prazan `.xlsx` fajl za unos podataka u ovu tabelu. Pojavljuje se samo kod tabele u koju smete da dodajete zapise.

Šablon nosi polja koja se na formi za unos mogu popuniti: ona koja su prikazana i mogu se menjati, i ona koja uslov za neke zapise prikaže ili otključa. Polja koja forma nikad ne nudi — sklonjena sa nje, nepromenljiva, ili ona koja drže fajl — u njemu nisu. Zato šablon prati izgled tabele onakav kakav je bio kad ste ga preuzeli; pošto se izgled promeni, preuzmite ga ponovo, inače će uvoz reći da ne prepoznaje kolonu.

U prvom redu su nazivi kolona — crveni tamo gde je polje obavezno — a sve ispod toga je vaše za popunjavanje. Svaka kolona već zna šta u nju ide: u broj se može upisati samo broj, u datum samo datum, a kolona vezana za šifarnik ili za listu vrednosti nudi izbor umesto kucanja. Vrednosti tih lista putuju sa fajlom, na listovima koji su skriveni, pa šablon radi i bez veze sa aplikacijom.

Red sa nazivima je zaštićen i ne može se prepisati, a fajl pamti kojem polju koja kolona pripada. Popunjavajte kolone kako stoje: nemojte ih dodavati, brisati ni premeštati, jer bi podaci stigli u pogrešna polja. Širenje kolone ili sortiranje onoga što ste uneli ne smeta.

### Vraćanje popunjenog šablona

**Uvoz**, pored šablona, traži popunjen fajl i upisuje njegove redove u tabelu. Pojavljuje se pod istim pravom kao i šablon, a u podtabeli se redovi dodaju pod zapis iz kog ste je otvorili.

Fajl ulazi u celini: ako server ne može da prihvati neki red, ne upiše se ništa, a poruka kaže koji je to red i šta u njemu ne valja. Ispravite taj red i pošaljite fajl ponovo — nema polovično uvezenih podataka koje treba čistiti. Uslovi se računaju za svaki red posebno, nad onim što taj red nosi: vrednost u koloni čiji uslov *Prikazano dok* za taj red ne važi se ne zadržava, isto kao što to polje za takav zapis ne bi ni bilo na formi. Kad prođe, lista se otvara na prvoj strani, bez filtera, od najnovijeg — pa su uvezeni zapisi baš ono što vidite.

::: tip
Isti fajl se može uvesti i bez otvaranja aplikacije: administrator može tabeli dati posao koji sam pokuplja popunjene šablone iz foldera na serveru. Vidi [Uvoz iz foldera](/sr/model#uvoz-iz-foldera).
:::

## Brojevi

Ceo broj se prikazuje onako kako je upisan, bez razdvajanja hiljada — šifra, godina ili broj računa treba da se čitaju kako su uneti.

Decimalan broj prati jezik koji ste izabrali: na srpskom `1.234,56`, na engleskom `1,234.56`.

Isto važi i za unos. Kad je izabran srpski, decimalu kucate zarezom, na engleskom tačkom. Drugi znak se čita kao razdvajanje hiljada kad stoji između grupa od po tri cifre, pa je i `1.000` na srpskom i `1,000` na engleskom hiljadu. Na svakom drugom mestu i dalje važi kao decimala: `1.5` otkucano na numeričkom delu tastature uz srpski jezik je jedan i po. Tako rade i polja na formi i polja za pretragu.

Brojevi su poravnati desno, pa se cifre u koloni poklapaju i vrednosti se lako porede.

## Datumi

Datum se piše onako kako ga piše vaš jezik: na srpskom `23.09.2026`, na engleskom `09/23/2026`. Datum i vreme dodaju i vreme — `23.09.2026 16:50`, odnosno `09/23/2026 04:50 PM` na engleskom.

Kucate samo cifre: `23092026` se u hodu pretvara u `23.09.2026`, a datum sa vremenom ide istim putem — `230920261650` postaje `23.09.2026 16:50`. Možete i sami da kucate tačke, kao i skraćeno `23/9/26`, što se pri izlasku iz polja ispiše u punom obliku. Dugme sa kalendarom na desnom kraju polja otvara birač, a datum koji ne postoji — `31.02.` — polje oboji crveno.

Kolona tipa **vreme** prikazuje se onako kako jezik piše vreme — na srpskom `16:50`, na engleskom `04:50 PM` — a unosi se kroz nativno polje za vreme.

U filteru ispod kolone sa **datumom i vremenom** vreme nije obavezno: unesete samo datum i dobijete sve iz tog dana, dodate i vreme i dobijete baš taj minut.

## Tabele na telefonu

Ispod otprilike 900 px tabela se pretvara u **kartice** — jedna kartica po zapisu, svaka vrednost sa nazivom kolone pored sebe, a akcije reda na dnu kartice.

Zaglavlja kolona nestaju zajedno sa izgledom tabele, pa se dve stvari koje su u njima živele sele:

- **sortiranje** — kolonu i smer birate u traci iznad liste
- **filtriranje** — kroz *Naprednu pretragu*

Sve ostalo, uključujući izmenu ćelije i ⋯ meni, radi kao i na računaru.

![Tabela Korisnici na telefonu, prikazana kao kartice](/screenshots/sr/phone-table.png){width=300}
