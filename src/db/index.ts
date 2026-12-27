import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Base = PostgresJsDatabase<typeof schema>;

function ouvrir() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL n'est pas défini (voir .env.example).");
  // Le pooler Supabase en mode transaction (port 6543) refuse les requêtes préparées
  // et perd des réponses quand postgres.js enchaîne des requêtes sur une connexion.
  const commun = { prepare: !url.includes(":6543"), idle_timeout: 20, connect_timeout: 10 };
  const courant = postgres(url, { ...commun, max: 5, max_pipeline: 0 } as postgres.Options<{}>);
  // Client séparé : avec max_pipeline à 0, sql.begin ne réserve pas sa connexion.
  const transactions = postgres(url, { ...commun, max: 3 });
  return { db: drizzle(courant, { schema }), dbTx: drizzle(transactions, { schema }) };
}

const g = globalThis as unknown as { __magana?: { db: Base; dbTx: Base } };
const base = () => (g.__magana ??= ouvrir());

const paresseux = (cle: "db" | "dbTx") =>
  new Proxy({} as Base, { get: (_, p) => Reflect.get(base()[cle], p) });

/** Lectures et écritures simples. */
export const db = paresseux("db");
const tx = paresseux("dbTx");
/** Plusieurs écritures qui doivent réussir ou échouer ensemble. */
export const transaction: Base["transaction"] = (f, c) => tx.transaction(f, c);
export type Tx = Parameters<Parameters<Base["transaction"]>[0]>[0];
export { schema };
