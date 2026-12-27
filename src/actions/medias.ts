"use server";
import { garde, Refus } from "@/lib/garde";
import { preparer } from "@/lib/medias";

export const demanderEnvoi = garde(async (_u, type: string, taille: number) => {
  const r = await preparer(String(type), Number(taille));
  if ("erreur" in r) throw new Refus(r.erreur);
  return r;
});
