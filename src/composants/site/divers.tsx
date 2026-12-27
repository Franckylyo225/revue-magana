import Image from "next/image";
import { ViewTransition, type CSSProperties, type ReactNode } from "react";
import { nomComplet, numeroCourt } from "@/lib/texte";

/** Illustrations de la charte, utilisées quand la rédaction n'a pas fourni d'image. */
const ILLUSTRATIONS = ["/images/orateur.jpg", "/images/tambour.jpg", "/images/medina.jpg", "/images/presse.jpg", "/images/dialogue.jpg", "/images/masque.jpg"];
export const illustration = (image: string | null | undefined, i: number) => image || ILLUSTRATIONS[i % ILLUSTRATIONS.length];

/** Illustration stable d'un numéro : elle ne change pas quand un nouveau numéro paraît. */
export const illustrationNumero = (n: { volume: number; numero: number; couverture: string | null }) =>
  n.couverture || ["/images/orateur.jpg", "/images/masque.jpg", "/images/dialogue.jpg", "/images/presse.jpg", "/images/tambour.jpg", "/images/medina.jpg"][(n.volume * 2 + n.numero) % 6];

type Couvrable = { volume: number; numero: number; annee: number; couverture: string | null; titre: string };
export const Couverture = ({ n, sizes }: { n: Couvrable; sizes: string }) => n.couverture
  ? <div className="couverture"><Image src={n.couverture} alt={`Couverture : ${n.titre}`} fill sizes={sizes} style={{ objectPosition: "center" }} /></div>
  : (
    <div className="couverture typo">
      <Image src="/images/voix.jpg" alt="" fill sizes={sizes} />
      <b>MAGANA</b><span>{numeroCourt(n).toUpperCase()} · {n.annee}</span>
    </div>
  );

/** Couverture qui voyage d'une page à l'autre. Son nom doit rester unique : une seule par numéro et par page. */
export const CouvertureMobile = (p: { n: Couvrable; sizes: string }) => (
  <ViewTransition name={`couverture-${p.n.volume}-${p.n.numero}`} share="couverture-voyage" default="none"><Couverture {...p} /></ViewTransition>
);

export function Bandeau({ image, position, surtitre, titre, accroche, court, children }: {
  image: string; position?: string; surtitre: string; titre: string; accroche?: string; court?: boolean; children?: ReactNode;
}) {
  return (
    <section className={`bandeau sombre${court ? " court" : ""}`}>
      <Image src={image} alt="" fill sizes="100vw" preload style={{ objectPosition: position }} />
      <div className="cadre">
        <span className="surtitre">{surtitre}</span>
        <h1 className="t1">{titre}</h1>
        {accroche && <p className="accroche">{accroche}</p>}
        {children}
      </div>
    </section>
  );
}

export const Blocs = ({ n, blocs, etapes }: { n: number; blocs: { titre: string; texte: string }[]; etapes?: boolean }) => {
  const contenu = blocs.map((b, i) => etapes
    ? <li key={i} className="bloc etape"><span aria-hidden="true">{i + 1}</span><b>{b.titre}</b><p>{b.texte}</p></li>
    : <div key={i} className="bloc"><h3 className="t3">{b.titre}</h3><p>{b.texte}</p></div>);
  const style = { "--n": n } as CSSProperties;
  return etapes ? <ol className="blocs nu" style={style}>{contenu}</ol> : <div className="blocs" style={style}>{contenu}</div>;
};

type Signature = { role: string; auteur: { prenom: string; nom: string } }[];
export const signature = (a: Signature) => a.map((x) => nomComplet(x.auteur) + (x.role === "traducteur" ? " (trad.)" : "")).join(", ");
