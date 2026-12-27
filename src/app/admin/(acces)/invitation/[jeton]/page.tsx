import { and, eq, gt } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { FormMotDePasse } from "@/composants/admin/acces";
import { db, schema } from "@/db";
import { empreinte } from "@/lib/auth";
export const metadata: Metadata = { title: "Choisir mon mot de passe", referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const [i] = await db.select({ nom: schema.utilisateurs.nom }).from(schema.invitations).innerJoin(schema.utilisateurs, eq(schema.utilisateurs.id, schema.invitations.utilisateurId))
    .where(and(eq(schema.invitations.jeton, empreinte(jeton)), gt(schema.invitations.expireLe, new Date()), eq(schema.utilisateurs.actif, true)));
  if (!i) return <div className="form-acces"><div><h1>Lien expiré</h1><p className="discret">Ce lien a expiré ou a déjà servi. Demandez-en un nouveau au super administrateur de la revue.</p></div><Link href="/admin/connexion" className="btn">Aller à la connexion</Link></div>;
  return <FormMotDePasse jeton={jeton} nom={i.nom} />;
}
