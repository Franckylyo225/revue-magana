import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { Utilisateurs } from "@/composants/admin/acces";
import { db, schema } from "@/db";
import { exigerSuper } from "@/lib/auth";
import { dateHeure } from "@/lib/texte";
export const metadata: Metadata = { title: "Utilisateurs" };
export default async function Page() {
  const u = await exigerSuper();
  const l = await db.select().from(schema.utilisateurs).orderBy(asc(schema.utilisateurs.nom));
  return <Utilisateurs comptes={l.map((c) => ({ id: c.id, nom: c.nom, email: c.email, role: c.role, actif: c.actif, enAttente: !c.motDePasse, derniere: dateHeure(c.derniereConnexion), moi: c.id === u.id }))} />;
}
