# Instalacija

Ovaj deo je za onoga ko instalira Formuviju i održava je. Onima koji samo koriste aplikaciju nije potreban.

## Od čega se Formuvia sastoji

| Deo | Šta je |
|---|---|
| **Baza** | PostgreSQL 18 ili noviji. Formuvia u njoj drži sve: vaše tabele i njihove zapise, korisnike, uloge, izveštaje, poslove, procese. Svoje tabele pravi i dopunjuje sama pri svakom startu, pa nema skripti za migraciju. |
| **Server** | Java aplikacija (Java 25) koja radi u Tomcat-u 11. API je na `/api/...`. |
| **Web klijent** | Ono što se otvara u pregledaču. Spakovan je zajedno sa serverom, pa jedna adresa služi oboje. |
| **Fajlovi** | Folder u kom se čuvaju fajlovi koje korisnici otpreme u polja tabela. |

## Načini instalacije

| Način | Kada |
|---|---|
| [Docker](/sr/install/docker) | Najbrže. Jedna komanda podigne bazu i aplikaciju na jednoj mašini, preko Docker-a ili Portainer-a. |
| [Tomcat](/sr/install/tomcat) | Vaš Tomcat i PostgreSQL, bez kontejnera. Preuzmete jedan fajl, `Formuvia.war`, i stavite ga u Tomcat. |
| [Kubernetes](/sr/install/kubernetes) | Već imate klaster. Isti image kao za Docker, a jedna komanda postavi i bazu, adresu i sertifikat. |

Ako WAR želite sami da napravite iz koda, pogledajte [README servera](https://github.com/natasablagojevic88/Formuvia#installation) (na engleskom).

## Posle instalacije

Formuvia kreće sa jednim nalogom, **`admin`**, čija je lozinka zadata pri instalaciji. Prijavite se njime i odmah promenite lozinku, kako je opisano u [Promena sopstvene lozinke](/sr/getting-started#promena-sopstvene-lozinke). Zatim pratite prve korake sa početne strane: uloge, korisnici, model.

Ako je aplikacija već napravljena u drugoj instalaciji, ne mora da se pravi ponovo: [Prenos šeme](/sr/schema-transfer) je prenosi iz fajla, dok je ova instalacija još prazna.
