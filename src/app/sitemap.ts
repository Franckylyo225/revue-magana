import type { MetadataRoute } from "next";
import { articlesPublies, auteursPublics, numerosPublies } from "@/lib/requetes";
import { urlSite } from "@/lib/texte";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [n, a, u] = await Promise.all([numerosPublies(), articlesPublies(), auteursPublics()]);
  const b = urlSite();
  return [
    ...["", "/revue", "/numeros", "/articles", "/appels", "/soumettre"].map((p) => ({ url: b + p })),
    ...n.map((x) => ({ url: `${b}/numeros/${x.slug}`, lastModified: x.modifieLe })),
    ...a.map((x) => ({ url: `${b}/articles/${x.slug}`, lastModified: x.modifieLe })),
    ...u.map((x) => ({ url: `${b}/auteurs/${x.slug}` })),
  ];
}
