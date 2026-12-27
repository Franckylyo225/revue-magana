import type { Metadata } from "next";
import { Bandeau } from "@/composants/site/divers";
import { Paragraphes } from "@/lib/rendu";
import { lirePage } from "@/lib/requetes";
import { slugifier } from "@/lib/texte";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default async function Page() {
  const c = await lirePage("mentions");
  return (
    <>
      <Bandeau court image="/images/masque.jpg" position="70% 35%" surtitre="Informations" titre="Mentions légales" accroche={c.maj && `Dernière mise à jour : ${c.maj}`} />
      <div className="cadre" style={{ paddingBlock: "32px 96px" }}>
        <div className="article riche" style={{ maxWidth: 760, display: "block", paddingBottom: 0 }}>
          {c.sections.map((s, i) => <section key={i} id={slugifier(s.titre)} className="pile" style={{ gap: 12 }}><h2>{s.titre}</h2><Paragraphes texte={s.texte} /></section>)}
        </div>
      </div>
    </>
  );
}
