"use client";
import { mergeAttributes, Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { Table } from "@tiptap/extension-table";

const attribut = (nom: string, defaut: unknown = "") => ({
  default: defaut,
  parseHTML: (e: HTMLElement) => e.getAttribute(`data-${nom}`) ?? defaut,
  renderHTML: (a: Record<string, unknown>) => (a[nom] ? { [`data-${nom}`]: a[nom] } : {}),
});

/** Appel de note. Le numéro est calculé par la feuille de style : il suit l'ordre du texte. */
export const NoteDeBasDePage = Node.create({
  name: "note", group: "inline", inline: true, atom: true, selectable: true,
  addAttributes: () => ({ texte: attribut("texte") }),
  parseHTML: () => [{ tag: "sup[data-note]", priority: 100 }],
  renderHTML: ({ HTMLAttributes: h }) => ["sup", mergeAttributes(h, { "data-note": "", title: h["data-texte"] || "Note vide" })],
});

function VueFigure({ node, updateAttributes, deleteNode, editor, getPos, selected }: NodeViewProps) {
  const a = node.attrs as { src: string; alt: string; legende: string; credit: string };
  const deplacer = (sens: -1 | 1) => {
    const pos = getPos();
    if (pos === undefined) return;
    editor.commands.command(({ tr, dispatch }) => {
      const $p = tr.doc.resolve(pos), voisin = sens < 0 ? $p.nodeBefore : tr.doc.resolve(pos + node.nodeSize).nodeAfter;
      if (!voisin) return false;
      if (dispatch) tr.delete(pos, pos + node.nodeSize).insert(sens < 0 ? pos - voisin.nodeSize : pos + voisin.nodeSize, node);
      return true;
    });
  };
  const champ = (cle: "legende" | "credit" | "alt", libelle: string, aide?: string) => (
    <label className="champ"><span>{libelle}{aide && <small> {aide}</small>}</span>
      <input value={a[cle]} onChange={(e) => updateAttributes({ [cle]: e.target.value })} /></label>
  );
  return (
    <NodeViewWrapper className={`bloc-image${selected ? " choisi" : ""}`} contentEditable={false}>
      <div className="entre"><b>Bloc image</b><span className="rang">
        <button type="button" className="petit-carre" aria-label="Monter le bloc" onClick={() => deplacer(-1)}>↑</button>
        <button type="button" className="petit-carre" aria-label="Descendre le bloc" onClick={() => deplacer(1)}>↓</button>
        <button type="button" className="petit-carre danger" aria-label="Supprimer le bloc" onClick={() => deleteNode()}>×</button>
      </span></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.src} alt={a.alt} />
      <div className="deux">{champ("legende", "Légende")}{champ("credit", "Crédit")}</div>
      {champ("alt", "Texte alternatif", "(lu par les lecteurs d'écran)")}
    </NodeViewWrapper>
  );
}

export const Figure = Node.create({
  name: "figure", group: "block", atom: true, draggable: true, selectable: true,
  addAttributes: () => ({
    src: attribut("src"), alt: attribut("alt"), legende: attribut("legende"), credit: attribut("credit"),
    largeur: attribut("largeur", null), hauteur: attribut("hauteur", null),
  }),
  parseHTML: () => [{ tag: "figure[data-src]" }],
  renderHTML: ({ HTMLAttributes: h }) => ["figure", h, ["img", { src: h["data-src"] }]],
  addNodeView: () => ReactNodeViewRenderer(VueFigure, {
    // Sans cela, l'éditeur intercepte la frappe dans les champs de légende.
    stopEvent: ({ event }) => event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement,
  }),
});

export const Tableau = Table.extend({
  addAttributes() { return { ...this.parent?.(), legende: attribut("legende") }; },
});
