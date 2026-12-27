"use client";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import { TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { NodeSelection } from "@tiptap/pm/state";
import { useRef, useState } from "react";
import type { DocRiche } from "@/lib/types";
import { preparerCollage } from "./collage";
import { envoyerImage, IMAGES, messageErreur } from "./envoi";
import { Figure, NoteDeBasDePage, Tableau } from "./noeuds";

/** article : tout ; texte : titres, listes, citations ; simple : gras, italique, lien. */
export type Outils = "article" | "texte" | "simple";

const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const I = {
  liste: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01", image: "M3 3h18v18H3zM21 15l-5-5L5 21M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  citation: "M3 21c3 0 7-1 7-8V5H3v7h4M14 21c3 0 7-1 7-8V5h-7v7h4",
  lien: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  tableau: "M3 3h18v18H3zM3 9h18M3 15h18M12 3v18", note: "M4 4h16v12H9l-5 4zM8 8h8M8 12h5", annuler: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", retablir: "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
};

export function Editeur({ valeur, onChange, outils = "article", libelle, invite, bas }: {
  valeur: DocRiche | null; onChange: (d: DocRiche) => void; outils?: Outils; libelle: string; invite?: string; bas?: boolean;
}) {
  const complet = outils === "article";
  const change = useRef(onChange);
  change.current = onChange;
  const editor = useEditor({
    immediatelyRender: false,
    content: valeur ?? undefined,
    extensions: [
      StarterKit.configure({
        code: false, codeBlock: false, horizontalRule: false,
        heading: outils === "simple" ? false : { levels: [2, 3] },
        ...(outils === "simple" ? { bulletList: false as const, orderedList: false as const, listItem: false as const, listKeymap: false as const, blockquote: false as const } : {}),
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: null, target: null } },
      }),
      Superscript, Subscript, Placeholder.configure({ placeholder: invite ?? "Saisissez ou collez le texte…" }),
      ...(complet ? [Tableau, TableRow, TableHeader, TableCell, Figure, NoteDeBasDePage] : []),
    ],
    editorProps: {
      attributes: { "aria-label": libelle, role: "textbox", "aria-multiline": "true", class: "zone" },
      transformPastedHTML: preparerCollage,
    },
    // ProseMirror crée des attributs sans prototype, que les actions serveur de React abandonnent en silence :
    // sans cette copie, notes, images et niveaux de titre seraient perdus à l'enregistrement.
    onUpdate: ({ editor: e }) => change.current(JSON.parse(JSON.stringify(e.getJSON())) as DocRiche),
  });
  if (!editor) return <div className={`editeur ${outils}${bas ? " bas" : ""}`}><div className="barre" /><div className="zone attente" /></div>;
  return (
    <div className={`editeur ${outils}${bas ? " bas" : ""}`}>
      <Barre editor={editor} outils={outils} />
      <EditorContent editor={editor} />
    </div>
  );
}

const B = ({ actif, nom, faire, children, off }: { actif?: boolean; nom: string; faire: () => void; children: React.ReactNode; off?: boolean }) => (
  <button type="button" title={nom} aria-label={nom} aria-pressed={actif} disabled={off} onMouseDown={(x) => x.preventDefault()} onClick={faire}>{children}</button>
);

function Barre({ editor, outils }: { editor: Editor; outils: Outils }) {
  const complet = outils === "article";
  const [panneau, setPanneau] = useState<"lien" | null>(null);
  const [envoi, setEnvoi] = useState<string | null>(null);
  const fichier = useRef<HTMLInputElement>(null);
  const e = useEditorState({
    editor,
    selector: ({ editor: x }) => ({
      gras: x.isActive("bold"), italique: x.isActive("italic"), exp: x.isActive("superscript"), ind: x.isActive("subscript"),
      h2: x.isActive("heading", { level: 2 }), h3: x.isActive("heading", { level: 3 }), puces: x.isActive("bulletList"), nums: x.isActive("orderedList"),
      citation: x.isActive("blockquote"), lien: x.isActive("link"), href: (x.getAttributes("link").href as string) ?? "",
      tableau: x.isActive("table"), legende: (x.getAttributes("table").legende as string) ?? "",
      note: x.isActive("note"), texteNote: (x.getAttributes("note").texte as string) ?? "", vide: x.state.selection.empty,
      annuler: x.can().undo(), retablir: x.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();
  const importer = async (f?: File) => {
    if (!f) return;
    setEnvoi("Envoi de l'image…");
    try { editor.chain().focus().insertContent({ type: "figure", attrs: await envoyerImage(f) }).run(); setEnvoi(null); }
    catch (x) { setEnvoi(messageErreur(x)); }
  };
  return (
    <div className="barre-fixe">
      <div className="barre" role="toolbar" aria-label="Mise en forme">
        <B nom="Gras" actif={e.gras} faire={() => c().toggleBold().run()}><b>B</b></B>
        <B nom="Italique" actif={e.italique} faire={() => c().toggleItalic().run()}><i>I</i></B>
        {outils !== "simple" && <>
          <B nom="Exposant" actif={e.exp} faire={() => c().toggleSuperscript().run()}>x²</B>
          <B nom="Indice" actif={e.ind} faire={() => c().toggleSubscript().run()}>x₂</B>
          <span className="trait" />
          <B nom="Titre de section" actif={e.h2} faire={() => c().toggleHeading({ level: 2 }).run()}>Titre</B>
          <B nom="Sous-titre de section" actif={e.h3} faire={() => c().toggleHeading({ level: 3 }).run()}>Sous-titre</B>
          <span className="trait" />
          <B nom="Liste à puces" actif={e.puces} faire={() => c().toggleBulletList().run()}><Icone d={I.liste} /></B>
          <B nom="Liste numérotée" actif={e.nums} faire={() => c().toggleOrderedList().run()}>1.</B>
          <B nom="Citation" actif={e.citation} faire={() => c().toggleBlockquote().run()}><Icone d={I.citation} /></B>
        </>}
        <B nom="Lien" actif={e.lien || panneau === "lien"} off={e.vide && !e.lien} faire={() => { c().extendMarkRange("link").run(); setPanneau(panneau ? null : "lien"); }}><Icone d={I.lien} /></B>
        {complet && <>
          <span className="trait" />
          <B nom="Note de bas de page" actif={e.note} faire={() => {
            const pos = editor.state.selection.to;
            // Sans .focus() : le curseur doit aller dans le champ de la note.
            editor.chain().setTextSelection(pos).insertContent({ type: "note", attrs: { texte: "" } }).setNodeSelection(pos).run();
          }}><Icone d={I.note} />Note</B>
          <B nom="Image" faire={() => fichier.current?.click()}><Icone d={I.image} />Image</B>
          <B nom="Tableau" off={e.tableau} faire={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Icone d={I.tableau} />Tableau</B>
          <input ref={fichier} type="file" accept={IMAGES} hidden aria-label="Choisir une image" onChange={(x) => { importer(x.target.files?.[0]); x.target.value = ""; }} />
        </>}
        <span className="pousse" />
        <B nom="Annuler" off={!e.annuler} faire={() => c().undo().run()}><Icone d={I.annuler} /></B>
        <B nom="Rétablir" off={!e.retablir} faire={() => c().redo().run()}><Icone d={I.retablir} /></B>
      </div>
      {envoi && <div className="panneau" role="status">{envoi}{!envoi.endsWith("…") && <button type="button" className="texte-btn" onClick={() => setEnvoi(null)}>Fermer</button>}</div>}
      {panneau === "lien" && <PanneauLien href={e.href} fermer={() => { setPanneau(null); editor.commands.focus(); }}
        poser={(h) => { if (h) c().extendMarkRange("link").setLink({ href: h }).run(); else c().extendMarkRange("link").unsetLink().run(); setPanneau(null); }} />}
      {e.note && (
        <div className="panneau">
          <label htmlFor="texte-note">Texte de la note</label>
          <textarea id="texte-note" rows={2} value={e.texteNote} autoFocus={!e.texteNote} placeholder="Entourez un mot d'astérisques pour l'italique : *titre d'ouvrage*"
            onChange={(x) => {
              const texte = x.target.value;
              // Modifier la note la désélectionne : on la reprend aussitôt, sinon ce champ se fermerait.
              editor.commands.command(({ tr, state }) => { const { from } = state.selection; tr.setNodeMarkup(from, undefined, { texte }).setSelection(NodeSelection.create(tr.doc, from)); return true; });
            }} />
          <button type="button" className="texte-btn rouge" onClick={() => c().deleteSelection().run()}>Supprimer la note</button>
        </div>
      )}
      {e.tableau && (
        <div className="panneau">
          <label htmlFor="legende-tableau">Légende du tableau</label>
          <input id="legende-tableau" value={e.legende} onChange={(x) => editor.commands.updateAttributes("table", { legende: x.target.value })} />
          <span className="rang">
            <button type="button" className="texte-btn" onClick={() => c().addRowAfter().run()}>+ Ligne</button>
            <button type="button" className="texte-btn" onClick={() => c().addColumnAfter().run()}>+ Colonne</button>
            <button type="button" className="texte-btn" onClick={() => c().deleteRow().run()}>− Ligne</button>
            <button type="button" className="texte-btn" onClick={() => c().deleteColumn().run()}>− Colonne</button>
            <button type="button" className="texte-btn" onClick={() => c().toggleHeaderRow().run()}>En-tête</button>
            <button type="button" className="texte-btn rouge" onClick={() => c().deleteTable().run()}>Supprimer</button>
          </span>
        </div>
      )}
    </div>
  );
}

function PanneauLien({ href, poser, fermer }: { href: string; poser: (h: string) => void; fermer: () => void }) {
  const [v, setV] = useState(href);
  const [erreur, setErreur] = useState(false);
  const valider = () => {
    const t = v.trim();
    if (!t) return poser("");
    const h = /^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(t) ? t : /^\S+@\S+\.\S+$/.test(t) ? `mailto:${t}` : /^[\w-]+(\.[\w-]+)+/.test(t) ? `https://${t}` : null;
    if (h) poser(h); else setErreur(true);
  };
  return (
    <div className="panneau">
      <label htmlFor="adresse-lien">Adresse du lien</label>
      <input id="adresse-lien" autoFocus value={v} placeholder="https://…" aria-invalid={erreur} onChange={(e) => { setV(e.target.value); setErreur(false); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); valider(); } if (e.key === "Escape") fermer(); }} />
      <span className="rang">
        <button type="button" className="texte-btn" onClick={valider}>Appliquer</button>
        {href && <button type="button" className="texte-btn rouge" onClick={() => poser("")}>Retirer le lien</button>}
        <button type="button" className="texte-btn" onClick={fermer}>Annuler</button>
      </span>
      {erreur && <span className="alerte-courte" role="alert">Adresse incorrecte.</span>}
    </div>
  );
}
