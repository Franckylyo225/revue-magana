"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const modulo = (x: number, n: number) => ((x % n) + n) % n;

/**
 * Diaporama d'ouverture. Les diapositives sont rendues par le serveur ; seul le mouvement est géré ici.
 * Une position continue suit un ressort : chaque vue reçoit son écart au centre (`--d`, de -1 à 1) et le CSS
 * en déduit glissement, profondeur et fondu. On peut donc cliquer ou glisser en plein mouvement sans à-coup.
 */
export function Hero({ vues, titres }: { vues: ReactNode[]; titres: string[] }) {
  const n = vues.length;
  const [i, setI] = useState(0);
  const [tour, setTour] = useState(0);
  const [arret, setArret] = useState(false);
  const [visible, setVisible] = useState(true);
  const [glisse, setGlisse] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const m = useRef({ p: 0, v: 0, cible: 0, image: 0, avant: 0 });
  const roue = useRef({ cumul: 0, verrou: false, depuis: 0, dernier: 0, minuteur: 0 });
  const vientDeGlisser = useRef(false);
  const doigt = useRef<{ id: number; x: number; y: number; p: number; pris: boolean; dx: number; t: number; v: number } | null>(null);

  const poser = () => {
    hero.current?.querySelectorAll<HTMLElement>(":scope > .vue").forEach((e, k) => {
      const d = modulo(k - m.current.p + n / 2, n) - n / 2;
      e.style.setProperty("--d", Math.max(-1, Math.min(1, d)).toFixed(4));
    });
  };
  const animer = (t: number) => {
    const s = m.current, dt = Math.min(0.032, (t - s.avant) / 1000 || 0.016);
    s.avant = t;
    s.v += (58 * (s.cible - s.p) - 15.2 * s.v) * dt;
    s.p += s.v * dt;
    if (Math.abs(s.cible - s.p) < 0.0008 && Math.abs(s.v) < 0.01) { s.p = s.cible = modulo(s.cible, n); s.v = 0; s.image = 0; poser(); return; }
    poser();
    s.image = requestAnimationFrame(animer);
  };
  const partir = () => {
    const s = m.current;
    if (calme()) { s.p = s.cible; s.v = 0; poser(); return; }
    if (!s.image) { s.avant = 0; s.image = requestAnimationFrame(animer); }
  };
  const aller = (pas: number) => {
    m.current.cible += pas;
    setI(modulo(m.current.cible, n));
    setTour((x) => x + 1);
    partir();
  };

  /** Rejoint une vue par le chemin le plus court. */
  const rejoindre = (k: number) => { const demi = Math.floor((n - 1) / 2), pas = modulo(k - i + demi, n) - demi; if (pas) aller(pas); };

  useEffect(() => {
    const s = m.current, o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    o.observe(hero.current!);
    return () => { o.disconnect(); cancelAnimationFrame(s.image); s.image = 0; };
  }, []);

  /** Trackpad : la vue suit le geste horizontal, une vue par geste ; l'inertie qui suit est ignorée. */
  const surRoue = useRef<(e: WheelEvent) => void>(() => {});
  surRoue.current = (e) => {
    if (n < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const s = m.current, w = roue.current, force = Math.abs(e.deltaX);
    clearTimeout(w.minuteur);
    w.minuteur = window.setTimeout(() => { if (!w.verrou && w.cumul) partir(); w.verrou = false; w.cumul = 0; w.dernier = 0; }, 140);
    if (w.verrou && e.timeStamp - w.depuis > 300 && force > w.dernier * 1.6 + 8) { w.verrou = false; w.cumul = 0; }
    w.dernier = force;
    if (w.verrou) return;
    if (!w.cumul) { cancelAnimationFrame(s.image); s.image = 0; w.cumul = s.p - s.cible; }
    w.cumul += e.deltaX / hero.current!.clientWidth;
    if (Math.abs(w.cumul) > 0.12) { w.verrou = true; w.depuis = e.timeStamp; s.v = Math.sign(w.cumul) * 2; aller(Math.sign(w.cumul)); return; }
    s.p = s.cible + w.cumul; s.v = 0;
    if (!calme()) poser();
  };
  useEffect(() => {
    const e = hero.current!, w = roue.current, f = (x: WheelEvent) => surRoue.current(x);
    // React écoute la molette en mode passif : sans cet abonnement, le geste ferait revenir à la page précédente.
    e.addEventListener("wheel", f, { passive: false });
    return () => { e.removeEventListener("wheel", f); clearTimeout(w.minuteur); };
  }, []);

  const poserDoigt = (e: PointerEvent) => {
    vientDeGlisser.current = false;
    if (n < 2 || !e.isPrimary || e.button !== 0 || (e.target as Element).closest(".commandes button")) return;
    doigt.current = { id: e.pointerId, x: e.clientX, y: e.clientY, p: 0, pris: false, dx: 0, t: e.timeStamp, v: 0 };
  };
  const bougerDoigt = (e: PointerEvent) => {
    const g = doigt.current, s = m.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.pris) {
      if (Math.abs(e.clientX - g.x) < 8 || Math.abs(e.clientX - g.x) < Math.abs(e.clientY - g.y)) return;
      cancelAnimationFrame(s.image); s.image = 0;
      Object.assign(g, { pris: true, x: e.clientX, p: s.p, t: e.timeStamp });
      hero.current!.setPointerCapture(e.pointerId);
      vientDeGlisser.current = true;
      setGlisse(true);
    }
    const dx = Math.max(-1, Math.min(1, (g.x - e.clientX) / hero.current!.clientWidth)), dt = (e.timeStamp - g.t) / 1000;
    if (dt > 0) g.v = 0.6 * g.v + (0.4 * (dx - g.dx)) / dt;
    g.dx = dx; g.t = e.timeStamp;
    s.p = g.p + dx;
    if (!calme()) poser();
  };
  const leverDoigt = (e: PointerEvent) => {
    const g = doigt.current, s = m.current;
    if (!g || g.id !== e.pointerId) return;
    doigt.current = null;
    if (!g.pris) return;
    setGlisse(false);
    const vitesse = e.timeStamp - g.t > 80 || e.type === "pointercancel" ? 0 : g.v;
    // Un cinquième de la largeur, ou un geste vif, suffit pour changer de vue.
    const elan = s.p - s.cible + vitesse * 0.25;
    s.v = Math.max(-4, Math.min(4, vitesse));
    if (Math.abs(elan) > 0.2) aller(Math.sign(elan)); else partir();
  };

  const deux = (x: number) => String(x).padStart(2, "0");
  return (
    <section ref={hero} className={`bandeau hero sombre${arret || !visible || glisse ? " pause" : ""}${glisse ? " glisse" : ""}${n > 1 ? " glissant" : ""}`} aria-roledescription="diaporama" aria-label="À la une"
      onPointerDown={poserDoigt} onPointerMove={bougerDoigt} onPointerUp={leverDoigt} onPointerCancel={leverDoigt}
      onDragStart={(e) => e.preventDefault()} onClickCapture={(e) => { if (vientDeGlisser.current) { e.preventDefault(); e.stopPropagation(); vientDeGlisser.current = false; } }}>
      {vues.map((v, k) => (
        <div key={k} className="vue" role="group" aria-roledescription="diapositive" aria-label={`${k + 1} sur ${n}`} inert={k !== i} style={{ "--d": k ? 1 : 0 } as CSSProperties}>{v}</div>
      ))}
      {n > 1 && (
        <div className="commandes">
          <div className="cadre" onKeyDown={(e) => { if (e.key === "ArrowRight") aller(1); if (e.key === "ArrowLeft") aller(-1); }}>
            <b className="vh" aria-live={arret ? "polite" : "off"}><span>Diapositive </span>{deux(i + 1)}</b>
            <div className="etapes-hero">
              {titres.map((t, k) => (
                <button key={t} type="button" aria-current={k === i ? "true" : undefined} onClick={() => rejoindre(k)}>
                  <span className="jauge" aria-hidden="true">{k === i && <em key={tour} onAnimationEnd={() => aller(1)} />}</span>
                  <small aria-hidden="true">{deux(k + 1)}</small><span className="nom">{t}</span>
                </button>
              ))}
            </div>
            <button type="button" className="rond lecture-auto" aria-label={arret ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setArret(!arret)}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">{arret ? <path d="M3 1v12l10-6Z" /> : <path d="M2 1h3.4v12H2zM8.6 1H12v12H8.6z" />}</svg>
            </button>
            <button type="button" className="rond" aria-label="Diapositive précédente" onClick={() => aller(-1)}>←</button>
            <button type="button" className="rond" aria-label="Diapositive suivante" onClick={() => aller(1)}>→</button>
          </div>
        </div>
      )}
    </section>
  );
}
