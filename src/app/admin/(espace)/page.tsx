import Link from "next/link";
import { Tete } from "@/composants/admin/cadre";
import { completude } from "@/lib/controle";
import { exigerEditeur } from "@/lib/auth";
import { PAGES, estClePage } from "@/lib/pages";
import { pagesModifiees, tousArticles, tousAuteurs, tousNumeros } from "@/lib/requetes";
import { dateHeure, numeroCourt, pluriel } from "@/lib/texte";

export default async function TableauDeBord() {
  const u = await exigerEditeur();
  const [numeros, articles, auteurs, pages] = await Promise.all([tousNumeros(), tousArticles(), tousAuteurs(), pagesModifiees()]);
  const publies = articles.filter((a) => a.statut === "publie").length, cours = articles.filter((a) => a.statut !== "publie");
  const enPrep = numeros.find((n) => n.statut === "brouillon");
  const mois = new Date(); mois.setDate(1); mois.setHours(0, 0, 0, 0);
  const jour = new Date(); jour.setHours(0, 0, 0, 0);
  const pretsPrep = enPrep?.articles.filter((a) => a.statut !== "brouillon").length ?? 0;
  const chiffres = [
    ["Numéros", numeros.length, `${numeros.filter((n) => n.statut === "publie").length} publiés · ${pluriel(numeros.filter((n) => n.statut !== "publie").length, "brouillon")}`, "/admin/numeros"],
    ["Articles", articles.length, `${publies} publiés · ${cours.length} en préparation`, "/admin/articles"],
    ["Auteurs", auteurs.length, `${pluriel(auteurs.filter((a) => a.creeLe >= mois).length, "fiche ajoutée", "fiches ajoutées")} ce mois-ci`, "/admin/auteurs"],
    ["En préparation", cours.length, `${pluriel(cours.filter((a) => a.modifieLe >= jour).length, "modifié", "modifiés")} aujourd'hui`, "/admin/articles?statut=cours"],
  ] as const;
  const recents = [
    ...numeros.filter((n) => n.statut === "publie" && n.publieLe).map((n) => ({ genre: "Numéro", titre: `${numeroCourt(n)} — ${n.titre}`, le: n.publieLe!, lien: `/admin/numeros/${n.id}`, par: "" })),
    ...articles.filter((a) => a.statut === "publie" && a.publieLe).map((a) => ({ genre: "Article", titre: a.titre, le: a.publieLe!, lien: `/admin/articles/${a.id}`, par: a.editeur?.nom ?? "" })),
    ...pages.filter((p) => estClePage(p.cle)).map((p) => ({ genre: "Page", titre: PAGES[p.cle as keyof typeof PAGES].nom, le: p.modifieLe, lien: p.cle === "parametres" ? "/admin/parametres" : `/admin/pages/${p.cle}`, par: p.editeur?.nom ?? "" })),
  ].sort((a, b) => +b.le - +a.le).slice(0, 6);

  return (
    <div className="page">
      <Tete titre={`Bonjour, ${u.nom.split(" ")[0]}`} sous={enPrep ? `${numeroCourt(enPrep)} est en préparation : ${pretsPrep} ${pretsPrep > 1 ? "articles prêts" : "article prêt"} sur ${enPrep.articles.length}.` : "Aucun numéro en préparation pour l'instant."}>
        <Link href="/admin/numeros/nouveau" className="btn contour">+ Nouveau numéro</Link><Link href="/admin/articles/nouveau" className="btn">+ Nouvel article</Link>
      </Tete>
      <div className="chiffres">{chiffres.map(([t, n, note, lien]) => <Link key={t} href={lien} className="carte"><span>{t}</span><strong>{n}</strong><small>{note}</small></Link>)}</div>
      <div className="duo">
        <section className="carte"><header><h2>À terminer</h2><Link href="/admin/articles">Voir tous les articles</Link></header>
          {cours.length ? <ul className="lignes nu">{cours.slice(0, 6).map((a) => { const n = completude(a); return (
            <li key={a.id}><span className="qui"><Link href={`/admin/articles/${a.id}`}>{a.titre}</Link><small>{a.numero ? numeroCourt(a.numero) : "Sans numéro"} · {dateHeure(a.modifieLe)}{a.editeur && ` · ${a.editeur.nom}`}</small></span>
              <span className="avancement"><small>{n} % complété</small><progress max={100} value={n} aria-label={`${a.titre} : ${n} % complété`} /></span></li>); })}</ul>
            : <p className="vide">Tous les textes sont en ligne. <Link href="/admin/articles/nouveau">Commencer un nouvel article</Link></p>}</section>
        <section className="carte"><header><h2>Dernières publications</h2><a href="/" target="_blank">Voir le site ↗</a></header>
          <ul className="lignes nu">{recents.map((r, i) => <li key={i} className="recent"><span className="genre">{r.genre}</span><span className="qui"><Link href={r.lien}>{r.titre}</Link><small>{dateHeure(r.le)}{r.par && ` · ${r.par}`}</small></span></li>)}</ul></section>
      </div>
    </div>
  );
}
