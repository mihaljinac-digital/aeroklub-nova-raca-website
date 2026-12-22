import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { Member } from "@/entities/memeber/types";
import type { Content } from "./content";
import { NewsItem } from "@/entities/notification/types";

const read = <T,>(file: string) =>
  Papa.parse<T>(fs.readFileSync(path.join(process.cwd(), "public/data", file), "utf8"), { header: true, skipEmptyLines: true, transform: (v) => v.trim() }).data;

export type SiteData = { members: Member[]; news: NewsItem[] };

/** Sadržaj koji je klub već spremio u /uredi; build-ftp.sh ga preuzme s weba da i izvorni HTML bude svjež. */
export const loadPublished = (): Partial<Content> =>
  process.env.OBJAVLJENI_SADRZAJ ? JSON.parse(fs.readFileSync(process.env.OBJAVLJENI_SADRZAJ, "utf8")) : {};

/** Članovi i novosti uređuju se u public/data/*.csv i ugrađuju pri buildu. */
export const loadSiteData = (): SiteData => ({
  members: read<Member>("members.csv").map((m) => ({ ...m, role: m.role ?? "" })),
  news: read<NewsItem>("notifications.csv").sort((a, b) => b.date.localeCompare(a.date)),
});
