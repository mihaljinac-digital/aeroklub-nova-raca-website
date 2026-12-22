import { useState } from "react";
import { nav } from "@/content/site";

export function Menu({ className, openLabel = "Izbornik" }: { className: string; openLabel?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <nav className={className} data-open={open || undefined} aria-label="Glavna navigacija" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-controls="izbornik" onClick={() => setOpen(!open)}>{open ? "Zatvori" : openLabel}</button>
      <ul id="izbornik">{nav.map(([id, label]) => <li key={id}><a href={`#${id}`} onClick={() => setOpen(false)}>{label}</a></li>)}</ul>
    </nav>
  );
}
