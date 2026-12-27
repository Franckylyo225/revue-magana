/** Document de texte enrichi (format JSON de l'éditeur TipTap). */
export type Marque = { type: string; attrs?: Record<string, unknown> };
export type Noeud = { type: string; attrs?: Record<string, unknown>; content?: Noeud[]; marks?: Marque[]; text?: string };
export type DocRiche = { type: "doc"; content?: Noeud[] };

export type Resume = {
  /** Code de langue (fr, en, pnu…) */
  code: string;
  /** Nom de la langue tel qu'affiché : Français, Anglais, Yipunu… */
  langue: string;
  titre: string;
  texte: DocRiche | null;
  motsCles: string[];
};

export type StatutArticle = "brouillon" | "pret" | "publie";
export type TypeArticle = "article" | "presentation" | "pepite" | "note" | "compte-rendu" | "entretien";
export type RoleAuteur = "auteur" | "coauteur" | "contributeur" | "traducteur";

export const TYPES: Record<TypeArticle, { un: string; plusieurs: string }> = {
  article: { un: "Article", plusieurs: "Articles" },
  presentation: { un: "Présentation", plusieurs: "Présentations" },
  pepite: { un: "Pépite", plusieurs: "Pépites" },
  note: { un: "Note de recherche", plusieurs: "Notes de recherche" },
  "compte-rendu": { un: "Compte rendu", plusieurs: "Comptes rendus" },
  entretien: { un: "Entretien", plusieurs: "Entretiens" },
};

export const ROLES: Record<RoleAuteur, string> = {
  auteur: "Auteur·e",
  coauteur: "Coauteur·e",
  contributeur: "Contributeur·rice",
  traducteur: "Traducteur·rice",
};
