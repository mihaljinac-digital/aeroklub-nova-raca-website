# Aeroklub Nova Rača

Izvorni kod stranice https://aeroklub.nova-raca.hr (Next.js, statički izvoz) s malim PHP uređivanjem sadržaja na `/admin`.

## Razvoj
`npm install`, zatim `npm run dev`. Provjera: `npx tsc --noEmit` i `npm run lint`.

## Objava na klupski hosting
`objava/build-ftp.sh https://aeroklub.nova-raca.hr` složi paket u `objava/dist-ftp`. Skripta preuzme sadržaj koji je klub već spremio, pa ga ugradi u HTML. Paket se prenosi FTP-om; `sadrzaj/sadrzaj.json`, `sadrzaj/slike/` i `privatno/` na poslužitelju pripadaju klubu i ne smiju se pregaziti.

## Mape
- `src/` stranica (`pages/v1.tsx` je objavljena verzija)
- `objava/php/` uređivanje, vjetar uživo i Apache postavke
- `3d/` skripte za model aviona i film u Blenderu
- `public/film/` gotov film

Ključ za vjetar i pristupni podaci nisu u repou.
