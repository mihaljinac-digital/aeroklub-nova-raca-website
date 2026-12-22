export type Photo = { src: string; alt: string; w: number; h: number };
const ph = (n: string, alt: string, w: number, h: number): Photo => ({ src: `/photos/${n}.webp`, alt, w, h });

export const photos = {
  zalazak: ph("n670ml-zalazak", "Beechcraft Sierra N670ML na stajanci u zalazak sunca", 1800, 633),
  uzPistu: ph("sierra-uz-pistu", "N670ML parkiran uz pistu u Novoj Rači", 1800, 1013),
  naPisti: ph("sierra-na-pisti", "N670ML ispred šume uz pistu Nova Rača", 1800, 1013),
  straga: ph("sierra-straga", "N670ML s otvorenim vratima, pogled straga", 1013, 1800),
  valjak: ph("valjak", "Valjak ravna novi asfalt na početku piste", 1800, 1013),
  asfalt: ph("novi-asfalt", "Svježi asfalt na pragu piste", 1800, 1013),
  oznaka23: ph("oznaka-23", "Bojanje oznake 23 na pisti", 1800, 1013),
  crta: ph("sredisnja-crta", "Nova središnja crta piste", 1800, 1013),
  bojanje: ph("bojanje-praga", "Bojanje praga piste", 1800, 1013),
  prag05: ph("prag-05", "Prag 05 s novim oznakama", 1013, 1800),
  strelica: ph("strelica", "Strelica prema pomaknutom pragu piste", 1013, 1800),
  biciklisti: ph("biciklisti", "Biciklisti na aerodromu ispred aviona", 1800, 1013),
  sajam: ph("sajam-iz-zraka", "Sajam snimljen iz zraka", 1013, 1800),
  suton: ph("zalazak-iz-zraka", "Zalazak sunca ispod krila", 1350, 1800),
  zora: ph("zora-iz-zraka", "Jutarnja izmaglica iz zraka", 1350, 1800),
  magla: ph("magla-iz-zraka", "Polja pod maglom, pogled ispod krila", 1350, 1800),
};
export const gallery: Photo[] = [photos.uzPistu, photos.suton, photos.straga, photos.oznaka23, photos.zora, photos.naPisti, photos.magla, photos.crta, photos.biciklisti];

export const nav = [
  ["avion", "Avion"], ["pista", "Pista"], ["prica", "Priča"], ["novosti", "Novosti"], ["clanovi", "Članovi"], ["galerija", "Galerija"], ["kontakt", "Kontakt"],
] as const;

export const contact = { phone: "+385 99 288 6912", tel: "+385992886912", email: "aeroklub@nova-raca.hr" };

export const runway = [
  ["Smjer", "05 / 23"], ["Dimenzije", "595 × 10 m"], ["Podloga", "asfalt"], ["Nadmorska visina", "131 m / 431 ft"],
  ["Frekvencija", "123,500 MHz"], ["Školski krug", "lijevi, 1000 ft AAL"], ["Mikrolaki", "lijevi, 800 ft AAL"], ["Promet", "javno, VFR, bez naknade, bez carine"], ["Koordinate", "45°47′13″ N, 16°57′50″ E"], ["Vremenska zona", "GMT+1, ljeti GMT+2"], ["Operator", "Aeroklub Nova Rača"],
] as const;
export const runwayEn = "Public VFR airfield. Asphalt runway 05/23, 595 × 10 m (1952 × 33 ft), elevation 431 ft, radio 123.500 MHz. Left-hand circuits: 1000 ft AAL, microlights 800 ft AAL. No landing fee, no customs. Please call before arrival.";

export const aircraftFacts = [
  ["Tip", "Beechcraft A24R Sierra"], ["Godina", "1970."], ["Serijski broj", "MC-65"], ["Motor", "Lycoming IO-360"], ["Snaga", "200 KS"], ["Raspon krila", "9,98 m"], ["Duljina", "7,85 m"], ["Stajni trap", "uvlačivi"],
] as const;

export const story = [
  { year: "70-e", title: "Pista za žute avione", text: "PIK 5. maj gradi pistu za poljoprivredno zrakoplovstvo. S nje desetljećima rade An-2 i Dromader.", photo: null },
  { year: "1991.", title: "Mamac za MiG", text: "U Domovinskom ratu pista je mamac. Avioni i zapovjedništvo skriveni su uz rub šume, tristotinjak metara dalje. MiG-21 je u siječnju 1992. gađao praznu pistu.", photo: null },
  { year: "2008.", title: "Tišina", text: "Prestaju i posljednji poljoprivredni letovi. U svibnju 2015. pista oživi samo za jedan susret ultralakih letjelica.", photo: null },
  { year: "2025.", title: "Valjak, boja, oznake", text: "Klub krpa asfalt, crta prag, središnju crtu i brojeve 05 i 23. Pista opet izgleda kao pista.", photo: photos.valjak },
  { year: "8. 9. 2025.", title: "Ponovno otvorena", text: "Nova Rača službeno je na karti. Devet dana kasnije slijeće i prvi službeni posjetitelj.", photo: photos.prag05 },
  { year: "Danas", title: "Matični aerodrom", text: "Na stajanci stoji Sierra N670ML, a na pisti ima mjesta za svakoga tko voli letjeti.", photo: photos.uzPistu },
] as const;

export const links = {
  Domaći: [["Croatia Airlines", "https://www.croatiaairlines.com/"], ["DHMZ", "https://meteo.hr/"]],
  Strani: [["AirNet", "https://www.airnet.com/"], ["Pipistrel", "https://www.pipistrel-aircraft.com/"], ["Air Création", "https://www.aircreation.fr/"], ["GT Propellers", "https://www.gt-propellers.com/"], ["Garmin Aviation", "https://www.garmin.com/en-US/aviation/"]],
} as const;

export const storySource = { label: "Achtung, Skyhawk!", href: "https://achtungskyhawk.com/2025/09/23/croatias-abandoned-cropdusting-airstrips-nova-raca/" };
