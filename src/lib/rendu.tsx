import Image from "next/image";
import type { ReactNode } from "react";
import type { DocRiche, Noeud } from "./types";
import { italiqueVersNoeuds, titresDe } from "./document";
import { lienSur } from "./texte";

const MARQUES: Record<string, string> = {
  bold: "strong", italic: "em", underline: "u", strike: "s", superscript: "sup", subscript: "sub",
};

function texte(n: Noeud, cle: number): ReactNode {
  let sortie: ReactNode = n.text ?? "";
  for (const m of n.marks ?? []) {
    if (m.type === "link") {
      const href = lienSur(m.attrs?.href);
      if (href) sortie = /^https?:/i.test(href)
        ? <a href={href} target="_blank" rel="noopener noreferrer">{sortie}</a>
        : <a href={href}>{sortie}</a>;
    } else if (MARQUES[m.type]) {
      const B = MARQUES[m.type] as "strong";
      sortie = <B>{sortie}</B>;
    }
  }
  return <span key={cle} style={{ display: "contents" }}>{sortie}</span>;
}

const nombre = (v: unknown, defaut: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : defaut; };

/**
 * Transforme le document de l'éditeur en éléments React.
 * Tout nœud inconnu est ignoré : aucun HTML saisi n'est injecté dans la page.
 */
export function rendreDocument(doc: DocRiche | null | undefined): ReactNode {
  if (!doc) return null;
  const titres = titresDe(doc);
  let iTitre = 0, iNote = 0;

  const bloc = (n: Noeud, k: number): ReactNode => {
    const enfants = () => (n.content ?? []).map(bloc);
    switch (n.type) {
      case "text": return n.marks?.length ? texte(n, k) : n.text;
      case "paragraph": return n.content?.length ? <p key={k}>{enfants()}</p> : null;
      case "heading": {
        const t = titres[iTitre++];
        const H = Number(n.attrs?.level) === 3 ? "h3" : "h2";
        return <H key={k} id={t?.id}>{enfants()}</H>;
      }
      case "bulletList": return <ul key={k}>{enfants()}</ul>;
      case "orderedList": return <ol key={k} start={nombre(n.attrs?.start, 1)}>{enfants()}</ol>;
      case "listItem": return <li key={k}>{enfants()}</li>;
      case "blockquote": return <blockquote key={k}>{enfants()}</blockquote>;
      case "hardBreak": return <br key={k} />;
      case "note": {
        const i = ++iNote;
        return <sup key={k} className="appel"><a href={`#note-${i}`} id={`appel-${i}`} aria-label={`Note ${i}`}>{i}</a></sup>;
      }
      case "figure": {
        const src = lienSur(n.attrs?.src);
        if (!src) return null;
        const legende = String(n.attrs?.legende ?? ""), credit = String(n.attrs?.credit ?? "");
        return (
          <figure key={k}>
            <Image src={src} alt={String(n.attrs?.alt ?? "")} width={nombre(n.attrs?.largeur, 1600)} height={nombre(n.attrs?.hauteur, 900)} sizes="(max-width: 900px) 100vw, 860px" />
            {(legende || credit) && <figcaption>{legende}{credit && <small> {credit}</small>}</figcaption>}
          </figure>
        );
      }
      case "table": {
        const legende = String(n.attrs?.legende ?? "");
        return (
          <div key={k} className="tableau" tabIndex={0} role="group" aria-label={legende || "Tableau"}>
            <table>{legende && <caption>{legende}</caption>}<tbody>{enfants()}</tbody></table>
          </div>
        );
      }
      case "tableRow": return <tr key={k}>{enfants()}</tr>;
      case "tableHeader": case "tableCell": {
        const C = n.type === "tableHeader" ? "th" : "td";
        return <C key={k} colSpan={nombre(n.attrs?.colspan, 1)} rowSpan={nombre(n.attrs?.rowspan, 1)}>{enfants()}</C>;
      }
      default: return null;
    }
  };
  return (doc.content ?? []).map(bloc);
}

/** Texte simple où `*mot*` donne de l'italique. */
export const rendreItalique = (t: string): ReactNode =>
  italiqueVersNoeuds(t).map((n, i) => (n.marks ? <em key={i}>{n.text}</em> : n.text));

/** Texte à paragraphes séparés par une ligne vide. */
export const Paragraphes = ({ texte }: { texte: string }) =>
  <>{texte.split(/\n{2,}/).filter((p) => p.trim()).map((p, i) => <p key={i}>{rendreItalique(p.trim())}</p>)}</>;
