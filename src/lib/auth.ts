import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";
import { COOKIE_SESSION } from "./cookie";

const { utilisateurs, sessions, invitations, tentatives } = schema;
const scryptAsync = promisify(scrypt) as (m: string, s: Buffer, l: number, o: object) => Promise<Buffer>;
const PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hacher(mdp: string) {
  const sel = randomBytes(16);
  return `${sel.toString("hex")}:${(await scryptAsync(mdp, sel, 64, PARAMS)).toString("hex")}`;
}
export async function verifier(mdp: string, stocke: string | null | undefined) {
  // Même coût de calcul que le compte existe ou non : la durée ne trahit rien.
  const [sel, cle] = (stocke ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const calcul = await scryptAsync(mdp, Buffer.from(sel, "hex"), 64, PARAMS);
  return timingSafeEqual(calcul, Buffer.from(cle, "hex")) && !!stocke;
}

export const empreinte = (jeton: string) => createHash("sha256").update(jeton).digest("hex");
const nouveauJeton = () => randomBytes(32).toString("base64url");

export async function ouvrirSession(utilisateurId: string, longue: boolean) {
  const jeton = nouveauJeton();
  const duree = longue ? 30 * 86400 : 12 * 3600;
  await db.delete(sessions).where(lt(sessions.expireLe, new Date()));
  await db.insert(sessions).values({ jeton: empreinte(jeton), utilisateurId, expireLe: new Date(Date.now() + duree * 1000) });
  await db.update(utilisateurs).set({ derniereConnexion: new Date() }).where(eq(utilisateurs.id, utilisateurId));
  (await cookies()).set(COOKIE_SESSION, jeton, {
    httpOnly: true, sameSite: "lax", path: "/admin",
    secure: (process.env.SITE_URL ?? "").startsWith("https://"),
    ...(longue ? { maxAge: duree } : {}),
  });
}

export async function fermerSession() {
  const c = await cookies();
  const jeton = c.get(COOKIE_SESSION)?.value;
  if (jeton) await db.delete(sessions).where(eq(sessions.jeton, empreinte(jeton)));
  c.delete({ name: COOKIE_SESSION, path: "/admin" });
}

export const sessionCourante = async () => empreinte((await cookies()).get(COOKIE_SESSION)?.value ?? "");

export const utilisateurCourant = cache(async () => {
  const jeton = (await cookies()).get(COOKIE_SESSION)?.value;
  if (!jeton) return null;
  const [l] = await db
    .select({ id: utilisateurs.id, nom: utilisateurs.nom, email: utilisateurs.email, role: utilisateurs.role })
    .from(sessions).innerJoin(utilisateurs, eq(utilisateurs.id, sessions.utilisateurId))
    .where(and(eq(sessions.jeton, empreinte(jeton)), gt(sessions.expireLe, new Date()), eq(utilisateurs.actif, true)));
  return l ?? null;
});

/** À appeler en tête de CHAQUE page et action du back-office. */
export async function exigerEditeur() {
  const u = await utilisateurCourant();
  if (!u) redirect("/admin/connexion");
  return u;
}
export async function exigerSuper() {
  const u = await exigerEditeur();
  if (u.role !== "super") redirect("/admin");
  return u;
}

/** Lien à usage unique, valable 7 jours, pour choisir son mot de passe. */
export async function creerLien(utilisateurId: string) {
  const jeton = nouveauJeton();
  await db.delete(invitations).where(eq(invitations.utilisateurId, utilisateurId));
  await db.insert(invitations).values({ jeton: empreinte(jeton), utilisateurId, expireLe: new Date(Date.now() + 7 * 86400_000) });
  return `/admin/invitation/${jeton}`;
}

const FENETRE = 15 * 60_000, MAX = 8;
/** Compte un essai de connexion ; renvoie faux au-delà de 8 essais en 15 minutes. */
export async function essaiPermis(email: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const limite = new Date(Date.now() - FENETRE);
  let ok = true;
  for (const [cle, max] of [[`mail:${email}`, MAX], [`ip:${ip}`, MAX * 4]] as const) {
    const [l] = await db.insert(tentatives).values({ cle }).onConflictDoUpdate({
      target: tentatives.cle,
      set: {
        nombre: sql`case when ${tentatives.depuis} < ${limite.toISOString()}::timestamptz then 1 else ${tentatives.nombre} + 1 end`,
        depuis: sql`case when ${tentatives.depuis} < ${limite.toISOString()}::timestamptz then now() else ${tentatives.depuis} end`,
      },
    }).returning({ nombre: tentatives.nombre });
    if (l.nombre > max) ok = false;
  }
  return ok;
}
export const oublierEssais = (email: string) => db.delete(tentatives).where(eq(tentatives.cle, `mail:${email}`));
