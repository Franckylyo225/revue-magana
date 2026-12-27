import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VueArticle } from "@/composants/site/vue-article";
import { adresseArticle, nomsPour } from "@/lib/citations";
import { articleParSlug, articlesPublies, extrait, parametres } from "@/lib/requetes";
import { lienSur, urlSite } from "@/lib/texte";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await articlesPublies()).map((a) => ({ slug: a.slug }));

const absolu = (u: string) => new URL(u, urlSite()).href;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await articleParSlug((await params).slug);
  if (!a) return {};
  const p = await parametres();
  const noms = nomsPour(a);
  const description = a.metaDescription || extrait(a.resumes, 160) || undefined;
  return {
    title: a.titre, description, authors: noms.map((name) => ({ name })),
    alternates: { canonical: `/articles/${a.slug}` },
    openGraph: { type: "article", title: a.titre, description, authors: noms, publishedTime: a.datePublication ?? undefined, ...(a.image ? { images: [a.image] } : {}) },
    // Balises lues par Google Scholar, Zotero et Mendeley.
    other: Object.fromEntries(Object.entries({
      citation_title: a.sousTitre ? `${a.titre} : ${a.sousTitre}` : a.titre,
      citation_author: noms,
      citation_publication_date: (a.datePublication ?? String(a.numero!.annee)).replaceAll("-", "/"),
      citation_journal_title: p.nom,
      citation_issn: p.issn,
      citation_volume: String(a.numero!.volume),
      citation_issue: String(a.numero!.numero),
      citation_doi: a.doi,
      citation_language: "fr",
      citation_keywords: a.resumes.flatMap((r) => r.motsCles).join("; "),
      citation_abstract_html_url: adresseArticle(a),
      citation_pdf_url: a.pdf ? absolu(a.pdf) : "",
    }).filter(([, v]) => v.length > 0)),
  };
}

export default async function Page({ params }: P) {
  const a = await articleParSlug((await params).slug);
  if (!a) notFound();
  const p = await parametres();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: a.titre, inLanguage: "fr", url: adresseArticle(a),
    datePublished: a.datePublication ?? String(a.numero!.annee), abstract: extrait(a.resumes, 600), isAccessibleForFree: true,
    license: lienSur(p.licenceUrl) ?? undefined, ...(a.doi ? { sameAs: `https://doi.org/${a.doi}` } : {}),
    author: a.auteurs.map((x) => ({ "@type": "Person", name: `${x.auteur.prenom} ${x.auteur.nom}`.trim(), affiliation: x.auteur.affiliation || undefined })),
    isPartOf: { "@type": "PublicationIssue", issueNumber: a.numero!.numero, isPartOf: { "@type": "PublicationVolume", volumeNumber: a.numero!.volume, isPartOf: { "@type": "Periodical", name: p.nom, issn: p.issn } } },
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><VueArticle a={a} /></>;
}
