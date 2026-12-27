"use server";
import { and, eq, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { empreinte, essaiPermis, fermerSession, hacher, oublierEssais, ouvrirSession, verifier } from "@/lib/auth";
import { motDePasse } from "@/lib/mot-de-passe";

const { utilisateurs, invitations, sessions } = schema;
type Etat = { erreur?: string; email?: string } | null;
const champ = (f: FormData, n: string) => String(f.get(n) ?? "").slice(0, 300);

export async function connexion(_: Etat, f: FormData): Promise<Etat> {
  const email = champ(f, "email").trim().toLowerCase(), mdp = champ(f, "mdp");
  if (!(await essaiPermis(email))) return { erreur: "Trop d'essais. Patientez un quart d'heure avant de recommencer.", email };
  const [u] = await db.select().from(utilisateurs).where(eq(utilisateurs.email, email));
  const bon = await verifier(mdp, u?.motDePasse);
  if (!bon || !u?.actif) return { erreur: "Adresse ou mot de passe incorrect.", email };
  await oublierEssais(email);
  await ouvrirSession(u.id, f.get("rester") === "on");
  redirect("/admin");
}

export async function deconnexion() {
  await fermerSession();
  redirect("/admin/connexion");
}

export async function choisirMotDePasse(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const mdp = champ(f, "mdp"), v = motDePasse.safeParse(mdp);
  if (!v.success) return { erreur: v.error.issues[0].message };
  if (mdp !== champ(f, "mdp2")) return { erreur: "Les deux mots de passe sont différents." };
  const hache = await hacher(mdp);
  // Le lien est consommé en une seule requête : il ne sert qu'une fois.
  const [i] = await db.delete(invitations).where(and(eq(invitations.jeton, empreinte(String(jeton))), gt(invitations.expireLe, new Date()))).returning();
  if (!i) return { erreur: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau au super administrateur." };
  const [u] = await db.update(utilisateurs).set({ motDePasse: hache }).where(and(eq(utilisateurs.id, i.utilisateurId), eq(utilisateurs.actif, true))).returning();
  if (!u) return { erreur: "Ce compte est désactivé." };
  await db.delete(sessions).where(eq(sessions.utilisateurId, u.id));
  await ouvrirSession(u.id, false);
  redirect("/admin");
}
