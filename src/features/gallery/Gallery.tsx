/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { gallery, type Photo } from "@/content/site";
import { asset } from "@/shared/asset";
import s from "./gallery.module.css";

export function Gallery({ className, photos = gallery }: { className: string; photos?: Photo[] }) {
  const dlg = useRef<HTMLDialogElement>(null), [i, setI] = useState(0);
  const go = (d: number) => setI((v) => (v + d + photos.length) % photos.length), p = photos[i] ?? photos[0];
  return (
    <>
      <div className={className}>
        {photos.map((g, n) => <button key={`${g.src}-${n}`} type="button" className={s.item} onClick={() => { setI(n); dlg.current?.showModal(); }} aria-label={`Povećaj: ${g.alt}`}><img src={asset(g.src)} alt={g.alt} width={g.w} height={g.h} loading="lazy" /></button>)}
      </div>
      <dialog ref={dlg} className={s.dialog} aria-label="Galerija" onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        <img src={asset(p.src)} alt={p.alt} width={p.w} height={p.h} loading="lazy" />
        <div className={s.row}><button type="button" onClick={() => go(-1)}>Prethodna</button><span>{p.alt}</span><button type="button" onClick={() => go(1)}>Sljedeća</button><button type="button" onClick={() => dlg.current?.close()}>Zatvori</button></div>
      </dialog>
    </>
  );
}
