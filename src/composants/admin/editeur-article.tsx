"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { enregistrerArticle, supprimerArticle, type Intention, type SaisieArticle } from "@/actions/articles";
import { enumerer, etatArticle, manquesArticle } from "@/lib/controle";
import { compterMots, minutesDeLecture, notesDe, texteDe } from "@/lib/document";
import { couper, numeroCourt, pluriel, slugifier } from "@/lib/texte";
import { ROLES, TYPES, type DocRiche, type Resume, type RoleAuteur, type StatutArticle, type TypeArticle } from "@/lib/types";
import { ChoixAuteurs, type Fiche } from "./choix-auteurs";
import { Editeur } from "./editeur";
import { appeler, BandeauAvis, Champ, ChampFichier, Pastille, Saisie, useSortieProtegee, type Avis } from "./outils";

type Auteur = { fiche: Fiche; role: RoleAuteur };
type Champs = Omit<SaisieArticle, "corps" | "references" | "resumes" | "auteurs"> & { corps: DocRiche | null; references: DocRiche | null; resumes: Resume[]; auteurs: Auteur[] };
export type DepartArticle = { id: string | null; version: number; statut: StatutArticle; champs: Champs };
type NumeroOption = { id: string; volume: number; numero: number; annee: number; titre: string; statut: "brouillon" | "publie"; slug: string };

const REPOS = 3000;

export function EditeurArticle({ depart, numeros, fiches: fichesDepart, site }: { depart: DepartArticle; numeros: NumeroOption[]; fiches: Fiche[]; site: string }) {
  const router = useRouter();
  const [c, setC] = useState(depart.champs);
  const [meta, setMeta] = useState({ id: depart.id, version: depart.version, statut: depart.statut });
  const [fiches, setFiches] = useState(fichesDepart);
  const [etat, setEtat] = useState<"net" | "modifie" | "envoi">("net");
  const [heure, setHeure] = useState(""), [avis, setAvis] = useState<Avis>(null), [bloque, setBloque] = useState(false);
  const [langue, setLangue] = useState(depart.champs.resumes[0]?.code ?? "fr"), [autreLangue, setAutreLangue] = useState<string | null>(null);

  // Toujours la dernière saisie, même si elle change pendant un enregistrement.
  const courant = useRef(c), revision = useRef(0), enCours = useRef<Promise<unknown> | null>(null), refMeta = useRef(meta);
  refMeta.current = meta;
  const maj = useCallback((p: Partial<Champs>) => {
    courant.current = { ...courant.current, ...p };
    revision.current++;
    setC(courant.current); setEtat((e) => (e === "envoi" ? e : "modifie")); setBloque(false);
  }, []);

  const enregistrer = useCallback(async (intention: Intention, auto = false): Promise<boolean> => {
    while (enCours.current) await enCours.current;
    const rev = revision.current, x = courant.current, m = refMeta.current;
    setEtat("envoi");
    const p = appeler(enregistrerArticle(m.id, m.version, { ...x, auteurs: x.auteurs.map((a) => ({ auteurId: a.fiche.id, role: a.role })) }, intention));
    enCours.current = p;
    const r = await p;
    enCours.current = null;
    if ("erreur" in r) { setEtat("modifie"); setBloque(true); setAvis({ ton: "erreur", texte: r.erreur }); return false; }
    refMeta.current = { id: r.id, version: r.version, statut: r.statut };
    setMeta(refMeta.current);
    if (!m.id) window.history.replaceState(null, "", `/admin/articles/${r.id}`);
    // Le serveur a pu compléter l'adresse et la date.
    if (rev === revision.current) { courant.current = { ...courant.current, slug: r.slug, datePublication: r.datePublication ?? "" }; setC(courant.current); setEtat("net"); }
    else setEtat("modifie");
    setHeure(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    if (r.message || !auto) setAvis({ ton: "ok", texte: r.message || "Enregistré." });
    return true;
  }, []);

  const fermerAvis = useCallback(() => setAvis(null), []);
  const enLigne = meta.statut === "publie";
  // Enregistrement automatique des seuls textes hors ligne : en ligne, rien ne change sans un clic.
  useEffect(() => {
    if (etat !== "modifie" || !meta.id || enLigne || bloque) return;
    const t = setTimeout(() => enregistrer("enregistrer", true), REPOS);
    return () => clearTimeout(t);
  }, [c, etat, meta.id, enLigne, bloque, enregistrer]);
  useSortieProtegee(etat !== "net");

  const numero = numeros.find((n) => n.id === c.numeroId);
  const s = etatArticle(meta.statut, numero?.statut === "publie");
  const manques = manquesArticle({ ...c, corps: c.corps });
  const mots = useMemo(() => compterMots(c.corps), [c.corps]);
  const notes = useMemo(() => notesDe(c.corps).length, [c.corps]);
  const resume = c.resumes.find((r) => r.code === langue) ?? c.resumes[0];
  const fr = c.resumes.find((r) => r.code === "fr");
  const metaVue = c.metaDescription || couper(texteDe(fr?.texte), 160);
  const slugVu = slugifier(c.slug) || slugifier(c.titre) || "adresse-de-l-article";
  const majResume = (p: Partial<Resume>) => maj({ resumes: courant.current.resumes.map((r) => (r.code === resume.code ? { ...r, ...p } : r)) });

  const ajouterLangue = () => {
    const nom = (autreLangue ?? "").trim(), code = nom.toLowerCase() === "anglais" ? "en" : slugifier(nom).slice(0, 30);
    if (!code) return;
    if (!c.resumes.some((r) => r.code === code)) maj({ resumes: [...c.resumes, { code, langue: nom[0].toUpperCase() + nom.slice(1), titre: "", texte: null, motsCles: [] }] });
    setLangue(code); setAutreLangue(null);
  };
  const apercu = async () => {
    const w = window.open("", "_blank");
    if (etat === "net" || (await enregistrer("enregistrer", true))) { if (w) w.location.href = `/admin/apercu/articles/${refMeta.current.id}`; } else w?.close();
  };
  const retirer = async () => { if (confirm("Retirer cet article du site ? Il repassera en brouillon, et les liens vers sa page ne fonctionneront plus.")) await enregistrer("brouillon"); };
  const supprimer = async () => {
    if (!meta.id || !confirm("Supprimer définitivement cet article ? Cette action est irréversible.")) return;
    const r = await appeler(supprimerArticle(meta.id));
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    setEtat("net"); router.push("/admin/articles");
  };

  return (
    <>
      <div className="barre-actions">
        <div className="rang">
          <a href="/admin/articles" className="retour" onClick={(e) => { if (etat === "net") { e.preventDefault(); router.push("/admin/articles"); } }}>← Articles</a>
          <Pastille ton={s.ton}>{s.texte}</Pastille>
          <span className="discret" role="status">{etat === "envoi" ? "Enregistrement…" : etat === "modifie" ? (enLigne ? "Modifications non publiées" : "Modifications non enregistrées") : heure ? `Enregistré à ${heure}` : ""}</span>
        </div>
        <div className="rang">
          {enLigne ? <>
            <a className="btn contour" href={`/articles/${c.slug}`} target="_blank">Voir sur le site ↗</a>
            <button type="button" className="btn contour" onClick={retirer} disabled={etat === "envoi"}>Retirer du site</button>
            <button type="button" className="btn" onClick={() => enregistrer("enregistrer")} disabled={etat !== "modifie"}>Mettre à jour</button>
          </> : <>
            <button type="button" className="btn contour" onClick={() => enregistrer("enregistrer")} disabled={etat === "envoi" || (etat === "net" && !!meta.id)}>Enregistrer</button>
            <button type="button" className="btn contour" onClick={apercu} disabled={etat === "envoi" || !c.titre.trim()}>Prévisualiser</button>
            {meta.statut === "pret" && numero?.statut !== "publie"
              ? <button type="button" className="btn contour" onClick={() => enregistrer("brouillon")} disabled={etat === "envoi"}>Repasser en brouillon</button>
              : <button type="button" className="btn" onClick={() => enregistrer("publier")} disabled={etat === "envoi"}>Publier</button>}
          </>}
        </div>
      </div>
      <BandeauAvis avis={avis} fermer={fermerAvis} />

      <div className="deux-colonnes">
        <div className="pile">
          <section className="carte feuille">
            <div className="titres">
              <label htmlFor="titre">Titre</label>
              <textarea id="titre" className="grand-titre" rows={1} value={c.titre} placeholder="Titre de l'article" onChange={(e) => maj({ titre: e.target.value.replace(/\n/g, " ") })} />
              <label htmlFor="sous-titre">Sous-titre</label>
              <input id="sous-titre" className="grand-sous-titre" value={c.sousTitre} placeholder="Facultatif" onChange={(e) => maj({ sousTitre: e.target.value })} />
            </div>
            <Editeur libelle="Texte de l'article" valeur={c.corps} onChange={(corps) => maj({ corps })} invite="Collez le texte depuis Word, ou commencez à écrire…" />
            <p className="pied-editeur">{mots.toLocaleString("fr-FR")} mots · {pluriel(notes, "note")} de bas de page. La numérotation est automatique.</p>
          </section>

          <section className="carte">
            <header><h2>Références bibliographiques</h2><span className="discret">Une référence par paragraphe</span></header>
            <Editeur libelle="Références bibliographiques" outils="simple" valeur={c.references} onChange={(references) => maj({ references })} invite="Collez la bibliographie : chaque ligne devient une référence." />
          </section>

          <section className="carte">
            <header><h2>Résumés et mots-clés</h2></header>
            <div className="onglets" role="tablist" aria-label="Langue du résumé">
              {c.resumes.map((r) => <button key={r.code} type="button" role="tab" aria-selected={r.code === resume.code} onClick={() => setLangue(r.code)}>{r.langue}</button>)}
              {autreLangue === null
                ? <button type="button" className="ajout" onClick={() => setAutreLangue("")}>+ Autre langue</button>
                : <span className="rang"><input autoFocus aria-label="Nom de la langue" placeholder="Baoulé, wolof, anglais…" value={autreLangue} onChange={(e) => setAutreLangue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ajouterLangue(); } if (e.key === "Escape") setAutreLangue(null); }} /><button type="button" className="texte-btn" onClick={ajouterLangue}>Ajouter</button></span>}
            </div>
            <div className="contenu pile" key={resume.code}>
              {resume.code !== "fr" && <Saisie libelle={`Titre en ${resume.langue.toLowerCase()}`} valeur={resume.titre} onChange={(titre) => majResume({ titre })} />}
              <div className="champ"><span className="faux-label">Résumé</span>
                <Editeur libelle={`Résumé (${resume.langue})`} outils="simple" bas valeur={resume.texte} onChange={(texte) => majResume({ texte })} />
                <small>{texteDe(resume.texte).length.toLocaleString("fr-FR")} / 1 000 signes conseillés</small></div>
              <MotsCles valeur={resume.motsCles} onChange={(motsCles) => majResume({ motsCles })} />
              {resume.code !== "fr" && <button type="button" className="texte-btn rouge" onClick={() => { if (confirm(`Supprimer le résumé en ${resume.langue.toLowerCase()} ?`)) { maj({ resumes: c.resumes.filter((r) => r !== resume) }); setLangue("fr"); } }}>Supprimer cette langue</button>}
            </div>
          </section>

          <details className="carte" open>
            <summary><h2>Référencement</h2></summary>
            <div className="contenu deux">
              <div className="pile">
                <Champ libelle="Adresse de la page" aide={enLigne ? "L'adresse d'un article en ligne ne change plus : d'autres textes peuvent la citer." : "Laissez vide pour la créer à partir du titre."}>{(p) => <span className="avec-prefixe"><span>/articles/</span><input {...p} value={c.slug} disabled={enLigne} placeholder={slugVu} onChange={(e) => maj({ slug: e.target.value })} /></span>}</Champ>
                <Champ libelle="Description pour Google" aide={`${c.metaDescription.length} / 160 caractères. Vide : le début du résumé est utilisé.`}>{(p) => <textarea {...p} rows={4} value={c.metaDescription} onChange={(e) => maj({ metaDescription: e.target.value })} />}</Champ>
              </div>
              <div className="champ"><span className="faux-label">Aperçu dans Google</span>
                <div className="google"><span>{site.replace(/^https?:\/\//, "")} › articles › {slugVu}</span><b>{couper(c.titre || "Titre de l'article", 60)} | MAGANA</b><p>{metaVue || "La description apparaîtra ici."}</p></div></div>
            </div>
          </details>
        </div>

        <aside className="pile">
          <section className="carte contenu pile">
            <h2>Publication</h2>
            <Champ libelle="Numéro de rattachement" aide={!numero ? "Un article paraît toujours dans un numéro." : enLigne ? undefined : numero.statut === "publie" ? "Numéro en ligne : l'article paraîtra dès que vous cliquerez sur Publier." : "Numéro non publié : l'article sera visible à sa publication."}>
              {(p) => <select {...p} value={c.numeroId ?? ""} onChange={(e) => maj({ numeroId: e.target.value || null })}><option value="">Aucun</option>{numeros.map((n) => <option key={n.id} value={n.id}>{numeroCourt(n)} ({n.annee}) — {couper(n.titre, 50)}{n.statut === "brouillon" ? " · non publié" : ""}</option>)}</select>}
            </Champ>
            <Champ libelle="Type">{(p) => <select {...p} value={c.type} onChange={(e) => maj({ type: e.target.value as TypeArticle })}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.un}</option>)}</select>}</Champ>
            <div className="deux"><Saisie libelle="Reçu le" type="date" valeur={c.recuLe ?? ""} onChange={(recuLe) => maj({ recuLe })} /><Saisie libelle="Accepté le" type="date" valeur={c.accepteLe ?? ""} onChange={(accepteLe) => maj({ accepteLe })} /></div>
            <Saisie libelle="Publié le" type="date" valeur={c.datePublication ?? ""} onChange={(datePublication) => maj({ datePublication })} aide={enLigne ? undefined : "Vide : date du jour de la publication."} />
            <p className="discret">Temps de lecture : {mots ? `${minutesDeLecture(mots)} min` : "—"}</p>
            {!enLigne && manques.length > 0 && <p className="note-jaune">Pour publier, il manque {enumerer(manques)}.</p>}
          </section>

          <section className="carte contenu pile">
            <h2>Auteurs et contributeurs</h2>
            <ChoixAuteurs choisis={c.auteurs} onChange={(auteurs) => maj({ auteurs })} fiches={fiches} onNouvelle={(f) => setFiches((l) => [...l, f])} invite="Ajouter une personne…"
              creer={(fiche) => ({ fiche, role: (courant.current.auteurs.length ? "coauteur" : "auteur") as RoleAuteur })}
              reglage={(x, m) => <select aria-label={`Rôle de ${x.fiche.nom}`} value={x.role} onChange={(e) => m({ ...x, role: e.target.value as RoleAuteur })}>{Object.entries(ROLES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>} />
          </section>

          <section className="carte contenu pile">
            <h2>Fichiers et identifiants</h2>
            <ChampFichier libelle="Article en PDF" genre="pdf" valeur={c.pdf ?? ""} onChange={(pdf) => maj({ pdf })} aide="50 Mo au maximum" />
            <ChampFichier libelle="Illustration (accueil et sommaires)" genre="image" valeur={c.image ?? ""} onChange={(image) => maj({ image })} aide="Facultative : sans image, une illustration de la charte est utilisée." />
            <Saisie libelle="DOI" valeur={c.doi} onChange={(v) => maj({ doi: v })} placeholder="10.46711/magana…" />
            <Saisie libelle="Publication originale" valeur={c.urlOriginale} onChange={(urlOriginale) => maj({ urlOriginale })} placeholder="https://…" />
          </section>
          {meta.id && !enLigne && <button type="button" className="btn danger" onClick={supprimer}>Supprimer l'article</button>}
        </aside>
      </div>
    </>
  );
}

function MotsCles({ valeur, onChange }: { valeur: string[]; onChange: (l: string[]) => void }) {
  const [v, setV] = useState("");
  const ajouter = (t: string) => {
    const l = t.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    if (l.length) onChange([...new Set([...valeur, ...l])]);
    setV("");
  };
  return (
    <Champ libelle="Mots-clés" aide={`${valeur.length} / 6 conseillés. Séparez-les par une virgule ou la touche Entrée.`}>
      {(p) => <span className="mots-cles">
        {valeur.map((m) => <span key={m}>{m}<button type="button" aria-label={`Retirer « ${m} »`} onClick={() => onChange(valeur.filter((x) => x !== m))}>×</button></span>)}
        <input {...p} value={v} placeholder="Ajouter…" onChange={(e) => (/[,;]/.test(e.target.value) ? ajouter(e.target.value) : setV(e.target.value))} onBlur={() => ajouter(v)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ajouter(v); } if (e.key === "Backspace" && !v && valeur.length) onChange(valeur.slice(0, -1)); }} />
      </span>}
    </Champ>
  );
}
