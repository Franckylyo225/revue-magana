import { nomComplet, urlSite } from "./texte";

type A = {
  titre: string; sousTitre: string; slug: string; doi: string; datePublication: string | null;
  auteurs: { role: string; auteur: { prenom: string; nom: string } }[];
  numero: { volume: number; numero: number; annee: number } | null;
};
export const adresseArticle = (a: { slug: string }) => `${urlSite()}/articles/${a.slug}`;
export const lienStable = (a: { slug: string; doi: string }) => (a.doi ? `https://doi.org/${a.doi}` : adresseArticle(a));
/** Seuls les auteurs signent la référence ; contributeurs et traducteurs n'y figurent pas. */
export const signatairesDe = (a: A) => {
  const s = a.auteurs.filter((x) => x.role === "auteur" || x.role === "coauteur");
  return (s.length ? s : a.auteurs).map((x) => x.auteur);
};
const casse = (nom: string) => nom.toLocaleLowerCase("fr").replace(/(^|[\s\-’'])(\p{L})/gu, (_, s, l) => s + l.toLocaleUpperCase("fr"));

export function citations(a: A) {
  const s = signatairesDe(a), n = a.numero;
  const titre = a.sousTitre ? `${a.titre} : ${a.sousTitre}` : a.titre;
  const annee = String(n?.annee ?? a.datePublication?.slice(0, 4) ?? "s. d.");
  const vol = n ? `${n.volume}(${n.numero})` : "", lien = lienStable(a);
  const inits = (p: string) => p.split(/[\s]+/).filter(Boolean).map((m) => m.split("-").map((x) => x[0]?.toUpperCase() + ".").join("-")).join(" ");
  const apa = s.map((x) => `${casse(x.nom)}, ${inits(x.prenom)}`);
  const chicago = s.map((x, i) => (i === 0 ? [casse(x.nom), x.prenom] : [x.prenom, casse(x.nom)]).filter(Boolean).join(i === 0 ? ", " : " "));
  const et = (l: string[], mot: string) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")}${mot}${l.at(-1)}`);
  const cle = (s[0]?.nom ?? "magana").normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase() + annee;
  const tex = (t: string) => t.replace(/[{}\\]/g, "").replace(/([&%$#_])/g, "\\$1");
  const champ = (k: string, v: unknown) => (v || v === 0 ? `  ${k} = {${tex(String(v))}},\n` : "");
  const brut = (k: string, v: string) => (v ? `  ${k} = {${v}},\n` : "");
  return {
    textes: {
      "Grenier des savoirs": `${s.map((x) => [x.nom.toLocaleUpperCase("fr"), x.prenom].filter(Boolean).join(", ")).join(" ; ")}. ${annee}. « ${titre} ». MAGANA, ${vol}. ${lien}`,
      APA: `${et(apa, ", & ")} (${annee}). ${titre}. MAGANA, ${vol}. ${lien}`,
      Chicago: `${et(chicago, " et ")}. ${annee}. « ${titre} ». MAGANA ${n ? `${n.volume} (${n.numero})` : ""}. ${lien}`,
    },
    bibtex: `@article{${cle},\n${champ("author", s.map((x) => `${x.nom}, ${x.prenom}`).join(" and "))}${champ("title", titre)}  journal = {MAGANA},\n${champ("year", annee)}${champ("volume", n?.volume)}${champ("number", n?.numero)}${brut("doi", a.doi)}${brut("url", adresseArticle(a))}  issn = {3093-4184}\n}\n`,
    ris: ["TY  - JOUR", ...s.map((x) => `AU  - ${x.nom}, ${x.prenom}`), `TI  - ${titre}`, "JO  - MAGANA", `PY  - ${annee}`, n && `VL  - ${n.volume}`, n && `IS  - ${n.numero}`, "SN  - 3093-4184", a.doi && `DO  - ${a.doi}`, `UR  - ${adresseArticle(a)}`, "ER  - "].filter(Boolean).join("\r\n") + "\r\n",
    cle,
  };
}
export const nomsPour = (a: A) => signatairesDe(a).map(nomComplet);
