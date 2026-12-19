// Titles and descriptions per page and language, from the "Search and sharing" rows (META-001 to META-014)
// of _handoff/copy/khsdigital-copy-reference.xlsx. Copied as written there; edit the sheet first, then here.
import type { Lang, PageKey, PageMeta } from "./types";

export const pageMeta: Record<Lang, Record<PageKey, PageMeta>> = {
  "en": {
    "home": {
      "title": "Software engineering for regulated crypto firms | KHS Digital",
      "description": "Software engineering for regulated crypto and payment firms. Design, frontend, backend and support after launch, on a fixed scope or as a contractor."
    },
    "travel-rule": {
      "title": "Travel Rule implementation | Max",
      "description": "How sender and receiver identity moves with a crypto transfer between providers, why regulators require it, and how I built it for a licensed exchange."
    },
    "kyc-kyb": {
      "title": "KYC and KYB integration | Max",
      "description": "How I connected an onboarding form, an identity verification service and a regulated exchange's own records, so one client stays one client."
    },
    "compliance-suite": {
      "title": "Compliance suite | Max",
      "description": "How I am joining custody, risk scoring and Travel Rule data into one monitored record for a regulated exchange."
    },
    "contact": {
      "title": "Contact | Max",
      "description": "Send a message about software you need built for a regulated crypto or payment firm."
    },
    "privacy": {
      "title": "Privacy | Max",
      "description": "How this site handles the details you send through the contact form, who receives them and how long they are kept."
    },
    "not-found": {
      "title": "Page not found | Max",
      "description": ""
    }
  },
  "fr": {
    "home": {
      "title": "Ingénierie logicielle pour les acteurs crypto régulés | KHS Digital",
      "description": "Ingénierie logicielle pour les acteurs crypto et de paiement régulés. Design, frontend, backend et support après le lancement, au forfait ou en mission."
    },
    "travel-rule": {
      "title": "Mise en œuvre de la Travel Rule | Max",
      "description": "Comment l'identité de l'expéditeur et du destinataire accompagne un transfert crypto entre prestataires, pourquoi les régulateurs l'exigent, et comment je l'ai construit pour une plateforme agréée."
    },
    "kyc-kyb": {
      "title": "Intégration KYC et KYB | Max",
      "description": "Comment j'ai relié un formulaire d'inscription, un service de vérification d'identité et les dossiers d'une plateforme régulée, pour qu'un client reste un seul client."
    },
    "compliance-suite": {
      "title": "Suite conformité | Max",
      "description": "Comment je réunis les données de conservation, de notation du risque et de Travel Rule en un seul dossier surveillé pour une plateforme régulée."
    },
    "contact": {
      "title": "Contact | Max",
      "description": "Envoyez un message au sujet du logiciel dont vous avez besoin pour un acteur crypto ou de paiement régulé."
    },
    "privacy": {
      "title": "Confidentialité | Max",
      "description": "Comment ce site traite les informations que vous envoyez via le formulaire de contact, qui les reçoit et combien de temps elles sont conservées."
    },
    "not-found": {
      "title": "Page introuvable | Max",
      "description": ""
    }
  },
  "es": {
    "home": {
      "title": "Ingeniería de software para empresas cripto reguladas | KHS Digital",
      "description": "Ingeniería de software para empresas cripto y de pagos reguladas. Diseño, frontend, backend y soporte tras el lanzamiento, con alcance cerrado o como contratista."
    },
    "travel-rule": {
      "title": "Implantación de la Travel Rule | Max",
      "description": "Cómo viaja la identidad del ordenante y del beneficiario con una transferencia cripto entre proveedores, por qué lo exigen los reguladores y cómo lo construí para una plataforma autorizada."
    },
    "kyc-kyb": {
      "title": "Integración KYC y KYB | Max",
      "description": "Cómo conecté un formulario de alta, un servicio de verificación de identidad y los registros de una plataforma regulada, para que un cliente siga siendo un solo cliente."
    },
    "compliance-suite": {
      "title": "Suite de cumplimiento | Max",
      "description": "Cómo estoy uniendo los datos de custodia, puntuación de riesgo y Travel Rule en un único registro monitorizado para una plataforma regulada."
    },
    "contact": {
      "title": "Contacto | Max",
      "description": "Envíe un mensaje sobre el software que necesita para una empresa cripto o de pagos regulada."
    },
    "privacy": {
      "title": "Privacidad | Max",
      "description": "Cómo trata este sitio los datos que envía mediante el formulario de contacto, quién los recibe y cuánto tiempo se conservan."
    },
    "not-found": {
      "title": "Página no encontrada | Max",
      "description": ""
    }
  }
};

/** Person jobTitle in the home page's structured data (META-014). */
export const jobTitle: Record<Lang, string> = {"en": "Software engineer", "fr": "Ingénieur logiciel", "es": "Ingeniero de software"};
