import type { Metadata } from "next";
import Link from "next/link";
import { Bandeau } from "@/composants/site/divers";
import { lirePage, parametres } from "@/lib/requetes";
import { lienSur } from "@/lib/texte";

export const metadata: Metadata = { title: "Soumettre un article", description: "Procédure de soumission d'un article à la revue MAGANA.", alternates: { canonical: "/soumettre" } };

export default async function Page() {
  const [c, p] = await Promise.all([lirePage("soumettre"), parametres()]);
  const docs = c.documents.map((d) => ({ ...d, lien: lienSur(d.lien) })).filter((d) => d.lien);
  return (
    <>
      <Bandeau image="/images/dialogue.jpg" surtitre="Soumettre" titre={c.titre} accroche={c.accroche} />
      <div className="cadre soumission">
        <div className="pile">
          <span className="surtitre">Procédure</span><h2 className="t2 petit">{c.etapesTitre}</h2>
          <ol className="etapes">{c.etapes.map((e, i) => <li key={i}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><div><b>{e.titre}</b><p>{e.texte}</p></div></li>)}</ol>
          <div className="pile" style={{ paddingTop: 32 }}><span className="surtitre">Avant d’envoyer</span><h2 className="t2 petit">Liste de vérification</h2><ul className="coches">{c.verifications.map((v) => <li key={v}>{v}</li>)}</ul></div>
        </div>
        <aside>
          <div className="adresse">
            <span className="titre-boite">Adresse de la rédaction</span>
            <a className="mail" href={`mailto:${p.email}`}>{p.email}</a>
            {c.objet && <p>Objet conseillé : « {c.objet} ».</p>}
            <a className="btn" href={`mailto:${p.email}?subject=${encodeURIComponent(c.objet)}`}>Écrire à la rédaction ↗</a>
          </div>
          {docs.length > 0 && <div className="bloc documents"><span className="titre-boite">Documents utiles</span><div>{docs.map((d) => <a key={d.titre} href={d.lien!}>{d.titre} <span aria-hidden="true">{d.lien!.startsWith("/") && !d.lien!.startsWith("/medias") ? "→" : "↗"}</span></a>)}</div></div>}
          <Link href="/appels" className="lien">← Voir les appels à contribution</Link>
        </aside>
      </div>
    </>
  );
}
