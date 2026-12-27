import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VueNumero } from "@/composants/site/vue-numero";
import { numeroParSlug, numerosPublies } from "@/lib/requetes";
import { texteDe } from "@/lib/document";
import { couper, numeroLong } from "@/lib/texte";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await numerosPublies()).map((n) => ({ slug: n.slug }));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const n = await numeroParSlug((await params).slug);
  if (!n) return {};
  return {
    title: `${n.titre} — ${numeroLong(n)}`,
    description: couper(texteDe(n.presentation), 160) || undefined,
    alternates: { canonical: `/numeros/${n.slug}` },
  };
}
export default async function Page({ params }: P) {
  const n = await numeroParSlug((await params).slug);
  if (!n) notFound();
  return <VueNumero n={n} />;
}
