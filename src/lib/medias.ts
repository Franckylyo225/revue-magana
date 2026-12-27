import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const FORMATS: Record<string, { ext: string; max: number; signature: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", max: 12, signature: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", max: 12, signature: (b) => b.subarray(1, 4).toString() === "PNG" },
  "image/webp": { ext: "webp", max: 12, signature: (b) => b.subarray(8, 12).toString() === "WEBP" },
  "application/pdf": { ext: "pdf", max: 50, signature: (b) => b.subarray(0, 1024).includes("%PDF-") },
};
export const DOSSIER = path.join(process.cwd(), ".data", "medias");
const BUCKET = "medias";
const distant = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, ""), cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && cle ? { url, cle } : null;
};

/** Renvoie où envoyer le fichier (directement depuis le navigateur) et son adresse finale. */
export async function preparer(type: string, taille: number): Promise<{ envoi: string; adresse: string } | { erreur: string }> {
  const f = FORMATS[type];
  if (!f) return { erreur: "Format non accepté : JPG, PNG, WebP ou PDF." };
  if (!(taille > 0) || taille > f.max * 1024 * 1024) return { erreur: `Fichier trop lourd : ${f.max} Mo au maximum.` };
  const nom = `${randomUUID()}.${f.ext}`;
  const s = distant();
  if (!s) return { envoi: `/admin/envoi/${nom}`, adresse: `/medias/${nom}` };
  const r = await fetch(`${s.url}/storage/v1/object/upload/sign/${BUCKET}/${nom}`, {
    method: "POST", headers: { Authorization: `Bearer ${s.cle}`, apikey: s.cle },
  });
  if (!r.ok) { console.error("Supabase Storage", r.status, await r.text()); return { erreur: "Le stockage des fichiers ne répond pas." }; }
  const { url } = (await r.json()) as { url: string };
  return { envoi: `${s.url}/storage/v1${url}`, adresse: `${s.url}/storage/v1/object/public/${BUCKET}/${nom}` };
}

export const NOM_VALIDE = /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/;
export const typeDuNom = (nom: string) => Object.keys(FORMATS).find((t) => nom.endsWith("." + FORMATS[t].ext))!;

export async function ecrireLocal(nom: string, contenu: Buffer) {
  await mkdir(DOSSIER, { recursive: true });
  await writeFile(path.join(DOSSIER, nom), contenu, { flag: "wx" });
}
/** Adresse publique dans Supabase, ou null si le stockage est local. */
export const adressePublique = (nom: string) => { const s = distant(); return s && `${s.url}/storage/v1/object/public/${BUCKET}/${nom}`; };
export const stockageLocal = () => !distant();
