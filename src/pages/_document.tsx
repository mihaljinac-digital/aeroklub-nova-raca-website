import { Head, Html, Main, NextScript } from "next/document";
import { asset } from "@/shared/asset";

export default function Document() {
  return (
    <Html lang="hr">
      {/* Google smije samo na klupsku domenu (build-ftp.sh); probne kopije ostaju skrivene */}
      <Head><link rel="icon" type="image/svg+xml" href={asset("/favicon.svg")} />{!process.env.NEXT_PUBLIC_CMS && <meta name="robots" content="noindex, nofollow" />}</Head>
      <body><Main /><NextScript /></body>
    </Html>
  );
}
