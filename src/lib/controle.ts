/** Règles éditoriales, partagées par le formulaire (affichage) et le serveur (décision). */
import { estVide } from "./document";
import type { DocRiche, Resume, StatutArticle } from "./types";

type A = {
  titre: string; numeroId: string | null; auteurs: unknown[]; resumes: Resume[];
  corps?: DocRiche | null; references?: DocRiche | null; pdf?: string | null; metaDescription?: string;
};
const fr = (a: A) => a.resumes.find((r) => r.code === "fr");

/** Sans cela, un article ne peut pas rester en ligne ni « prêt ». */
export const manquesVitaux = (a: Pick<A, "titre" | "numeroId" | "auteurs">) => [
  !a.titre.trim() && "un titre",
  !a.auteurs.length && "au moins un auteur ou une autrice",
  !a.numeroId && "un numéro de rattachement",
].filter((x): x is string => !!x);

/** Ce qui empêche de publier un article. Des textes repris de l'ancien site n'ont pas de résumé : ils restent modifiables. */
export const manquesArticle = (a: A) => [...manquesVitaux(a), ...(estVide(fr(a)?.texte) ? ["un résumé en français"] : [])];

export const completude = (a: A) => {
  const faits = [
    !!a.titre.trim(), a.auteurs.length > 0, !!a.numeroId, !estVide(fr(a)?.texte),
    !estVide(a.corps) || !!a.pdf, !estVide(a.references), !!fr(a)?.motsCles.length, !!a.metaDescription?.trim(),
  ];
  return Math.round((faits.filter(Boolean).length / faits.length) * 100);
};

export const enumerer = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`);

/** Libellé et couleur d'un statut d'article, selon l'état de son numéro. */
export const etatArticle = (statut: StatutArticle, numeroPublie: boolean): { ton: StatutArticle; texte: string } =>
  statut === "publie" ? { ton: "publie", texte: "Publié" }
    : statut === "pret" ? { ton: "pret", texte: numeroPublie ? "Prêt · à publier" : "Prêt · numéro non publié" }
      : { ton: "brouillon", texte: "Brouillon" };
