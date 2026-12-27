export const slugifier = (s: string) => {
  const propre = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  // Coupe entre deux mots, jamais au milieu.
  return propre.length <= 80 ? propre : propre.slice(0, 81).replace(/-[^-]*$/, "");
};

/** Comparaison de recherche : sans accents, sans casse, apostrophes unifiées. */
export const normaliser = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, " ");

export const nomComplet = (a: { prenom: string; nom: string }) => [a.prenom, a.nom].filter(Boolean).join(" ");
export const initiales = (a: { prenom: string; nom: string }) =>
  ((a.prenom.trim()[0] ?? "") + (a.nom.trim()[0] ?? "")).toUpperCase();

/** "2026-08-10" → "10 août 2026" */
export const dateLongue = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : "";

export const dateHeure = (d: Date | null | undefined) =>
  d ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" }).format(d) : "—";

export const pluriel = (n: number, un: string, plusieurs = un + "s") => `${n} ${n > 1 ? plusieurs : un}`;

export const couper = (s: string, n: number) => {
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, c.lastIndexOf(" ") > n * 0.6 ? c.lastIndexOf(" ") : n).replace(/[\s,;:.]+$/, "") + "…";
};

type N = { volume: number; numero: number };
export const numeroLong = (n: N) => `Volume ${n.volume}, numéro ${n.numero}`;
export const numeroCourt = (n: N) => `Vol. ${n.volume} · N° ${n.numero}`;

export const urlSite = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** Liens saisis par la rédaction : on n'accepte que des adresses sans danger. */
export const lienSur = (href: unknown): string | null => {
  if (typeof href !== "string") return null;
  const h = href.trim();
  if (/^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(h)) return h;
  return null;
};
