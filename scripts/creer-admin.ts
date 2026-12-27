/** Crée (ou réactive) un super administrateur : pnpm admin:creer adresse@exemple.org "Prénom Nom" */
import "./env";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

const [email, nom] = process.argv.slice(2).map((s) => s.trim());
if (!email?.includes("@") || !nom) { console.error('Usage : pnpm admin:creer adresse@exemple.org "Prénom Nom"'); process.exit(1); }
const [u] = await db.insert(schema.utilisateurs).values({ email: email.toLowerCase(), nom, role: "super" })
  .onConflictDoUpdate({ target: schema.utilisateurs.email, set: { role: "super", actif: true } }).returning();
const jeton = randomBytes(32).toString("base64url");
await db.delete(schema.invitations).where(eq(schema.invitations.utilisateurId, u.id));
await db.insert(schema.invitations).values({ jeton: createHash("sha256").update(jeton).digest("hex"), utilisateurId: u.id, expireLe: new Date(Date.now() + 7 * 86400_000) });
console.log(`Ouvrez ce lien pour choisir le mot de passe (valable 7 jours) :\n${(process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "")}/admin/invitation/${jeton}`);
process.exit(0);
