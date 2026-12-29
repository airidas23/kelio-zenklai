# Kelio ženklai

LT ir EN mokymosi programėlė telefonui. Tai bandomoji versija, skirta mokytis saugiai sustojus. Pirmas ekranas yra ženklų katalogas. Atverk ženklą arba rinkis „Treniruotė“.

## Naudojimas „iPhone“

1. Atverk paskelbtą svetainę per „Safari“. Tinka ir jos QR kodas.
2. Pasirink „Bendrinti“ → „Įtraukti į pradžios ekraną“.
3. Jei rodoma, įjunk „Atidaryti kaip internetinę programą“. Spausk „Įtraukti“.
4. Paleisk iš piktogramos, kol turi internetą. Paspausk QR mygtuką. Palauk, kol pamatysi „Katalogas veikia ir be interneto“.

Rekomenduojama pridėti piktogramą prieš pirmą treniruotę. Pažanga ir išsaugoti ženklai saugomi naršyklės „IndexedDB“. „Safari“, įdiegta programėlė ir naujas domenas gali turėti skirtingus įrašus. Išvalius svetainės duomenis, rezultatai dingsta.

Skiltyje „Meniu ir kalba“ → „Išvaizda“ gali rinktis „Juoda“, „Sistema“ arba „Balta“. Numatytasis pasirinkimas „Sistema“ prisitaiko prie įrenginio išvaizdos. Visose temose programėlės piktograma išlieka mėlyna su raudonu kelio ženklu ir sunkvežimiu.

## Turinys ir privatumas

- Katalogas turi du datomis valdomus rinkinius. 2026 m. lapkričio 12 d. redakcijoje yra 296 aktyvūs įrašai. Nuo 2027 m. sausio 1 d. parengta 300 aktyvių įrašų redakcija. Papildomi 11 įrašų rodomi tik archyve.
- Oficialus šaltinis nurodytas kiekviename rinkinyje ir ženklų kortelėse. Anglų vertimas yra neoficialus. Prieš naudojimą mokymams reikia galutinės turinio peržiūros.
- Spausk „Meniu ir kalba“ → „Šaltiniai ir mokymasis“, kad perskaitytum metodikos pagrindimą ir ribas.
- Ši versija neprašo paskyros. Ji nesiunčia atsakymų į serverį. Svetainės prieglobos paslauga aptarnauja įprastas failų užklausas.

## Atkuriamas leidimas

Naudok „Node.js“ 24 arba 26 ir npm. Įdiegimui skirta užrakinta priklausomybių versija. Įdiegimo scenarijų vykdyti nereikia.

```bash
npm ci --ignore-scripts
npm run build
npm test
npm run preview
```

„Vite“ terminale rodo vietinį peržiūros adresą. Į kitą įrenginį šis adresas neperkeliamas. Viešoji versija skirta HTTPS prieglobai.

Po `npm run build` paleisk `npm run test:mobile`, kad patikrintum naršymą, atsakymų patvirtinimą, darbą be ryšio ir padidintą tekstą abiem kalbomis. Testas pats paleidžia vietinę peržiūrą. Pirmą kartą įdiek naršyklę komanda `npx playwright install chromium` arba nurodyk turimos „Chromium“ naršyklės kelią aplinkos kintamuoju `CHROMIUM_PATH`. „Safari“ ir „VoiceOver“ patikrink pačiame „iPhone“.

| Katalogas | Paskirtis |
| --- | --- |
| `src/` | Sąsaja, vietinė pažanga ir mokymosi taisyklės |
| `catalog/` | Abiejų redakcijų duomenys ir iliustracijos |
| `tools/` | Failų kontrolinės sumos, turinio patikros ir darbas be ryšio |
| `tests/` | Mokymosi, diegimo ir talpyklos ribų testai |
| `docs/` | Vieši sugeneruotos svetainės failai |

## Programėlės piktograma

Kelio ženkle pavaizduotas sunkvežimis. Ant jo puspriekabės yra baltas „Truck Drivers“ logotipas. Pakeitęs `design/icon.svg`, paleisk `npm run icons`, tada `npm run build` ir `npm test`. Komanda `npm run icons` sugeneruoja piktogramas kataloge `public/` ir temų pasirinkimui skirtą logotipą `design/company-mark.svg`.

## Svetainės priegloba

„GitHub Pages“ šaltinis yra šakos `main` katalogas `/docs`. Prieš įkeldamas leidimą, sugeneruok jį iš naujo ir patikrink, kad `docs/` sutampa su patikrinta versija. Nenaudok saugyklos šaknies kaip svetainės šaltinio.

Naudok kelią `/kelio-zenklai/` su galiniu pasviruoju brūkšniu. Visi išteklių adresai yra santykiniai. QR kodas naudoja tik katalogo adresą, be paieškos parametrų ir atvertos kortelės.

Pakeitus prieglobą, iš naujo patikrink HTTPS, katalogą, diegimo piktogramą, treniruotę be interneto ir QR adresą. Ankstesnė pažanga į kitą domeną automatiškai nepersikelia. Nekeisk veikiančio portalo DNS.

Norėdamas atkurti ankstesnį leidimą, grąžink patikrintą kodo ir `docs/` rinkinį vienu nauju pakeitimu. Vartotojui reikia užverti visas ankstesnės versijos korteles ir vėl atverti programėlę prisijungus prie interneto.

[Įtraukimas į „iPhone“ pradžios ekraną](https://support.apple.com/lt-lt/guide/iphone/iph42ab2f3a7/ios) · [„GitHub Pages“ priegloba](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
