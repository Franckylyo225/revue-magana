"use client";
import { demanderEnvoi } from "@/actions/medias";

export const IMAGES = "image/jpeg,image/png,image/webp";

/** Envoie un fichier et renvoie son adresse définitive. Lève une erreur au message lisible. */
export async function envoyer(f: File): Promise<string> {
  const r = await demanderEnvoi(f.type, f.size);
  if ("erreur" in r) throw new Error(r.erreur);
  const p = await fetch(r.envoi, { method: "PUT", body: f, headers: { "Content-Type": f.type } });
  if (!p.ok) throw new Error((await p.json().catch(() => null))?.erreur ?? "L'envoi du fichier a échoué.");
  return r.adresse;
}
export async function envoyerImage(f: File) {
  const src = await envoyer(f);
  const b = await createImageBitmap(f).catch(() => null);
  return { src, largeur: b?.width ?? null, hauteur: b?.height ?? null };
}
export const messageErreur = (e: unknown) =>
  e instanceof Error && !/fetch|network|unexpected response/i.test(e.message) ? e.message : "Connexion impossible. Vérifiez votre réseau, puis réessayez.";
