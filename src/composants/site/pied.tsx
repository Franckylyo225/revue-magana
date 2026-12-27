import Image from "next/image";
import Link from "next/link";
import { dernierNumero, parametres } from "@/lib/requetes";
import { lienSur } from "@/lib/texte";

export async function Pied() {
  const [p, d] = await Promise.all([parametres(), dernierNumero()]);
  const reseaux = ([["LinkedIn", p.linkedin], ["Facebook", p.facebook], ["X", p.x]] as const).filter(([, u]) => u && lienSur(u));
  return (
    <footer className="pied">
      <div className="cadre colonnes">
        <div>
          <span className="nom">{p.nom}</span>
          <span className="devise">{p.sousTitre}</span>
          <span className="discret">ISSN en ligne {p.issn}</span>
        </div>
        <nav aria-label="Explorer">
          <span className="titre">Explorer</span>
          {d && <Link href={`/numeros/${d.slug}`}>Dernier numéro</Link>}
          <Link href="/numeros">Tous les numéros</Link>
          <Link href="/articles">Articles</Link>
          <a href="/articles?vue=auteurs">Index des auteurs</a>
        </nav>
        <nav aria-label="La revue">
          <span className="titre">La revue</span>
          <Link href="/revue">Présentation</Link>
          <Link href="/revue#comites">Rédaction et comités</Link>
          <Link href="/revue#evaluation">Évaluation</Link>
          <Link href="/revue#mission">Politique éditoriale</Link>
        </nav>
        <nav aria-label="Publier">
          <span className="titre">Publier</span>
          <Link href="/appels">Appels à contribution</Link>
          <Link href="/soumettre">Soumettre un article</Link>
          <Link href="/appels#format">Consignes aux auteurs</Link>
          <Link href="/revue#acces">Politique linguistique</Link>
        </nav>
        <div>
          <span className="titre">Contact</span>
          <a href={`mailto:${p.email}`} style={{ overflowWrap: "anywhere" }}>{p.email}</a>
          {p.telephone && <span>{p.telephone}</span>}
          {p.adresse && <span className="discret">{p.adresse}</span>}
          <span className="discret">{p.editeur}</span>
          {reseaux.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n} ↗</a>)}
        </div>
      </div>
      <div className="cadre logos">
        <span className="titre discret">Avec</span>
        <div>
          <Image src="/logos/grenier.png" alt="Le Grenier des savoirs" width={38} height={38} />
          <Image src="/logos/esbc.png" alt="Éditions science et bien commun" width={48} height={38} />
          <Image src="/logos/ufhb.png" alt="Université Félix Houphouët-Boigny" width={52} height={38} />
        </div>
      </div>
      <div className="bas">
        <div className="cadre">
          <span>{p.nom} · Textes sous licence <a href={lienSur(p.licenceUrl) ?? "#"} rel="license">{p.licence}</a></span>
          <span><Link href="/mentions-legales">Mentions légales</Link><Link href="/mentions-legales#confidentialite">Confidentialité</Link><Link href="/mentions-legales#accessibilite">Accessibilité</Link></span>
        </div>
      </div>
    </footer>
  );
}
