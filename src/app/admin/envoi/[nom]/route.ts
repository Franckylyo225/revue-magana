import { utilisateurCourant } from "@/lib/auth";
import { ecrireLocal, FORMATS, NOM_VALIDE, stockageLocal, typeDuNom } from "@/lib/medias";

const non = (status: number, erreur: string) => Response.json({ erreur }, { status });

/** Réception d'un fichier quand le stockage est local. Avec Supabase, le navigateur l'envoie directement. */
export async function PUT(req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const { nom } = await params;
  if (!stockageLocal() || !NOM_VALIDE.test(nom)) return non(404, "Adresse inconnue.");
  // Refuse les envois déclenchés depuis un autre site.
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return non(403, "Envoi refusé.");
  if (!(await utilisateurCourant())) return non(401, "Votre session a expiré.");
  const f = FORMATS[typeDuNom(nom)], max = f.max * 1024 * 1024;
  if (Number(req.headers.get("content-length") ?? Infinity) > max) return non(413, `Fichier trop lourd : ${f.max} Mo au maximum.`);
  const contenu = Buffer.from(await req.arrayBuffer());
  if (contenu.length > max) return non(413, `Fichier trop lourd : ${f.max} Mo au maximum.`);
  if (!f.signature(contenu)) return non(415, "Le contenu du fichier ne correspond pas à son format.");
  try { await ecrireLocal(nom, contenu); } catch { return non(409, "Ce fichier existe déjà."); }
  return new Response(null, { status: 204 });
}
