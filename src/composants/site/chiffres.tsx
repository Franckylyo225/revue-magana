"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Chiffres clés : les compteurs partent quand le bloc devient visible (animation dans site.css). */
export function Chiffres({ children }: { children: ReactNode }) {
  const bloc = useRef<HTMLDListElement>(null);
  useEffect(() => {
    const e = bloc.current!;
    const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { e.dataset.vu = ""; o.disconnect(); } }, { threshold: 0.5 });
    o.observe(e);
    return () => o.disconnect();
  }, []);
  return <dl className="chiffres" ref={bloc}>{children}</dl>;
}

/** Le nombre exact reste dans le texte de la page ; seule sa copie visuelle s'anime. */
export const Compteur = ({ n }: { n: number }) => (
  <><span className="vh">{n}</span><span className="compteur" aria-hidden="true" style={{ "--fin": n } as CSSProperties} /></>
);
