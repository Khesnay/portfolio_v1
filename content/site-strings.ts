// Text the live site needs and the prototype does not have: form and booking messages, the skip link,
// and a description of each diagram for screen readers. Written for the build, in three languages,
// and listed in the pull request for Max to review. The French and Spanish follow the wording of
// content/generated/i18n.json (vous, usted).
import type { IllustrationKey, Lang } from "./types";

type Other = Exclude<Lang, "en">;

/** Keyed by the English string, like the translation file. */
export const siteStrings: Record<Other, Record<string, string>> = {
  fr: {
    "Skip to content": "Aller au contenu",
    "Sending.": "Envoi en cours.",
    "Thanks. I reply by email within three working days.": "Merci. Je réponds par e-mail sous trois jours ouvrés.",
    "Your message was not sent. Try again.": "Votre message n'a pas été envoyé. Réessayez.",
    "Loading times.": "Chargement des horaires.",
    "Times cannot be shown right now. Use the message form above.": "Les horaires ne peuvent pas être affichés pour le moment. Utilisez le formulaire de message ci-dessus.",
    "Booking.": "Réservation en cours.",
    "The call was not booked. Try again, or use the message form above.": "L'appel n'a pas été réservé. Réessayez, ou utilisez le formulaire de message ci-dessus.",
    "That time has just been taken. Choose another.": "Cet horaire vient d'être pris. Choisissez-en un autre.",
  },
  es: {
    "Skip to content": "Ir al contenido",
    "Sending.": "Enviando.",
    "Thanks. I reply by email within three working days.": "Gracias. Respondo por correo electrónico en tres días laborables.",
    "Your message was not sent. Try again.": "Su mensaje no se ha enviado. Inténtelo de nuevo.",
    "Loading times.": "Cargando las horas.",
    "Times cannot be shown right now. Use the message form above.": "Las horas no se pueden mostrar en este momento. Use el formulario de mensaje de arriba.",
    "Booking.": "Reservando.",
    "The call was not booked. Try again, or use the message form above.": "La llamada no se ha reservado. Inténtelo de nuevo o use el formulario de mensaje de arriba.",
    "That time has just been taken. Choose another.": "Esa hora acaba de ocuparse. Elija otra.",
  },
};

/** What each diagram shows, for screen readers. The prototype hides the diagrams from them. */
export const altText: Record<Lang, Record<IllustrationKey, string>> = {
  en: {
    "tr-hero": "Travel Rule title card, marked R.16, the international standard that sets the rule.",
    "tr-refuse": "A transfer whose identity is incomplete, with the address missing, is refused and not sent.",
    "tr-test": "The protocol node joins the test network first, with test certificates, then the main network with production certificates and real exchanges. Test certificates are not reusable on the main network.",
    "kyc-hero": "A company onboarding case in three steps: identify through the registry and directors, assess through screening and owners, then approve with compliance sign-off.",
    "kyc-same": "One identifier, APL-7Q3K, follows the same person through the website form, the vendor's check, the compliance decision and the firm's record: four of four match.",
    "kyc-company": "A company check in three steps: the registry shows it legally exists, ownership shows who owns and who controls it, and each owner and director gets their own identity check.",
    "kyc-three": "Three parts: the form saves the application first and then offers the identity step, a service is the only holder of the vendor keys and gives the browser a temporary ticket, and an identifier with no personal data links form, verification, verdict and record.",
    "kyc-listen": "When the vendor's verdict changes, a webhook is the fast path and a scheduled request is the safety net that repairs any drift. Both write to the record and keep the original. The browser cannot write to it.",
    "cs-hero": "Four feeds, custody, risk, Travel Rule and monitoring, joined into one compliance suite with one record per transfer.",
    "cs-join": "Three bought feeds, custody movements, risk scores per address and Travel Rule counterparties, become one picture that only this firm can build, from its own wallets, clients and rules.",
    "cs-monitor": "The monitoring service in three stages: intake keeps each feed as received and checks its signature, the join links each wallet to one client, and the rules apply the vendor's grades, one alert per event. A stale custody feed raises one outage alert, and dust transfers are set aside and counted.",
  },
  fr: {
    "tr-hero": "Carte de titre Travel Rule, marquée R.16, la norme internationale qui fixe la règle.",
    "tr-refuse": "Un transfert dont l'identité est incomplète, l'adresse manquante, est refusé et n'est pas envoyé.",
    "tr-test": "Le nœud de protocole rejoint d'abord le réseau de test, avec des certificats de test, puis le réseau principal avec des certificats de production et de vraies plateformes. Les certificats de test ne sont pas réutilisables sur le réseau principal.",
    "kyc-hero": "Un dossier d'entrée en relation d'une société en trois étapes : identifier par le registre et les dirigeants, évaluer par le filtrage et les propriétaires, puis approuver avec la validation de la conformité.",
    "kyc-same": "Un identifiant, APL-7Q3K, suit la même personne à travers le formulaire du site, le contrôle du prestataire, la décision de la conformité et le dossier de l'entreprise : quatre sur quatre concordent.",
    "kyc-company": "Le contrôle d'une société en trois étapes : le registre montre qu'elle existe légalement, l'actionnariat montre qui la détient et qui la contrôle, et chaque propriétaire et dirigeant passe son propre contrôle d'identité.",
    "kyc-three": "Trois parties : le formulaire enregistre d'abord la demande puis propose l'étape d'identité, un service est le seul détenteur des clés du prestataire et remet au navigateur un ticket temporaire, et un identifiant sans donnée personnelle relie formulaire, vérification, verdict et dossier.",
    "kyc-listen": "Quand le verdict du prestataire change, un webhook est la voie rapide et une requête planifiée est le filet de sécurité qui corrige tout écart. Les deux écrivent dans le dossier et conservent l'original. Le navigateur ne peut pas y écrire.",
    "cs-hero": "Quatre flux, conservation, risque, Travel Rule et surveillance, réunis en une suite conformité avec un dossier par transfert.",
    "cs-join": "Trois flux achetés, mouvements de conservation, scores de risque par adresse et contreparties Travel Rule, deviennent une image que seule cette entreprise peut construire, à partir de ses propres portefeuilles, clients et règles.",
    "cs-monitor": "Le service de surveillance en trois étapes : la réception conserve chaque flux tel que reçu et vérifie sa signature, la jointure relie chaque portefeuille à un client, et les règles appliquent les notes du prestataire, une alerte par événement. Un flux de conservation périmé déclenche une seule alerte de panne, et les transferts de poussière sont mis de côté et comptés.",
  },
  es: {
    "tr-hero": "Tarjeta de título Travel Rule, marcada R.16, la norma internacional que fija la regla.",
    "tr-refuse": "Una transferencia con la identidad incompleta, sin la dirección, se rechaza y no se envía.",
    "tr-test": "El nodo de protocolo se une primero a la red de pruebas, con certificados de prueba, y después a la red principal con certificados de producción y plataformas reales. Los certificados de prueba no se pueden reutilizar en la red principal.",
    "kyc-hero": "Un caso de alta de una empresa en tres pasos: identificar mediante el registro y los administradores, evaluar mediante el cribado y los propietarios, y aprobar con el visto bueno de cumplimiento.",
    "kyc-same": "Un identificador, APL-7Q3K, sigue a la misma persona por el formulario del sitio web, la comprobación del proveedor, la decisión de cumplimiento y el registro de la empresa: cuatro de cuatro coinciden.",
    "kyc-company": "La comprobación de una empresa en tres pasos: el registro muestra que existe legalmente, la propiedad muestra quién la posee y quién la controla, y cada propietario y administrador pasa su propia comprobación de identidad.",
    "kyc-three": "Tres partes: el formulario guarda primero la solicitud y después ofrece el paso de identidad, un servicio es el único que tiene las claves del proveedor y da al navegador un tique temporal, y un identificador sin datos personales une formulario, verificación, veredicto y registro.",
    "kyc-listen": "Cuando cambia el veredicto del proveedor, un webhook es la vía rápida y una consulta programada es la red de seguridad que corrige cualquier desviación. Ambos escriben en el registro y conservan el original. El navegador no puede escribir en él.",
    "cs-hero": "Cuatro fuentes, custodia, riesgo, Travel Rule y monitorización, unidas en una suite de cumplimiento con un registro por transferencia.",
    "cs-join": "Tres fuentes compradas, movimientos de custodia, puntuaciones de riesgo por dirección y contrapartes de Travel Rule, se convierten en una imagen que solo esta empresa puede construir, a partir de sus propios monederos, clientes y reglas.",
    "cs-monitor": "El servicio de monitorización en tres etapas: la entrada conserva cada fuente tal como llega y comprueba su firma, la unión enlaza cada monedero con un cliente, y las reglas aplican las calificaciones del proveedor, una alerta por evento. Una fuente de custodia obsoleta genera una sola alerta de caída, y las transferencias de polvo se apartan y se cuentan.",
  },
};
