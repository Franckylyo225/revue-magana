import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BandeauApercu } from "@/composants/admin/bandeau-apercu";
import { CadreSite } from "@/composants/site/cadre-site";
import { VueNumero } from "@/composants/site/vue-numero";
import { exigerEditeur } from "@/lib/auth";
import { numeroParId } from "@/lib/requetes";
export const metadata: Metadata = { title: "Prévisualisation" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerEditeur();
  const { id } = await params;
  const n = z.uuid().safeParse(id).success ? await numeroParId(id) : null;
  if (!n) notFound();
  return <><BandeauApercu retour={`/admin/numeros/${id}`} /><CadreSite><VueNumero n={n} apercu /></CadreSite></>;
}
