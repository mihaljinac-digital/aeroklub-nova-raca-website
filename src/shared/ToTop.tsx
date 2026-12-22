import { useEffect, useState } from "react";

/** Strelica za povratak na vrh; vidi se tek pri samom dnu stranice. */
export function ToTop({ className }: { className: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => setShow(document.documentElement.scrollHeight - innerHeight - scrollY < innerHeight * 0.6);
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  // Skok bez animacije: glatki povratak bi u trenu odvrtio cijeli film unatrag.
  const go = () => { scrollTo({ top: 0, behavior: "instant" }); document.querySelector<HTMLElement>("header a")?.focus({ preventScroll: true }); };
  return (
    <button type="button" className={className} data-show={show || undefined} onClick={go} aria-label="Natrag na vrh">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7" /></svg>
    </button>
  );
}
