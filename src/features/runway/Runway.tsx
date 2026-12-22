import { useId, useState } from "react";
import s from "./runway.module.css";
import { useWind } from "./useWind";

const rad = (d: number) => (d * Math.PI) / 180;
/** Točka u koordinatama piste (naprijed, lijevo) za zadani smjer polijetanja. */
const at = (hdg: number, fwd: number, left: number) => { const a = rad(hdg); return [300 + Math.sin(a) * fwd - Math.cos(a) * left, 300 - Math.cos(a) * fwd - Math.sin(a) * left] as const; };
const P = (h: number, f: number, l: number) => at(h, f, l).map((v) => v.toFixed(1)).join(" ");

/** Shema piste 05/23: vjetar bira smjer, krug je uvijek lijevi. Oznake daju približni smjer 050°/230°. */
export function Runway() {
  const live = useWind(), [manual, setManual] = useState<{ wind: number; kt: number } | null>(null), id = useId();
  const real = live && { wind: (Math.round((live.dir ?? 0) / 10) * 10) % 360, kt: live.kt };
  const { wind, kt } = manual ?? real ?? { wind: 80, kt: 8 };
  const comp = (h: number) => kt * Math.cos(rad(wind - h)), active = comp(50) >= comp(230) ? 50 : 230;
  const head = Math.round(comp(active)), cross = Math.round(kt * Math.sin(rad(wind - active)));
  const name = active === 50 ? "05" : "23";
  const path = `M${P(active, -150, 0)}L${P(active, 200, 0)}Q${P(active, 232, 0)} ${P(active, 232, 32)}L${P(active, 232, 98)}Q${P(active, 232, 130)} ${P(active, 200, 130)}L${P(active, -200, 130)}Q${P(active, -232, 130)} ${P(active, -232, 98)}L${P(active, -232, 32)}Q${P(active, -232, 0)} ${P(active, -200, 0)}Z`;
  const w = rad(wind), wx = (300 + Math.sin(w) * 262).toFixed(2), wy = (300 - Math.cos(w) * 262).toFixed(2);
  return (
    <div className={s.wrap}>
      <svg viewBox="0 0 600 600" className={s.map} role="img" aria-label={`Pista ${name} u upotrebi, lijevi školski krug`}>
        <circle cx="300" cy="300" r="262" className={s.ring} />
        {Array.from({ length: 36 }, (_, i) => { const a = rad(i * 10), r = i % 9 ? 254 : 244; return <line key={i} x1={(300 + Math.sin(a) * 262).toFixed(2)} y1={(300 - Math.cos(a) * 262).toFixed(2)} x2={(300 + Math.sin(a) * r).toFixed(2)} y2={(300 - Math.cos(a) * r).toFixed(2)} className={s.tick} />; })}
        {([["S", 300, 26], ["I", 582, 306], ["J", 300, 588], ["Z", 18, 306]] as const).map(([t, x, y]) => <text key={t} x={x} y={y} className={s.compass}>{t}</text>)}
        <g transform="rotate(50 300 300)">
          <circle cx="300" cy="157" r="21" className={s.strip} /><path d="M272 450H328L324 478 268 468Z" className={s.strip} /><rect x="289" y="150" width="22" height="300" className={s.strip} />
          <path d="M290 450H310M290 142H310" className={s.threshold} /><line x1="300" y1="422" x2="300" y2="178" className={s.centre} />
          <text x="300" y="442" className={s.num}>05</text><text x="300" y="442" transform="rotate(180 300 300)" className={s.num}>23</text>
        </g>
        <path d={path} className={s.circuit} />
        <g key={active} className={s.plane}><path d="M12 0L-2 3 -5 14 -9 14 -6 3 -13 2 -15 6 -17 6 -16 0 -17 -6 -15 -6 -13 -2 -6 -3 -9 -14 -5 -14 -2 -3Z" /><animateMotion dur="16s" repeatCount="indefinite" rotate="auto" path={path} /></g>
        <g transform={`translate(${wx} ${wy}) rotate(${wind + 180})`} className={s.wind}><path d="M0 -26L11 6 0 0 -11 6Z" /></g>
      </svg>
      <div className={s.panel}>
        <p className={s.now} data-live={live && !manual ? "" : undefined}>
          {live ? <>Sada na pisti: {live.kt === 0 ? "bez vjetra" : `vjetar iz ${String(real!.wind).padStart(3, "0")}°, ${live.kt} kt`}{live.gust && live.gust > live.kt ? `, udari ${live.gust} kt` : ""}{live.temp !== null ? `, ${Math.round(live.temp)} °C` : ""}<small>Izmjereno u {new Date(live.time).toLocaleTimeString("hr-HR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zagreb" })}</small></> : "Primjer, nije trenutni vjetar"}
        </p>
        <p className={s.active}>Pista <b>{name}</b></p>
        <p className={s.sub}>{kt === 0 ? "Bez vjetra su moguća oba smjera." : `Vjetar u nos ${Math.max(0, head)} kt, bočni ${Math.abs(cross)} kt${cross ? (cross > 0 ? " zdesna" : " slijeva") : ""}.`}</p>
        <label htmlFor={`${id}w`}>Vjetar puše iz <output>{String(wind).padStart(3, "0")}°</output></label>
        <input id={`${id}w`} type="range" min="0" max="350" step="10" value={wind} onChange={(e) => setManual({ wind: +e.target.value, kt })} />
        <label htmlFor={`${id}k`}>Brzina vjetra <output>{kt} kt</output></label>
        <input id={`${id}k`} type="range" min="0" max={Math.max(25, live?.kt ?? 0)} value={kt} onChange={(e) => setManual({ wind, kt: +e.target.value })} />
        {live && manual && <button type="button" className={s.back} onClick={() => setManual(null)}>Vrati trenutni vjetar</button>}
        <p className={s.note}>Pomakni vjetar i vidi koja pista tada odgovara. {live && <>Podaci su s <a href="https://www.wunderground.com/dashboard/pws/INOVAR35" target="_blank" rel="noopener noreferrer">postaje INOVAR35</a> i nisu službeno meteorološko izvješće. </>}Shema je ilustrativna i ne služi za navigaciju ni planiranje leta.</p>
      </div>
    </div>
  );
}
