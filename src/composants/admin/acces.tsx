"use client";
import { useActionState, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { choisirMotDePasse, connexion } from "@/actions/session";
import { annulerInvitation, changerMonCompte, inviter, modifierUtilisateur, nouveauLien } from "@/actions/utilisateurs";
import { LONGUEUR_MIN } from "@/lib/mot-de-passe";
import { appeler, BandeauAvis, Saisie, type Avis } from "./outils";

const MotDePasse = ({ nom, libelle, nouveau, aide }: { nom: string; libelle: string; nouveau?: boolean; aide?: string }) => (
  <div className="champ"><label htmlFor={nom}>{libelle}</label><input id={nom} name={nom} type="password" required minLength={nouveau ? LONGUEUR_MIN : undefined} autoComplete={nouveau ? "new-password" : "current-password"} />{aide && <small>{aide}</small>}</div>
);

export function FormConnexion() {
  const [e, action, occupe] = useActionState(connexion, null);
  return (
    <form action={action} className="form-acces">
      <div><h1>Connexion</h1><p className="discret">Saisissez vos identifiants d'éditeur.</p></div>
      {e?.erreur && <p className="note-rouge" role="alert">{e.erreur}</p>}
      <div className="champ"><label htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" required autoComplete="username" defaultValue={e?.email} key={e?.email} /></div>
      <MotDePasse nom="mdp" libelle="Mot de passe" />
      <label className="case"><input type="checkbox" name="rester" /><span>Rester connecté sur cet appareil</span></label>
      <button className="btn" disabled={occupe}>{occupe ? "Connexion…" : "Se connecter"}</button>
      <p className="discret aide-acces">Mot de passe oublié, ou pas encore d'accès ? Demandez un lien au super administrateur de la revue.</p>
    </form>
  );
}

export function FormMotDePasse({ jeton, nom }: { jeton: string; nom: string }) {
  const [e, action, occupe] = useActionState(choisirMotDePasse.bind(null, jeton), null);
  return (
    <form action={action} className="form-acces">
      <div><h1>Bienvenue, {nom}</h1><p className="discret">Choisissez votre mot de passe pour entrer dans l'espace de rédaction.</p></div>
      {e?.erreur && <p className="note-rouge" role="alert">{e.erreur}</p>}
      <MotDePasse nom="mdp" libelle="Mot de passe" nouveau aide={`${LONGUEUR_MIN} caractères au moins. Une phrase est plus sûre et plus facile à retenir.`} />
      <MotDePasse nom="mdp2" libelle="Répétez le mot de passe" nouveau />
      <button className="btn" disabled={occupe}>{occupe ? "Un instant…" : "Enregistrer et entrer"}</button>
    </form>
  );
}

export function MonCompte({ nom: n, email }: { nom: string; email: string }) {
  const router = useRouter();
  const [nom, setNom] = useState(n), [actuel, setActuel] = useState(""), [nouveau, setNouveau] = useState(""), [avis, setAvis] = useState<Avis>(null);
  const fermer = useCallback(() => setAvis(null), []);
  return (
    <form className="carte contenu pile etroit" onSubmit={async (e) => {
      e.preventDefault();
      const r = await appeler(changerMonCompte({ nom, actuel, nouveau }));
      if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
      setActuel(""); setNouveau(""); setAvis({ ton: "ok", texte: "Compte mis à jour." }); router.refresh();
    }}>
      <BandeauAvis avis={avis} fermer={fermer} />
      <Saisie libelle="Nom affiché" valeur={nom} onChange={setNom} required autoComplete="name" />
      <Saisie libelle="Adresse e-mail" valeur={email} onChange={() => {}} disabled />
      <h2>Changer de mot de passe</h2>
      <Saisie libelle="Mot de passe actuel" type="password" autoComplete="current-password" valeur={actuel} onChange={setActuel} />
      <Saisie libelle="Nouveau mot de passe" type="password" autoComplete="new-password" valeur={nouveau} onChange={setNouveau} aide={`${LONGUEUR_MIN} caractères au moins. Laissez vide pour ne pas le changer.`} />
      <button className="btn">Enregistrer</button>
    </form>
  );
}

export type Compte = { id: string; nom: string; email: string; role: "super" | "editeur"; actif: boolean; enAttente: boolean; derniere: string; moi: boolean };
export function Utilisateurs({ comptes }: { comptes: Compte[] }) {
  const router = useRouter();
  const [avis, setAvis] = useState<Avis>(null), [lien, setLien] = useState<{ lien: string; nom: string; email: string } | null>(null), [copie, setCopie] = useState(false);
  const [f, setF] = useState<{ nom: string; email: string; role: "super" | "editeur" }>({ nom: "", email: "", role: "editeur" });
  const fermer = useCallback(() => setAvis(null), []);
  const faire = async <T extends object>(p: Promise<T | { erreur: string }>, suite?: (r: T) => void) => {
    const r = await appeler(p);
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    suite?.(r as T); router.refresh();
  };
  const montrer = (r: { lien: string; nom: string; email: string }) => { setLien(r); setCopie(false); };
  return (
    <div className="deux-colonnes sans-marge">
      <BandeauAvis avis={avis} fermer={fermer} />
      <div className="pile">
        {lien && (
          <section className="carte contenu pile lien-pret" role="status"><h2>Lien prêt pour {lien.nom}</h2>
            <p>Transmettez-lui ce lien : il sert une seule fois et reste valable 7 jours. Il ne sera plus affiché ensuite.</p>
            <input readOnly aria-label="Lien d'accès" value={lien.lien} onFocus={(e) => e.target.select()} />
            <span className="rang"><button type="button" className="btn petit" onClick={() => navigator.clipboard.writeText(lien.lien).then(() => setCopie(true), () => setAvis({ ton: "erreur", texte: "Copie impossible : sélectionnez le lien à la main." }))}>{copie ? "Copié" : "Copier le lien"}</button>
              <a className="btn contour petit" href={`mailto:${lien.email}?subject=${encodeURIComponent("Accès à l'espace de rédaction MAGANA")}&body=${encodeURIComponent(`Bonjour ${lien.nom},\n\nVoici votre lien pour choisir votre mot de passe (valable 7 jours) :\n${lien.lien}\n`)}`}>Préparer un e-mail</a></span></section>
        )}
        <section className="carte tableau"><table><thead><tr><th>Utilisateur</th><th>Rôle</th><th>Dernière connexion</th><th><span className="vh">Actions</span></th></tr></thead>
          <tbody>{comptes.map((c) => <tr key={c.id} className={c.actif ? "" : "inactif"}><td className="principal"><b>{c.nom}</b><small>{c.email}</small></td>
            <td>{c.moi ? "Super administrateur" : <select aria-label={`Rôle de ${c.nom}`} value={c.role} onChange={(e) => faire(modifierUtilisateur(c.id, { role: e.target.value as "super" | "editeur" }), () => setAvis({ ton: "ok", texte: "Rôle modifié." }))}><option value="editeur">Éditeur</option><option value="super">Super administrateur</option></select>}</td>
            <td className="serre">{!c.actif ? "Désactivé" : c.enAttente ? "Invitation en attente" : c.derniere}</td>
            <td className="serre actions-ligne">{c.moi ? <span className="discret">Vous</span> : <>
              {c.actif && <button type="button" className="texte-btn" onClick={() => faire(nouveauLien(c.id), montrer)}>{c.enAttente ? "Nouveau lien" : "Mot de passe oublié"}</button>}
              {c.enAttente ? <button type="button" className="texte-btn rouge" onClick={() => faire(annulerInvitation(c.id))}>Annuler</button>
                : <button type="button" className={`texte-btn${c.actif ? " rouge" : ""}`} onClick={() => { if (!c.actif || confirm(`Désactiver l'accès de ${c.nom} ?`)) faire(modifierUtilisateur(c.id, { actif: !c.actif })); }}>{c.actif ? "Désactiver" : "Réactiver"}</button>}</>}</td></tr>)}</tbody></table></section>
      </div>
      <aside><form className="carte contenu pile" onSubmit={(e) => { e.preventDefault(); faire(inviter(f), (r) => { montrer(r); setF({ nom: "", email: "", role: "editeur" }); }); }}>
        <div><h2>Inviter une personne de la rédaction</h2><p className="discret">Elle choisira son mot de passe grâce à un lien valable 7 jours.</p></div>
        <Saisie libelle="Nom" valeur={f.nom} onChange={(nom) => setF({ ...f, nom })} required /><Saisie libelle="Adresse e-mail" type="email" valeur={f.email} onChange={(email) => setF({ ...f, email })} required />
        <fieldset className="roles"><legend>Rôle</legend>{([["editeur", "Éditeur", "Crée et publie numéros, articles, auteurs et pages."], ["super", "Super administrateur", "Tout, plus les paramètres et la gestion des utilisateurs."]] as const).map(([k, t, d]) => <label key={k} className="case"><input type="radio" name="role" checked={f.role === k} onChange={() => setF({ ...f, role: k })} /><span>{t}<small>{d}</small></span></label>)}</fieldset>
        <button className="btn">Créer l'invitation</button></form></aside>
    </div>
  );
}
