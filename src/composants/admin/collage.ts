/**
 * Prépare un texte collé depuis Word, LibreOffice ou Google Docs :
 * les titres sont ramenés à deux niveaux et les notes de bas de page deviennent de vraies notes.
 */
export function preparerCollage(html: string): string {
  const d = new DOMParser().parseFromString(html, "text/html");
  const appel = /#_?(ftn|ftnt|edn|sdfootnote|sdendnote)(\d+)(sym)?$/i, retour = /#_?(ftn|ftnt|edn|sdfootnote|sdendnote)_?(ref)?(\d+)(anc)?$/i;
  const liens = [...d.querySelectorAll<HTMLAnchorElement>("a[href]")];
  const h = (a: Element) => a.getAttribute("href") ?? "";
  const estRetour = (a: Element) => /_?ref\d+$|\d+anc$/i.test(h(a));
  const corps = new Map<string, Element>();
  for (const a of liens) {
    const m = estRetour(a) && h(a).match(retour);
    if (m) { const bloc = a.closest("div[id]") ?? a.closest("p, li, div"); if (bloc) corps.set(m[1].toLowerCase() + m[3], bloc); }
  }
  const aRetirer = new Set<Element>();
  for (const a of liens) {
    const m = !estRetour(a) && h(a).match(appel);
    const bloc = m && corps.get(m[1].toLowerCase() + m[2]);
    if (!m || !bloc) continue;
    const copie = bloc.cloneNode(true) as Element;
    copie.querySelectorAll("a[href]").forEach((x) => estRetour(x) && x.remove());
    copie.querySelectorAll("i, em").forEach((x) => { const t = x.textContent?.trim(); if (t) x.textContent = x.textContent!.replace(t, `*${t}*`); });
    const note = d.createElement("sup");
    note.setAttribute("data-note", "");
    note.setAttribute("data-texte", (copie.textContent ?? "").replace(/\s+/g, " ").replace(/^\s*\[?\d+\]?\.?\s+/, "").trim());
    const cible = a.closest("sup") ?? a;
    cible.replaceWith(note);
    aRetirer.add(bloc);
  }
  aRetirer.forEach((b) => b.remove());
  const renommer = (sel: string, tag: string) => d.querySelectorAll(sel).forEach((x) => {
    const n = d.createElement(tag); n.append(...x.childNodes); x.replaceWith(n);
  });
  renommer("h4, h5, h6", "h3");
  // Le titre de niveau 1 est celui de l'article : dans le texte, tout descend d'un cran.
  if (d.querySelector("h1")) { renommer("h2", "h3"); renommer("h1", "h2"); }
  d.querySelectorAll("img, script, style, meta, link").forEach((x) => x.remove());
  return d.body.innerHTML;
}
