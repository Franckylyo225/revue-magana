import type { DocRiche, Noeud } from "./types";
import { slugifier } from "./texte";

export const texteDe = (n: Noeud | DocRiche | null | undefined): string => {
  if (!n) return "";
  if ("text" in n && n.text) return n.text;
  const enfants = (n.content ?? []).map(texteDe);
  const bloc = ["doc", "bulletList", "orderedList", "listItem", "blockquote", "table", "tableRow"].includes(n.type);
  return enfants.filter(Boolean).join(bloc ? " " : "");
};

export const estVide = (d: DocRiche | null | undefined): boolean =>
  !d?.content?.some((n) => n.type === "figure" || texteDe(n).trim() !== "");

const parcourir = (n: Noeud | DocRiche, f: (n: Noeud) => void) => {
  for (const e of n.content ?? []) { f(e); parcourir(e, f); }
};

/** Titres de section, dans l'ordre, avec une ancre unique. */
export const titresDe = (d: DocRiche | null | undefined) => {
  const vus = new Map<string, number>();
  const sortie: { id: string; texte: string; niveau: number }[] = [];
  if (d) parcourir(d, (n) => {
    if (n.type !== "heading") return;
    const texte = texteDe(n).trim();
    const base = "s-" + (slugifier(texte) || "section");
    const k = (vus.get(base) ?? 0) + 1;
    vus.set(base, k);
    sortie.push({ id: k > 1 ? `${base}-${k}` : base, texte, niveau: Number(n.attrs?.level ?? 2) });
  });
  return sortie;
};

export const notesDe = (d: DocRiche | null | undefined) => {
  const sortie: string[] = [];
  if (d) parcourir(d, (n) => { if (n.type === "note") sortie.push(String(n.attrs?.texte ?? "")); });
  return sortie;
};

export const compterMots = (d: DocRiche | null | undefined) =>
  (texteDe(d).match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []).length;

export const minutesDeLecture = (mots: number) => Math.max(1, Math.round(mots / 220));

export const docDepuisTexte = (t: string): DocRiche => ({
  type: "doc",
  content: t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => ({ type: "paragraph", content: italiqueVersNoeuds(p) })),
});

/** `*mot*` → mot en italique (notes, références, amorçage). */
export const italiqueVersNoeuds = (t: string): Noeud[] =>
  t.split(/(\*[^*]+\*)/).filter(Boolean).map((m) =>
    m.length > 2 && m.startsWith("*") && m.endsWith("*")
      ? { type: "text", text: m.slice(1, -1), marks: [{ type: "italic" }] }
      : { type: "text", text: m });
