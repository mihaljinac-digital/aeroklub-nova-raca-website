import Head from "next/head";
import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <Head><title>Stranica nije pronađena | Aeroklub Nova Rača</title></Head>
      <main className="grid min-h-screen place-content-center gap-4 bg-[#f3ecdd] p-8 text-[#17191c]">
        <h1 className="text-5xl font-bold">Ova stranica nije sletjela.</h1>
        <p className="text-lg">Adresa ne postoji ili je premještena.</p>
        <Link href="/" className="w-fit bg-[#c8202b] px-6 py-3 font-semibold text-[#fff6e6]">Natrag na naslovnicu</Link>
      </main>
    </>
  );
}
