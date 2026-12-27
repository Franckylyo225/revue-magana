import type { Metadata } from "next";
import Link from "next/link";
import { CadreSite } from "@/composants/site/cadre-site";
import { numerosPublies } from "@/lib/requetes";
import { numeroLong } from "@/lib/texte";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

export default async function Introuvable() {
  const recents = (await numerosPublies()).slice(0, 2);
  return (
    <CadreSite>
      <div className="cadre deux-col" style={{ paddingBlock: "96px 120px", alignItems: "center" }}>
        <div aria-hidden="true" style={{ fontFamily: "var(--serif)", fontSize: 150, lineHeight: 0.9, letterSpacing: "-.05em", color: "var(--terre)" }}>404</div>
        <div className="pile" style={{ gap: 22, maxWidth: 640 }}>
          <span className="surtitre">Erreur 404</span>
          <h1 className="t1">Cette page est introuvable</h1>
          <p className="corps-long">L’adresse a peut-être changé ou contient une faute de frappe. Lancez une recherche ou reprenez depuis les numéros.</p>
          <form action="/articles" role="search" className="barre-recherche">
            <label htmlFor="q-404" className="vh">Rechercher dans la revue</label>
            <input id="q-404" name="q" type="search" placeholder="Article, auteur, mot-clé…" style={{ border: "1px solid var(--bord)", background: "#fff" }} />
            <button className="btn">Rechercher</button>
          </form>
          {recents.map((n) => <Link key={n.id} href={`/numeros/${n.slug}`} className="t3" style={{ color: "var(--encre)" }}>{numeroLong(n)} — {n.titre}</Link>)}
          <Link href="/numeros" className="lien">Tous les numéros →</Link>
        </div>
      </div>
    </CadreSite>
  );
}
