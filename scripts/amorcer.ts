/** Premier remplissage de la base avec le contenu réel des maquettes v3. À lancer une seule fois. */
import "./env";
import { readFileSync } from "node:fs";
import { db, schema, transaction } from "../src/db";
import { docDepuisTexte, italiqueVersNoeuds } from "../src/lib/document";
import { PAGES } from "../src/lib/pages";
import { normaliser, slugifier } from "../src/lib/texte";
import type { DocRiche, Noeud, Resume } from "../src/lib/types";

const c = JSON.parse(readFileSync(new URL("./contenu.json", import.meta.url), "utf8")) as {
  articles: { titre: string; auteurs: string[]; extrait: string; motsCles: string[] }[];
  autres: { titre: string; auteurs: string[]; volume: number; numero: number }[];
  auteurs: { nom: string; prenom: string }[];
};
if (await db.$count(schema.numeros)) { console.log("La base contient déjà des numéros : rien n'a été modifié."); process.exit(0); }

const p = (t: string): Noeud => ({ type: "paragraph", content: italiqueVersNoeuds(t) });
const h = (t: string): Noeud => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: t }] });
const doc = (...content: Noeud[]): DocRiche => ({ type: "doc", content });
const fr = (texte: string, motsCles: string[]): Resume[] => [{ code: "fr", langue: "Français", titre: "", texte: docDepuisTexte(texte), motsCles }];

await transaction(async (tx) => {
  const comites = [...PAGES.revue.defaut.redaction, ...PAGES.revue.defaut.scientifique];
  const fiches = await tx.insert(schema.auteurs).values(c.auteurs.map((a) => {
    const nom = `${a.prenom} ${a.nom}`;
    return {
      ...a, slug: slugifier(nom),
      affiliation: a.nom === "MBONDZI" ? "Université Omar Bongo, Gabon" : comites.find((m) => normaliser(m.nom) === normaliser(nom))?.affiliation ?? "",
      fonction: "",
    };
  })).returning();
  const idDe = (nom: string) => {
    const f = fiches.find((x) => `${x.prenom} ${x.nom}` === nom);
    if (!f) throw new Error(`Auteur introuvable : ${nom}`);
    return f.id;
  };

  const N = (volume: number, numero: number, annee: number, titre: string, plus: Partial<typeof schema.numeros.$inferInsert> = {}) =>
    ({ volume, numero, annee, titre, slug: `${volume}-${numero}`, statut: "publie" as const, publieLe: new Date(), ...plus });
  const nums = await tx.insert(schema.numeros).values([
    N(3, 2, 2026, "Traductions africaines et discours en circulation : approches discursives, enjeux sociopolitiques et créativités langagières", { resumesSeulement: true }),
    N(3, 1, 2026, "Questionner les types de discours en contexte africain", {
      doi: "10.46711/magana.2026.3.1", datePublication: "2026-08-10",
      presentation: docDepuisTexte("Ce numéro s'inscrit dans une dynamique scientifique amorcée depuis plusieurs années sur la question des conditions de possibilité d'une analyse du discours en contexte africain. Loin de constituer une simple déclinaison géographique d'une discipline élaborée ailleurs, cette réflexion participe d'un projet intellectuel plus vaste visant à interroger les catégories, les objets et les cadres d'analyse mobilisés pour comprendre les réalités discursives africaines."),
    }),
    N(2, 2, 2025, "Retour sur l’analyse du discours politique en Afrique"),
    N(2, 1, 2025, "Un tournant afro dans l’analyse du discours au Brésil ?"),
    N(1, 2, 2024, "Pour une approche endogène des avertisseurs communicationnels africains"),
    N(1, 1, 2024, "L’analyse du discours numérique en Afrique francophone : praxis situées et appropriations"),
    N(1, 0, 2023, "Une archive de l’analyse du discours en Afrique de l’Ouest (republication)"),
  ]).returning();
  const num = (v: number, n: number) => nums.find((x) => x.volume === v && x.numero === n)!.id;
  const direction = ["Jeannette Yolande MBONDZI", "Mireille Denise KISSI", "Abdoul Karim KONE"];
  await tx.insert(schema.numeroDirecteurs).values(direction.map((d, ordre) => ({ numeroId: num(3, 1), auteurId: idDe(d), ordre })));

  const ajouter = async (a: Omit<typeof schema.articles.$inferInsert, "slug">, auteurs: string[]) => {
    const [x] = await tx.insert(schema.articles).values({ ...a, slug: slugifier(a.titre), statut: "publie", publieLe: new Date() }).returning({ id: schema.articles.id });
    await tx.insert(schema.articleAuteurs).values(auteurs.map((n, ordre) => ({ articleId: x.id, auteurId: idDe(n), ordre, role: ordre ? "coauteur" as const : "auteur" as const })));
  };

  await ajouter({
    titre: "Présentation. Questionner les types de discours en contexte africain", type: "presentation", numeroId: num(3, 1), ordre: 0, datePublication: "2026-08-10",
    resumes: fr("Ce numéro de la revue MAGANA. L’analyse du discours dans tous ses sens s’inscrit dans une dynamique scientifique amorcée depuis plusieurs années sur la question des conditions de possibilité d'une analyse du discours en contexte africain.", []),
  }, direction);

  for (const [i, a] of c.articles.entries()) {
    const premier = i === 0;
    await ajouter({
      titre: a.titre, numeroId: num(3, 1), ordre: i + 1, datePublication: "2026-08-10", resumes: fr(a.extrait, a.motsCles),
      ...(premier && {
        urlOriginale: "https://www.revues.scienceafrique.org/magana/texte/mbondzi-2026-3-1/", recuLe: "2026-05-09", accepteLe: "2026-06-14",
        resumes: [
          { code: "fr", langue: "Français", titre: "", motsCles: ["Discours ritualisé", "Anthropologie du langage", "Gabon", "Oralité", "Performativité", "Typologie"], texte: doc(p("L'analyse du discours en contexte africain demeure souvent tributaire de modèles théoriques construits à partir de traditions écrites. Or, dans les sociétés africaines, la parole est moins un simple instrument de communication qu'un acte total, porteur d'une fonction sociale, symbolique et performative. Cet article interroge la possibilité d'une typologie du discours ritualisé africain, pensée à partir de l'oralité gabonaise. En prenant pour appui trois rites initiatiques gabonais, notamment le *Bwiti*, le *Mwiri* et le *Nièmbè*, l'étude propose une matrice d'analyse adaptée aux formes ritualisées de l'oralité en contexte gabonais, fondée sur trois axes : la fonction sociale, la forme performative et le contexte énonciatif.")) },
          { code: "en", langue: "Anglais", titre: "Development of an analytical framework for characterizing ritualized discourse in the Gabonese context", motsCles: ["Gabon", "Linguistic anthropology", "Orality", "Performativity", "Ritualized discourse", "Typology"], texte: doc(p("Discourse analysis in the African context often remains dependent on theoretical models based on written traditions. Yet in African societies, speech is less a mere instrument of communication than a total act, carrying social, symbolic, and performative functions. Drawing on three Gabonese initiation rites, namely the *Bwiti*, the *Mwiri*, and the *Nièmbè*, the study proposes an analytical framework based on three axes: social function, performative form, and enunciative context.")) },
          { code: "pnu", langue: "Yipunu", titre: "màngŏlù mòrŭngə̀ mběmbù mìɤínù mjětù ò màtăsə̀ màbŭlŏngù bwětù bù ngàbù", motsCles: ["mběmbù", "mìɣínù", "mùɣǔlù", "ngàbù", "ùrǔngə̀", "ùtsǒtsìɣə̀"], texte: doc(p("ìsӑlwӑ ɣìɣì ìtsì bӑndə̀ ìtsì bӑndə̀ mbà tùtsì làbə̀ ìrì bìbӑmbə̀ pà bé rǒndì βǒsì mӑmbù métù, bè mà βǒsì nӑnə̀ bé mà tӑsì ò mìrǐmə̀ mjǒɣù. bàjè rǒmbì ùdjӑbə̀ nӑnə̀ djětù běnì tù mӑlӑbì.")) },
        ],
        corps: doc(
          h("Introduction"),
          p("La parole occupe une place centrale dans la structuration du monde. Spécifiquement, en Afrique, elle fonde les relations entre les hommes, leur environnement et le monde spirituel (les ancêtres et les forces invisibles). Elle est acte, pouvoir et mémoire. Au Gabon, cette conception de la parole est particulièrement manifeste dans les rites. Par exemple, le *Bwiti*, le *Mwiri*, *Nièmbè*, etc., sont des rites pratiqués dans plusieurs groupes ethnolinguistiques gabonais. Ils mettent en scène une dimension plurielle de la parole."),
          { type: "paragraph", content: [
            { type: "text", text: "Celle-ci soigne, enseigne, légitime en diverses circonstances. Cette parole est prolongée par des gestes, des rythmes, des danses, des chants et des symboles matériels (raphias, feuilles de bananier, caolin blanc, le soki" },
            { type: "note", attrs: { texte: "Sorte de maracas." } },
            { type: "text", text: ", peau de civette, etc.). Cette complexité fonctionnelle en rend l'appréhension difficile." },
          ] },
          p("L'objectif est de proposer une matrice adaptée aux formes de l'oralité gabonaise pensée à partir de ses fonctions sociales, symbolique et de ses formes performatives, articulée autour de trois axes : *la fonction sociale, la forme performative et le contexte énonciatif.*"),
          h("Le discours ritualisé gabonais : au-delà des approches texto-centrées"),
          p("Cette section présente les typologies classiques de l'analyse du discours. Elle décrit également les approches africaines de la parole et l'oralité dans les sociétés gabonaises, pour montrer ce que les modèles centrés sur l'écrit laissent de côté."),
          { type: "blockquote", content: [p("La parole est moins un simple instrument de communication qu'un acte total, porteur d'une fonction sociale, symbolique et performative.")] },
        ),
        references: doc(
          p("Austin, John Langshaw. 1970. *Quand dire c'est faire* (G. Lane, trad.). Paris : Seuil."),
          p("Bâ, Amadou Hampâté. 1979. La parole, mémoire vivante de l'Afrique. *Le Courrier de l'UNESCO*, 32(8-9), 16-23."),
          p("Calame-Griaule, Geneviève. 1965. *Ethnologie et langage : la parole chez les Dogon*. Paris : Gallimard."),
          p("Charaudeau, Patrick. 1992. *Langage et discours. Éléments de sémiolinguistique*. Paris : Hachette Université."),
          p("Maingueneau, Dominique. 1991. *L'Analyse du discours. Introduction aux lectures de l'archive*. Paris : Hachette."),
        ),
      }),
    }, a.auteurs);
  }
  for (const a of c.autres) await ajouter({ titre: a.titre, numeroId: num(a.volume, a.numero), ordre: 1 }, a.auteurs);
});
console.log("Contenu de départ installé.");
process.exit(0);
