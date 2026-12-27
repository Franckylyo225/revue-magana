"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { depublierNumero, enregistrerNumero, supprimerNumero, type SaisieNumero } from "@/actions/numeros";
import { etatArticle } from "@/lib/controle";
import { estVide } from "@/lib/document";
import { pluriel } from "@/lib/texte";
import { TYPES, type DocRiche, type StatutArticle, type TypeArticle } from "@/lib/types";
import { ChoixAuteurs, type Fiche } from "./choix-auteurs";
import { Editeur } from "./editeur";
import { appeler, BandeauAvis, ChampFichier, ListeTriable, Pastille, Saisie, useSortieProtegee, type Avis } from "./outils";

export type LigneArticle = { id: string; titre: string; auteurs: string; statut: StatutArticle; type: TypeArticle };
type Champs = Omit<SaisieNumero, "presentation" | "volume" | "numero" | "annee" | "directeurs" | "articles"> & { volume: string; numero: string; annee: string; presentation: DocRiche | null; directeurs: { fiche: Fiche }[]; articles: LigneArticle[] };
export type DepartNumero = { id: string | null; version: number; statut: "brouillon" | "publie"; slug: string; champs: Champs };

const entier = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);

export function EditeurNumero({ depart, libres: libresDepart, fiches: fichesDepart }: { depart: DepartNumero; libres: LigneArticle[]; fiches: Fiche[] }) {
  const router = useRouter();
  const [c, setC] = useState(depart.champs), [meta, setMeta] = useState({ id: depart.id, version: depart.version, statut: depart.statut });
  const [libres, setLibres] = useState(libresDepart), [fiches, setFiches] = useState(fichesDepart);
  const [modifie, setModifie] = useState(false), [occupe, setOccupe] = useState(false), [avis, setAvis] = useState<Avis>(null), [choix, setChoix] = useState(false);
  const fermerAvis = useCallback(() => setAvis(null), []);
  const maj = (p: Partial<Champs>) => { setC((x) => ({ ...x, ...p })); setModifie(true); };
  useSortieProtegee(modifie);

  const enLigne = meta.statut === "publie";
  const prets = c.articles.filter((a) => a.statut === "pret").length, brouillons = c.articles.filter((a) => a.statut === "brouillon").length;
  const nom = c.volume && c.numero ? `Volume ${c.volume}, numéro ${c.numero}` : "Nouveau numéro";
  const etats = (l: { id: string; statut: StatutArticle }[]) => setC((x) => ({ ...x, articles: x.articles.map((a) => ({ ...a, statut: l.find((e) => e.id === a.id)?.statut ?? a.statut })) }));

  const enregistrer = async (publier: boolean) => {
    if (publier && !enLigne && brouillons && !confirm(`${pluriel(brouillons, "article")} encore en brouillon : ${brouillons > 1 ? "ils ne paraîtront" : "il ne paraîtra"} pas avec ce numéro. Publier quand même ?`)) return;
    setOccupe(true);
    const r = await appeler(enregistrerNumero(meta.id, meta.version, {
      ...c, volume: entier(c.volume), numero: entier(c.numero), annee: entier(c.annee),
      directeurs: c.directeurs.map((d) => d.fiche.id), articles: c.articles.map((a) => a.id),
    }, publier));
    setOccupe(false);
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    if (!meta.id) window.history.replaceState(null, "", `/admin/numeros/${r.id}`);
    setMeta({ id: r.id, version: r.version, statut: r.statut }); setC((x) => ({ ...x, datePublication: r.datePublication ?? "" })); etats(r.etats);
    setModifie(false); setAvis({ ton: "ok", texte: r.message || "Enregistré." });
  };
  const depublier = async () => {
    if (!meta.id || !confirm("Retirer ce numéro du site ? Tous ses articles seront retirés avec lui, et resteront prêts à reparaître.")) return;
    setOccupe(true);
    const r = await appeler(depublierNumero(meta.id, meta.version));
    setOccupe(false);
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    setMeta({ ...meta, version: r.version, statut: r.statut }); etats(r.etats); setAvis({ ton: "ok", texte: "Numéro retiré du site." });
  };
  const supprimer = async () => {
    if (!meta.id || !confirm("Supprimer définitivement ce numéro ?")) return;
    const r = await appeler(supprimerNumero(meta.id));
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    setModifie(false); router.push("/admin/numeros");
  };
  const verifs: [boolean, string][] = [
    [!!(c.volume && c.numero && c.annee && c.titre.trim()), "Volume, numéro, année et titre renseignés"],
    [!estVide(c.presentation), estVide(c.presentation) ? "Présentation du dossier à rédiger" : "Présentation du dossier rédigée"],
    [c.articles.length > 0 && !brouillons, !c.articles.length ? "Aucun article au sommaire" : brouillons ? `${brouillons} ${brouillons > 1 ? "articles" : "article"} sur ${c.articles.length} encore en brouillon` : "Tous les articles sont prêts"],
  ];

  return (
    <>
      <div className="barre-actions">
        <div className="rang"><a href="/admin/numeros" className="retour" onClick={(e) => { if (!modifie) { e.preventDefault(); router.push("/admin/numeros"); } }}>← Numéros</a><h1>{nom}</h1><Pastille ton={enLigne ? "publie" : "brouillon"}>{enLigne ? "Publié" : "Brouillon"}</Pastille>{modifie && <span className="discret">Modifications non enregistrées</span>}</div>
        <div className="rang">
          {enLigne ? <>
            <a className="btn contour" href={`/numeros/${depart.slug || `${c.volume}-${c.numero}`}`} target="_blank">Voir sur le site ↗</a>
            <button type="button" className="btn contour" onClick={depublier} disabled={occupe || modifie} title={modifie ? "Enregistrez d'abord vos modifications" : undefined}>Retirer du site</button>
            {prets > 0 && <button type="button" className="btn contour" onClick={() => enregistrer(true)} disabled={occupe}>Publier {prets > 1 ? `les ${prets} textes prêts` : "le texte prêt"}</button>}
            <button type="button" className="btn" onClick={() => enregistrer(false)} disabled={occupe || !modifie}>Mettre à jour</button>
          </> : <>
            <button type="button" className="btn contour" onClick={() => enregistrer(false)} disabled={occupe || (!modifie && !!meta.id)}>Enregistrer le brouillon</button>
            {meta.id && <a className="btn contour" href={`/admin/apercu/numeros/${meta.id}`} target="_blank">Prévisualiser</a>}
            <button type="button" className="btn" onClick={() => enregistrer(true)} disabled={occupe}>Publier</button>
          </>}
        </div>
      </div>
      <BandeauAvis avis={avis} fermer={fermerAvis} />
      <div className="deux-colonnes">
        <div className="pile">
          <section className="carte contenu pile">
            <h2>Informations</h2>
            <div className="trois">
              <Saisie libelle="Volume" type="number" min={1} valeur={c.volume} disabled={enLigne} onChange={(volume) => maj({ volume })} />
              <Saisie libelle="Numéro" type="number" min={0} valeur={c.numero} disabled={enLigne} onChange={(numero) => maj({ numero })} />
              <Saisie libelle="Année" type="number" valeur={c.annee} onChange={(annee) => maj({ annee })} />
            </div>
            <Saisie libelle="Titre ou thème" valeur={c.titre} onChange={(titre) => maj({ titre })} />
            <div className="deux"><Saisie libelle="Rubrique" valeur={c.rubrique} onChange={(rubrique) => maj({ rubrique })} placeholder="Dossier thématique" /><Saisie libelle="DOI du numéro" valeur={c.doi} onChange={(v) => maj({ doi: v })} placeholder="10.46711/magana…" /></div>
            <div className="champ"><span className="faux-label">Présentation du dossier</span><Editeur libelle="Présentation du dossier" outils="texte" bas valeur={c.presentation} onChange={(presentation) => maj({ presentation })} /></div>
          </section>
          <section className="carte">
            <header><div><h2>Sommaire ({c.articles.length})</h2><span className="discret">Glissez les lignes, ou utilisez les flèches, pour changer l'ordre.</span></div>
              <button type="button" className="btn contour petit" aria-expanded={choix} onClick={() => setChoix(!choix)}>+ Associer un article</button></header>
            {choix && <div className="association">{libres.length ? libres.map((a) => <button key={a.id} type="button" onClick={() => { maj({ articles: [...c.articles, a] }); setLibres(libres.filter((x) => x.id !== a.id)); }}><b>{a.titre}</b><small>{a.auteurs || "Sans auteur"}</small></button>) : <p className="discret">Tous les articles ont déjà un numéro. Créez un article et choisissez ce numéro comme rattachement.</p>}</div>}
            {c.articles.length ? <ListeTriable className="sommaire-admin" elements={c.articles} cle={(a) => a.id} nom={(a) => a.titre} onChange={(articles) => maj({ articles })} ligne={(a, i) => {
              const s = etatArticle(a.statut, enLigne);
              return <><span className="numero">{String(i + 1).padStart(2, "0")}</span><span className="qui"><a href={`/admin/articles/${a.id}`}>{a.titre}</a><small>{TYPES[a.type].un}{a.auteurs && ` · ${a.auteurs}`}</small></span><Pastille ton={s.ton}>{s.texte}</Pastille>
                <button type="button" className="croix" aria-label={`Retirer « ${a.titre} » du sommaire`} onClick={() => { if (a.statut === "publie" && !confirm("Cet article est en ligne : il disparaîtra du site à l'enregistrement. Le retirer du sommaire ?")) return; maj({ articles: c.articles.filter((x) => x.id !== a.id) }); setLibres([a, ...libres]); }}>×</button></>;
            }} /> : <p className="vide">Aucun article pour l'instant.</p>}
          </section>
        </div>
        <aside className="pile">
          <section className="carte contenu pile">
            <h2>Publication</h2>
            <Saisie libelle="Date de publication" type="date" valeur={c.datePublication ?? ""} onChange={(datePublication) => maj({ datePublication })} aide={enLigne ? undefined : "Vide : date du jour de la publication."} />
            <label className="case"><input type="checkbox" checked={c.resumesSeulement} onChange={(e) => maj({ resumesSeulement: e.target.checked })} /><span>Résumés seulement<small>Le numéro porte la mention « Résumés en ligne » et ne devient pas le dernier numéro de l'accueil.</small></span></label>
            {!enLigne && <ul className="verifs nu">{verifs.map(([ok, t]) => <li key={t} className={ok ? "ok" : ""}><span aria-hidden="true">{ok ? "✓" : "!"}</span>{t}</li>)}</ul>}
          </section>
          <section className="carte contenu pile"><h2>Direction du numéro</h2>
            <ChoixAuteurs choisis={c.directeurs} onChange={(directeurs) => maj({ directeurs })} fiches={fiches} onNouvelle={(f) => setFiches((l) => [...l, f])} creer={(fiche) => ({ fiche })} invite="Ajouter une personne…" /></section>
          <section className="carte contenu pile"><h2>Fichiers</h2>
            <ChampFichier libelle="Image de couverture" genre="image" valeur={c.couverture ?? ""} onChange={(couverture) => maj({ couverture })} aide="Portrait 3:4, 1 200 px de large au moins. Sans image, une couverture est composée automatiquement." />
            <ChampFichier libelle="Numéro complet en PDF" genre="pdf" valeur={c.pdf ?? ""} onChange={(pdf) => maj({ pdf })} aide="50 Mo au maximum" /></section>
          {meta.id && !enLigne && <button type="button" className="btn danger" onClick={supprimer}>Supprimer le numéro</button>}
        </aside>
      </div>
    </>
  );
}
