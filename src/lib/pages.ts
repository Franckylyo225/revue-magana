/**
 * Textes des pages institutionnelles.
 * Chaque page décrit ses champs : le formulaire du back-office est généré à partir d'ici,
 * et `defaut` sert tant que la rédaction n'a rien enregistré.
 */
export type Champ = {
  cle: string;
  libelle: string;
  type: "texte" | "long" | "lignes" | "fichier" | "liste";
  aide?: string;
  champs?: Champ[];
};
export type Groupe = { titre: string; champs: Champ[] };
type Definition<T> = { nom: string; chemin: string; groupes: Groupe[]; defaut: T };

const t = (cle: string, libelle: string, aide?: string): Champ => ({ cle, libelle, type: "texte", aide });
const l = (cle: string, libelle: string, aide?: string): Champ => ({ cle, libelle, type: "long", aide });
const lignes = (cle: string, libelle: string): Champ => ({ cle, libelle, type: "lignes", aide: "Un élément par ligne." });
const fichier = (cle: string, libelle: string): Champ => ({ cle, libelle, type: "fichier", aide: "Adresse web ou fichier PDF. Sans adresse, le lien n'apparaît pas sur le site." });
const liste = (cle: string, libelle: string, champs: Champ[]): Champ => ({ cle, libelle, type: "liste", champs });
const definir = <T extends Record<string, unknown>>(d: Definition<T>) => d;

const personnes = [t("nom", "Nom"), t("affiliation", "Affiliation")];
const P = (nom: string, affiliation: string) => ({ nom, affiliation });
const blocs = [t("titre", "Titre"), l("texte", "Texte")];
const B = (titre: string, texte: string) => ({ titre, texte });

export const PAGES = {
  accueil: definir({
    nom: "Accueil", chemin: "/",
    groupes: [
      { titre: "Bandeau d'ouverture", champs: [t("surtitre", "Surtitre"), t("titre", "Titre, première ligne"), t("titreItalique", "Titre, seconde ligne (italique)"), l("accroche", "Accroche")] },
      { titre: "Bloc « Publier »", champs: [t("publierTitre", "Titre"), l("publierTexte", "Texte")] },
      { titre: "Partenaires", champs: [liste("partenaires", "Partenaires", [t("nom", "Nom"), t("type", "Type"), t("lien", "Site web"), { cle: "logo", libelle: "Logo", type: "fichier" }])] },
    ],
    defaut: {
      surtitre: "Revue scientifique en libre accès",
      titre: "L'analyse du discours",
      titreItalique: "dans tous ses sens.",
      accroche: "MAGANA explore les pratiques du langage et les discours en Afrique et dans ses diasporas.",
      publierTitre: "Proposez un dossier thématique ou une « Pépite »",
      publierTexte: "La rédaction reçoit des propositions de dossiers de quatre à huit articles, autour d'une question de recherche précise. La rubrique Pépite republie des articles patrimoniaux devenus difficiles d'accès.",
      partenaires: [
        { nom: "Université de Cocody", type: "Université Félix Houphouët-Boigny", lien: "", logo: "/logos/ufhb.png" },
        { nom: "Réseau Africain d'Analyse du Discours", type: "Réseau de recherche", lien: "", logo: "" },
        { nom: "Le Grenier des savoirs", type: "Éditeur", lien: "https://www.revues.scienceafrique.org/", logo: "/logos/grenier.png" },
      ],
    },
  }),
  revue: definir({
    nom: "La revue", chemin: "/revue",
    groupes: [
      { titre: "En-tête", champs: [t("titre", "Titre"), l("accroche", "Accroche"), t("frequence", "Fréquence"), t("evaluationCourte", "Évaluation")] },
      { titre: "La revue en bref", champs: [t("missionTitre", "Titre"), l("missionTexte", "Texte")] },
      { titre: "Champs de recherche", champs: [t("champsTitre", "Titre"), l("champsTexte", "Introduction"), lignes("champsListe", "Champs"), l("champsSuite", "Suite")] },
      { titre: "Rythme et rubriques", champs: [t("rythmeTitre", "Titre"), liste("rubriques", "Rubriques", blocs)] },
      { titre: "Direction", champs: [liste("direction", "Direction", [t("nom", "Nom"), t("affiliation", "Fonction et affiliation")])] },
      { titre: "Comité de rédaction", champs: [l("redactionTexte", "Rôle"), liste("redaction", "Membres", personnes)] },
      { titre: "Comité scientifique", champs: [l("scientifiqueTexte", "Rôle"), liste("scientifique", "Membres", personnes)] },
      { titre: "Évaluation", champs: [t("evaluationTitre", "Titre"), l("evaluationTexte", "Texte"), liste("etapes", "Étapes", blocs)] },
      { titre: "Libre accès et langues", champs: [t("accesTitre", "Titre"), liste("acces", "Engagements", blocs)] },
    ],
    defaut: {
      titre: "Magana : « parole » en langue haoussa",
      accroche: "Une revue scientifique en libre accès consacrée à l’analyse du discours dans tous ses sens, publiée au sein du Grenier des savoirs.",
      frequence: "2 numéros par an",
      evaluationCourte: "Double aveugle",
      missionTitre: "La revue en bref",
      // Texte fourni par la rédaction : à garder mot pour mot.
      missionTexte: "La revue Magana est un lieu dédié à la diffusion et la promotion de travaux d’Analyse du Discours dans tous ses sens conçue ici au sens à la fois précis et accueillant d’analyse des pratiques du langage articulées à leur dimension sociale. Parmi les dernières arrivées des disciplines des sciences du langage dans les universités francophones subsahariennes, l’Analyse du Discours souffre d’un déficit de cadres d’expression et de diffusion que cette revue voudrait contribuer à réduire.\n\nÀ terme, ce projet contribuera à mieux appréhender les pratiques, objets et dynamiques théoriques à l’œuvre sur le continent africain. La revue publie deux numéros par an, constitués d’un dossier thématique et d’une rubrique « Pépite » (où seront republiés des articles importants et patrimoniaux mais inaccessibles) ou constitués entièrement d’articles Varia.",
      champsTitre: "Toutes les écoles, un même objet : le discours",
      champsTexte: "Sont bienvenus les articles relevant de l’Analyse du Discours « à la française », appuyée sur une conception du discours comme interface entre la langue et la société, mais aussi les travaux qui en proposent des déclinaisons et des approches diverses.",
      champsListe: ["Analyse du discours en interaction", "Analyse argumentative", "Analyse du discours numérique", "Linguistique textuelle", "Sociolinguistique", "Pragmatique", "Analyse conversationnelle", "Anthropologie linguistique", "Dialogues avec la philosophie et la sociologie"],
      champsSuite: "Tout corpus est accueilli : écrit, oral ou hybride, médiatique, politique, littéraire, ordinaire. La revue privilégie, sans exclusive, les données qui contribuent à l’élaboration d’une science africaine à partir de l’Afrique et des Suds.",
      rythmeTitre: "Deux numéros par an",
      rubriques: [
        B("Dossier thématique", "Quatre à huit articles autour d’une question de recherche précise, avec une présentation approfondie du thème."),
        B("Rubrique « Pépite »", "Republication en libre accès d’articles patrimoniaux importants mais devenus difficiles d’accès."),
        B("Varia", "Certains numéros sont constitués entièrement d’articles Varia."),
      ],
      direction: [P("Aimée-Danielle LEZOU KOFFI", "Directrice · Université Félix Houphouët-Boigny, Côte d’Ivoire")],
      redactionTexte: "Il choisit les évaluateurs et évaluatrices, identifie les dossiers thématiques et prend les décisions finales de publication.",
      redaction: [
        P("Ibrahima BA", "Université Cheikh Anta Diop, Sénégal"), P("Moussa COULIBALY", "Université Assane Seck, Sénégal"),
        P("Demba Tillel DIALLO", "Université Cheikh Anta Diop, Sénégal"), P("Donald DJILÉ", "Université Alassane Ouattara, Côte d’Ivoire"),
        P("Mireille Denise KISSI", "Université Félix Houphouët-Boigny, Côte d’Ivoire"), P("Clémentine LOKONON", "Institut Universitaire Panafricain, Bénin"),
        P("Christian MANGA", "Université de Buea, Cameroun"), P("Jeannette MBONDZI", "Université Omar Bongo, Gabon"),
        P("Danon Anicet MOROKO", "Université Félix Houphouët-Boigny, Côte d’Ivoire"), P("Liliane Surprise OKOME ENGOUANG", "École Normale supérieure, Gabon"),
        P("Ousmane SIDIBE", "Université de San Pedro, Côte d’Ivoire"),
      ],
      scientifiqueTexte: "Il appuie la rédaction dans le choix des dossiers, l’évaluation des articles et la lutte contre le plagiat.",
      scientifique: [
        P("Amadou Ouattara ADOU", "Université Félix Houphouët-Boigny, Côte d’Ivoire"), P("Hilaire Djédjé BOHUI", "Université Félix Houphouët-Boigny, Côte d’Ivoire"),
        P("Momar CISSE", "Université Cheikh Anta Diop, Sénégal"), P("Nanourougo COULIBALY", "Université Félix Houphouët-Boigny, Côte d’Ivoire"),
        P("Luca GRECO", "Université de Lorraine, France"), P("Dorgelès HOUESSOU", "Université Alassane Ouattara, Côte d’Ivoire"),
        P("Eni ORLANDI", "Unicamp – Université d’État de Campinas, Brésil"), P("Adamou Amadou SAIBOU", "ENS, Université Abdou Moumouni, Niger"),
        P("Kalidou SY", "Université Gaston Berger, Sénégal"), P("Pascal TOSSOU", "Université d’Abomey Calavi, Bénin"),
        P("Monica ZOPPI", "Unicamp – Université d’État de Campinas, Brésil"),
      ],
      evaluationTitre: "Une évaluation en double aveugle",
      evaluationTexte: "La revue adhère à la politique d’évaluation du Grenier des savoirs. Tout article envoyé est inédit et ne fait pas l’objet de soumissions concurrentes.",
      etapes: [
        B("Examen éditorial", "Lecture par la direction et le comité de rédaction."),
        B("Double aveugle", "Deux expert·es, l’un interne à la revue, l’autre externe si la spécialité le permet, selon une grille commune."),
        B("Révisions", "Les expertises sont transmises à l’auteur ou l’autrice pour révisions éventuelles."),
        B("Validation finale", "Le comité de rédaction vérifie la prise en compte des remarques avant publication."),
      ],
      accesTitre: "Ouverte à toutes et tous, en plusieurs langues",
      acces: [
        B("Libre accès · CC BY-SA 4.0", "Tous les articles sont en libre accès. Une version PDF imprimée des numéros est publiée une fois par an."),
        B("Représentation des langues africaines", "Textes en français ; titres, résumés et mots-clés traduits dans une langue africaine choisie par l’auteur ou l’autrice."),
        B("Justice cognitive", "Écriture claire, sans jargon, notes de bas de page modérées, écriture inclusive."),
        B("Intégrité scientifique", "Politique d’intégrité et de lutte contre le plagiat du Grenier des savoirs."),
      ],
    },
  }),
  appels: definir({
    nom: "Appels à contribution", chemin: "/appels",
    groupes: [
      { titre: "En-tête", champs: [t("titre", "Titre"), l("accroche", "Accroche")] },
      { titre: "Appels ouverts", champs: [
        liste("ouverts", "Appels ouverts", [t("titre", "Titre du dossier"), t("numero", "Numéro visé"), t("limite", "Date limite"), l("texte", "Présentation"), fichier("pdf", "Appel complet")]),
        l("aucun", "Message affiché quand aucun appel n'est ouvert"),
      ] },
      { titre: "Dossiers thématiques", champs: [l("dossiersTexte", "Texte"), lignes("dossiersPoints", "Points clés")] },
      { titre: "Rubrique « Pépite »", champs: [l("pepiteTexte", "Texte"), t("pepiteNote", "Note")] },
      { titre: "Appels archivés", champs: [liste("archives", "Appels archivés", [t("mention", "Mention"), t("date", "Date"), t("numero", "Numéro"), t("titre", "Titre"), fichier("pdf", "Appel (PDF)")])] },
      { titre: "Format des articles", champs: [liste("formats", "Repères", [t("libelle", "Libellé"), t("valeur", "Valeur"), t("detail", "Détail")]), l("formatTexte", "Texte"), fichier("feuilleStyle", "Feuille de style")] },
    ],
    defaut: {
      titre: "Proposez un dossier, une « Pépite », un article",
      accroche: "MAGANA publie des dossiers thématiques en analyse du discours, toutes écoles confondues, et republie des textes patrimoniaux devenus inaccessibles.",
      ouverts: [] as { titre: string; numero: string; limite: string; texte: string; pdf: string }[],
      aucun: "Les résumés du prochain numéro, *Traductions africaines et discours en circulation* (volume 3, numéro 2), sont déjà en ligne.",
      dossiersTexte: "La rédaction reçoit des propositions de dossiers situés dans le champ de l’analyse du discours dans tous ses sens, pour peu qu’ils s’articulent autour d’une question de recherche précise et argumentée. Les problématiques novatrices et critiques sont les bienvenues.",
      dossiersPoints: ["Quatre à huit articles, avec une présentation détaillée du thème", "Articles rédigés en français ; autres langues examinées au cas par cas", "Ouvert aux jeunes chercheur·es à partir du doctorat"],
      pepiteTexte: "Elle accueille des articles patrimoniaux publiés en version imprimée dans des revues ou collectifs, et donc difficiles d’accès. Ces textes fondateurs sont numérisés et publiés en libre accès ; la revue prend en charge les questions de droits d’auteur.",
      pepiteNote: "",
      archives: [
        { mention: "Clos le", date: "29 décembre 2025", numero: "Volume 3, numéro 1 (juin 2026)", titre: "Questionner les types de discours en contexte africain", pdf: "" },
        { mention: "Printemps", date: "2025", numero: "Numéro 3", titre: "Un tournant afro dans l’analyse du discours effectuée au Brésil ?", pdf: "" },
      ],
      formats: [
        { libelle: "Taille maximale", valeur: "40 000 signes", detail: "tout compris : notes, résumés, annexes, bibliographie" },
        { libelle: "Résumé", valeur: "1 000 signes", detail: "avec titre et 6 mots-clés" },
        { libelle: "Langues", valeur: "FR · EN · +1", detail: "titre, résumé et mots-clés dans une langue africaine" },
      ],
      formatTexte: "MAGANA n’accepte que des articles inédits, qui ne font pas l’objet d’envois simultanés à d’autres revues. L’article suit les normes de la revue décrites dans les instructions aux auteurs et aux autrices.",
      feuilleStyle: "",
    },
  }),
  soumettre: definir({
    nom: "Soumettre un article", chemin: "/soumettre",
    groupes: [
      { titre: "En-tête", champs: [t("titre", "Titre"), l("accroche", "Accroche")] },
      { titre: "Procédure", champs: [t("etapesTitre", "Titre"), liste("etapes", "Étapes", blocs)] },
      { titre: "Avant d'envoyer", champs: [lignes("verifications", "Liste de vérification"), t("objet", "Objet conseillé")] },
      { titre: "Documents utiles", champs: [liste("documents", "Documents", [t("titre", "Titre"), fichier("lien", "Adresse ou fichier")])] },
    ],
    defaut: {
      titre: "Soumettre un article à MAGANA",
      accroche: "Les articles sont envoyés à la rédaction par e-mail, individuellement, dans le cadre d’un dossier thématique.",
      etapesTitre: "Quatre étapes",
      etapes: [
        B("Préparer le texte", "Article en français, 40 000 signes au plus, conforme à la feuille de style MAGANA."),
        B("Traduire le paratexte", "Titre, résumé de 1 000 signes et 6 mots-clés en français, en anglais et dans une langue africaine."),
        B("Envoyer par e-mail", "Adressez le fichier à la rédaction, en précisant le dossier thématique visé."),
        B("Évaluation", "Examen éditorial, puis double aveugle par deux expert·es ; vous recevez les expertises pour révision."),
      ],
      verifications: ["Le texte est inédit et n’est soumis à aucune autre revue", "40 000 signes au plus, tout compris", "Titre, résumé et 6 mots-clés en FR, EN et langue africaine", "Bibliographie conforme aux normes de la revue", "Écriture claire et inclusive, notes de bas de page modérées"],
      objet: "Soumission — titre court — dossier visé",
      documents: [
        { titre: "Feuille de style MAGANA", lien: "" },
        { titre: "Instructions aux auteurs et autrices", lien: "/appels#format" },
        { titre: "Politique d’évaluation", lien: "/revue#evaluation" },
      ],
    },
  }),
  mentions: definir({
    nom: "Mentions légales", chemin: "/mentions-legales",
    groupes: [{ titre: "Contenu", champs: [t("maj", "Dernière mise à jour"), liste("sections", "Sections", blocs)] }],
    defaut: {
      maj: "décembre 2026",
      sections: [
        B("Éditeur du site", "Revue MAGANA, l’analyse du discours dans tous ses sens. ISSN en ligne 3093-4184. Une revue du Grenier des savoirs. Courriel : revue.magana@gmail.com."),
        B("Direction de la publication", "Aimée-Danielle LEZOU KOFFI, Université Félix Houphouët-Boigny, Côte d’Ivoire."),
        B("Hébergement", "[À compléter : nom, adresse et téléphone de l’hébergeur]"),
        B("Propriété intellectuelle", "Les articles sont diffusés en libre accès sous licence Creative Commons CC BY-SA 4.0. Toute reprise doit citer l’auteur ou l’autrice, le titre, le numéro et l’adresse de l’article."),
        B("Confidentialité", "Le site ne crée aucun compte lecteur, ne dépose aucun cookie publicitaire et ne mesure pas votre navigation. Les messages envoyés à la rédaction par e-mail servent uniquement à vous répondre."),
        B("Accessibilité", "Les textes peuvent être agrandis, imprimés et parcourus au clavier. Signalez toute difficulté d’accès à la rédaction : revue.magana@gmail.com."),
        B("Responsabilité", "Les opinions exprimées dans les articles n’engagent que leurs auteurs et autrices. La revue corrige toute erreur qui lui est signalée."),
      ],
    },
  }),
  parametres: definir({
    nom: "Informations de la revue", chemin: "/",
    groupes: [
      { titre: "Identité", champs: [t("nom", "Nom de la revue"), t("issn", "ISSN en ligne"), t("sousTitre", "Sous-titre"), t("licence", "Licence des articles"), t("licenceUrl", "Adresse de la licence"), t("editeur", "Rattachement")] },
      { titre: "Coordonnées", champs: [t("email", "E-mail de la rédaction"), t("telephone", "Téléphone"), t("adresse", "Adresse postale")] },
      { titre: "Réseaux sociaux", champs: [t("linkedin", "LinkedIn", "Adresse complète, commençant par https://"), t("facebook", "Facebook"), t("x", "X")] },
    ],
    defaut: {
      nom: "MAGANA", issn: "3093-4184", sousTitre: "L'analyse du discours dans tous ses sens.",
      licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
      editeur: "Une revue du Grenier des savoirs", email: "revue.magana@gmail.com", telephone: "", adresse: "",
      linkedin: "", facebook: "", x: "",
    },
  }),
};

export type ClePage = keyof typeof PAGES;
export type ContenuPage<K extends ClePage> = (typeof PAGES)[K]["defaut"];
export const estClePage = (k: string): k is ClePage => Object.hasOwn(PAGES, k);

/** Ne garde que les champs prévus, au bon type : la base ne reçoit jamais autre chose. */
export function nettoyer(champs: Champ[], brut: unknown): Record<string, unknown> {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const chaine = (v: unknown) => (typeof v === "string" ? v.slice(0, 20000) : "");
  return Object.fromEntries(champs.map((c) => {
    const v = o[c.cle];
    if (c.type === "liste") return [c.cle, (Array.isArray(v) ? v : []).slice(0, 300).map((e) => nettoyer(c.champs!, e))];
    if (c.type === "lignes") return [c.cle, (Array.isArray(v) ? v : []).map(chaine).map((s) => s.trim()).filter(Boolean)];
    return [c.cle, chaine(v).trim()];
  }));
}
