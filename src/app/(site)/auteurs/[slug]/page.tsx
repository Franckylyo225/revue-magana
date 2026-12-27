import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { estVide } from "@/lib/document";
import { rendreDocument } from "@/lib/rendu";
import { auteurParSlug, auteursPublics } from "@/lib/requetes";
import { initiales, nomComplet, numeroLong } from "@/lib/texte";
import { ROLES } from "@/lib/types";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await auteursPublics()).map((a) => ({ slug: a.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await auteurParSlug((await params).slug);
  return a ? { title: nomComplet(a), description: `Textes de ${nomComplet(a)} parus dans MAGANA.`, alternates: { canonical: `/auteurs/${a.slug}` } } : {};
}

export default async function Page({ params }: P) {
  const a = await auteurParSlug((await params).slug);
  if (!a) notFound();
  const bio = !estVide(a.bio);
  return (
    <>
      <section className="bandeau court sombre">
        <Image src="/images/dialogue.jpg" alt="" fill sizes="100vw" preload />
        <div className="cadre">
          <nav className="ariane" aria-label="Fil d'Ariane"><Link href="/">Accueil</Link><span aria-hidden="true">›</span><a href="/articles?vue=auteurs">Auteurs</a><span aria-hidden="true">›</span><span aria-current="page">{nomComplet(a)}</span></nav>
          <div className="actions" style={{ gap: 32 }}>
            {a.photo ? <Image src={a.photo} alt={`Portrait de ${nomComplet(a)}`} width={180} height={180} className="pastille grande" /> : <span className="pastille grande" aria-hidden="true">{initiales(a)}</span>}
            <div className="pile" style={{ gap: 12 }}>
              <span className="surtitre">{a.textes.length > 0 ? "Auteurs et contributeurs" : "Direction de numéro"}</span>
              <h1 className="t1">{nomComplet(a)}</h1>
              {(a.fonction || a.affiliation) && <p className="accroche" style={{ fontSize: 17 }}>{[a.fonction, a.affiliation].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
        </div>
      </section>
      <div className="cadre deux-col" style={{ paddingBlock: "64px 96px" }}>
        <div className="pile"><span className="surtitre">Dans MAGANA</span><h2 className="t2 petit">Publications</h2></div>
        <div className="pile" style={{ gap: 40 }}>
          {bio && <div className="corps-long riche">{rendreDocument(a.bio)}</div>}
          {a.textes.length > 0 && <div style={{ borderTop: "2px solid var(--encre)" }}>
            {a.textes.map((t) => {
              const role = t.auteurs.find((x) => x.auteurId === a.id)!.role;
              const avec = t.auteurs.filter((x) => x.auteurId !== a.id).map((x) => nomComplet(x.auteur));
              return (
                <Link key={t.id} href={`/articles/${t.slug}`} className="resultat">
                  <span><strong>{t.titre}</strong><span className="qui">{[role !== "auteur" && ROLES[role], avec.length > 0 && `Avec ${avec.join(", ")}`].filter(Boolean).join(" · ")}</span></span>
                  <span className="ou">{numeroLong(t.numero!)}<br />{t.numero!.annee}</span>
                </Link>
              );
            })}
          </div>}
          {a.diriges.length > 0 && (
            <div>
              <h3 className="t3" style={{ paddingBottom: 14, borderBottom: "2px solid var(--encre)" }}>Numéros dirigés</h3>
              {a.diriges.map((n) => <Link key={n.id} href={`/numeros/${n.slug}`} className="resultat"><span><strong>{n.titre}</strong></span><span className="ou">{numeroLong(n)}<br />{n.annee}</span></Link>)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
