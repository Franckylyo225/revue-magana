"use server";
import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { creerLien, hacher, sessionCourante, verifier } from "@/lib/auth";
import { garde, id as uuid, Refus, texte } from "@/lib/garde";
import { urlSite } from "@/lib/texte";
import { motDePasse } from "@/lib/mot-de-passe";

const { utilisateurs, sessions } = schema;
const role = z.enum(["super", "editeur"]);
const lien = async (id: string) => urlSite() + (await creerLien(id));

export const inviter = garde(async (_u, brut: { nom: string; email: string; role: "super" | "editeur" }) => {
  const d = z.object({ nom: texte(120).min(2, "Indiquez le nom."), email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail incorrecte.")), role }).parse(brut);
  const [deja] = await db.select({ id: utilisateurs.id }).from(utilisateurs).where(eq(utilisateurs.email, d.email));
  if (deja) throw new Refus("Cette adresse a déjà un compte ou une invitation.");
  const [n] = await db.insert(utilisateurs).values(d).returning();
  return { lien: await lien(n.id), nom: n.nom, email: n.email };
}, "super");

/** Invitation à renouveler ou mot de passe oublié. */
export const nouveauLien = garde(async (_u, idBrut: string) => {
  const [c] = await db.select().from(utilisateurs).where(eq(utilisateurs.id, uuid.parse(idBrut)));
  if (!c) throw new Refus("Ce compte n'existe plus.");
  if (!c.actif) throw new Refus("Ce compte est désactivé.");
  return { lien: await lien(c.id), nom: c.nom, email: c.email };
}, "super");

export const modifierUtilisateur = garde(async (u, idBrut: string, brut: { role?: "super" | "editeur"; actif?: boolean }) => {
  const id = uuid.parse(idBrut), d = z.object({ role: role.optional(), actif: z.boolean().optional() }).parse(brut);
  // Interdit sur soi-même : il reste ainsi toujours au moins un super administrateur.
  if (id === u.id) throw new Refus("Vous ne pouvez pas modifier vos propres droits.");
  if (!Object.keys(d).length) return { ok: true };
  await db.update(utilisateurs).set(d).where(eq(utilisateurs.id, id));
  if (d.actif === false) {
    await db.delete(sessions).where(eq(sessions.utilisateurId, id));
    await db.delete(schema.invitations).where(eq(schema.invitations.utilisateurId, id));
  }
  return { ok: true };
}, "super");

export const annulerInvitation = garde(async (_u, idBrut: string) => {
  await db.delete(utilisateurs).where(and(eq(utilisateurs.id, uuid.parse(idBrut)), isNull(utilisateurs.motDePasse)));
  return { ok: true };
}, "super");

export const changerMonCompte = garde(async (u, brut: { nom: string; actuel: string; nouveau: string }) => {
  const d = z.object({ nom: texte(120).min(2, "Indiquez votre nom."), actuel: z.string().max(200), nouveau: z.string().max(200) }).parse(brut);
  let motDePasseHache: string | undefined;
  if (d.nouveau) {
    motDePasse.parse(d.nouveau);
    const [c] = await db.select({ m: utilisateurs.motDePasse }).from(utilisateurs).where(eq(utilisateurs.id, u.id));
    if (!(await verifier(d.actuel, c?.m))) throw new Refus("Le mot de passe actuel est incorrect.");
    motDePasseHache = await hacher(d.nouveau);
  }
  await db.update(utilisateurs).set({ nom: d.nom, ...(motDePasseHache ? { motDePasse: motDePasseHache } : {}) }).where(eq(utilisateurs.id, u.id));
  // Un nouveau mot de passe déconnecte les autres appareils.
  if (motDePasseHache) await db.delete(sessions).where(and(eq(sessions.utilisateurId, u.id), ne(sessions.jeton, await sessionCourante())));
  return { ok: true };
});
