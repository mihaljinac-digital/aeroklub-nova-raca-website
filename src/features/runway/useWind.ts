import { useEffect, useState } from "react";

export type Wind = { dir: number | null; kt: number; gust: number | null; temp: number | null; time: string };
const MAX_AGE = 30 * 60e3;

/** Trenutni vjetar s postaje na pisti; null kad podatka nema ili je stariji od pola sata. */
export function useWind() {
  const [wind, setWind] = useState<Wind | null>(null);
  useEffect(() => {
    let off = false;
    const load = async () => {
      if (document.hidden) return;
      let next: Wind | null = null;
      try {
        const r = await fetch(process.env.NEXT_PUBLIC_CMS ? "/api/vjetar.php" : "/api/vjetar"), d = r.ok ? await r.json() : null;
        if (d?.ok) next = d;
      } catch { /* bez podatka ostaje primjer */ }
      if (!off) setWind((old) => next ?? (old && Date.now() - Date.parse(old.time) < MAX_AGE ? old : null));
    };
    load();
    const t = setInterval(load, 60e3);
    document.addEventListener("visibilitychange", load);
    return () => { off = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, []);
  return wind;
}
