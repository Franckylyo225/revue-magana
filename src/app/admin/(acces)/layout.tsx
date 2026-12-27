import Image from "next/image";
import Link from "next/link";
import { Cadre } from "@/composants/admin/cadre";
import { Logo } from "@/composants/site/icones";
import { parametres } from "@/lib/requetes";

export default async function Acces({ children }: { children: React.ReactNode }) {
  const p = await parametres();
  return (
    <Cadre classe="acces">
      <div className="affiche">
        <Image src="/images/masque.jpg" alt="" fill sizes="(max-width: 960px) 100vw, 50vw" preload />
        <Link href="/" className="marque"><Logo />MAGANA</Link>
        <div><span className="surtitre">Espace de rédaction</span><p className="phrase">Mettre en forme, relire et publier les numéros de la revue.</p><p>Accès réservé à l'équipe de rédaction. Les lecteurs n'ont pas besoin de compte.</p></div>
        <small>ISSN {p.issn}</small>
      </div>
      <main>
        <Link href="/" className="retour-site">Voir le site public ↗</Link>
        {children}
        <small>{p.nom} · Espace réservé à la rédaction</small>
      </main>
    </Cadre>
  );
}
