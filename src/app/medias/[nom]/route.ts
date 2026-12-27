import { readFile } from "node:fs/promises";
import path from "node:path";
import { adressePublique, DOSSIER, NOM_VALIDE, typeDuNom } from "@/lib/medias";

/** Fichiers rangés en local, ou relus dans Supabase pour ceux ajoutés avant la mise en ligne. */
export async function GET(_: Request, { params }: { params: Promise<{ nom: string }> }) {
  const { nom } = await params;
  if (!NOM_VALIDE.test(nom)) return new Response(null, { status: 404 });
  const entetes = { "Content-Type": typeDuNom(nom), "Cache-Control": "public, max-age=31536000, immutable" };
  const distante = adressePublique(nom);
  if (distante) {
    const r = await fetch(distante);
    return r.ok ? new Response(r.body, { headers: entetes }) : new Response(null, { status: r.status === 400 || r.status === 404 ? 404 : 502 });
  }
  try {
    const contenu = await readFile(path.join(DOSSIER, nom));
    return new Response(new Uint8Array(contenu), { headers: entetes });
  } catch { return new Response(null, { status: 404 }); }
}
