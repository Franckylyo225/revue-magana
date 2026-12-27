import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BandeauApercu } from "@/composants/admin/bandeau-apercu";
import { CadreSite } from "@/composants/site/cadre-site";
import { VueArticle } from "@/composants/site/vue-article";
import { exigerEditeur } from "@/lib/auth";
import { articleParId } from "@/lib/requetes";
export const metadata: Metadata = { title: "Prévisualisation" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerEditeur();
  const { id } = await params;
  const a = z.uuid().safeParse(id).success ? await articleParId(id) : null;
  if (!a) notFound();
  return <><BandeauApercu retour={`/admin/articles/${id}`} /><CadreSite><VueArticle a={a} apercu /></CadreSite></>;
}
