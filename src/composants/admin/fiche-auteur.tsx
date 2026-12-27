"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { enregistrerAuteur, supprimerAuteur } from "@/actions/auteurs";
import { initiales, nomComplet, slugifier } from "@/lib/texte";
import type { DocRiche } from "@/lib/types";
import { Editeur } from "./editeur";
import { appeler, BandeauAvis, Champ, ChampFichier, Pastille, Saisie, useSortieProtegee, type Avis } from "./outils";

type Champs = { prenom: string; nom: string; slug: string; affiliation: string; fonction: string; bio: DocRiche | null; photo: string };
type Lie = { id: string; titre: string; numero: string; role: string; ton: "brouillon" | "pret" | "publie"; etat: string };

export function FicheAuteur({ id: idDepart, champs, visible, lies, diriges }: { id: string | null; champs: Champs; visible: boolean; lies: Lie[]; diriges: { id: string; nom: string }[] }) {
  const router = useRouter();
  const [c, setC] = useState(champs), [id, setId] = useState(idDepart), [modifie, setModifie] = useState(false), [occupe, setOccupe] = useState(false), [avis, setAvis] = useState<Avis>(null);
  const fermerAvis = useCallback(() => setAvis(null), []);
  const maj = (p: Partial<Champs>) => { setC((x) => ({ ...x, ...p })); setModifie(true); };
  useSortieProtegee(modifie);
  const enregistrer = async () => {
    setOccupe(true);
    const r = await appeler(enregistrerAuteur(id, c));
    setOccupe(false);
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    if (!id) window.history.replaceState(null, "", `/admin/auteurs/${r.id}`);
    setId(r.id); setC((x) => ({ ...x, slug: r.slug })); setModifie(false); setAvis({ ton: "ok", texte: "Fiche enregistrée." });
  };
  const supprimer = async () => {
    if (!id || !confirm(`Supprimer la fiche de ${nomComplet(c)} ?`)) return;
    const r = await appeler(supprimerAuteur(id));
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    setModifie(false); router.push("/admin/auteurs");
  };
  const lie = lies.length + diriges.length > 0;
  return (
    <>
      <div className="barre-actions">
        <div className="rang"><a href="/admin/auteurs" className="retour" onClick={(e) => { if (!modifie) { e.preventDefault(); router.push("/admin/auteurs"); } }}>← Auteurs</a><h1>{nomComplet(c) || "Nouvelle fiche"}</h1>{modifie && <span className="discret">Modifications non enregistrées</span>}</div>
        <div className="rang">{visible && <a className="btn contour" href={`/auteurs/${c.slug}`} target="_blank">Voir le profil public ↗</a>}<button type="button" className="btn" onClick={enregistrer} disabled={occupe || (!modifie && !!id)}>Enregistrer</button></div>
      </div>
      <BandeauAvis avis={avis} fermer={fermerAvis} />
      <div className="deux-colonnes">
        <div className="pile">
          <section className="carte contenu pile"><h2>Identité</h2>
            <div className="deux"><Saisie libelle="Prénom" valeur={c.prenom} onChange={(prenom) => maj({ prenom })} /><Saisie libelle="Nom" valeur={c.nom} onChange={(nom) => maj({ nom })} />
              <Saisie libelle="Institution" valeur={c.affiliation} onChange={(affiliation) => maj({ affiliation })} placeholder="Université, pays" /><Saisie libelle="Fonction ou spécialité" valeur={c.fonction} onChange={(fonction) => maj({ fonction })} /></div>
            <div className="champ"><span className="faux-label">Biographie</span><Editeur libelle="Biographie" outils="simple" bas valeur={c.bio} onChange={(bio) => maj({ bio })} invite="Facultative" /></div>
          </section>
          {idDepart && <section className="carte"><header><h2>Articles liés ({lies.length})</h2><span className="discret">Le rôle se règle dans chaque article.</span></header>
            {lies.length ? <ul className="lignes nu">{lies.map((a) => <li key={a.id}><a href={`/admin/articles/${a.id}`}>{a.titre}</a><span className="discret">{[a.numero, a.role].filter(Boolean).join(" · ")}</span><Pastille ton={a.ton}>{a.etat}</Pastille></li>)}</ul> : <p className="vide">Aucun article pour l'instant.</p>}
            {diriges.length > 0 && <p className="vide">Direction : {diriges.map((d, i) => <span key={d.id}>{i > 0 && ", "}<a href={`/admin/numeros/${d.id}`}>{d.nom}</a></span>)}</p>}</section>}
        </div>
        <aside className="pile">
          <section className="carte contenu pile centre"><h2>Photo <small>(facultative)</small></h2>
            {!c.photo && <span className="rond geant" aria-hidden="true">{initiales(c) || "?"}</span>}
            <ChampFichier libelle="Photo" genre="image" rond valeur={c.photo} onChange={(photo) => maj({ photo })} aide="Sans photo, les initiales s'affichent sur le site." /></section>
          <section className="carte contenu pile"><h2>Adresse du profil</h2>
            <Champ libelle="Identifiant" aide={visible ? "L'adresse d'un profil en ligne ne change plus." : "Laissez vide pour la créer à partir du nom."}>{(p) => <span className="avec-prefixe"><span>/auteurs/</span><input {...p} value={c.slug} disabled={visible} placeholder={slugifier(nomComplet(c))} onChange={(e) => maj({ slug: e.target.value })} /></span>}</Champ></section>
          <p className="note-jaune">Cette fiche ne donne aucun accès : un auteur ou un contributeur ne peut rien publier lui-même.</p>
          {id && (lie ? <p className="discret">Une fiche liée à des articles ou à un numéro ne peut pas être supprimée.</p> : <button type="button" className="btn danger" onClick={supprimer}>Supprimer la fiche</button>)}
        </aside>
      </div>
    </>
  );
}
