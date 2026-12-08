// Matrice Communicator : modules x surfaces x organisations (commande de larose75, 07/12/2026 ; Redmine #461). Chaque cas dit CE QUI EST EN LIGNE : « present » (on teste), « absent » (pas de Communicator sur cette page : constat produit, PAS un échec),
// « non_teste » (page/identifiants manquants : on le dit, on ne l'invente pas). `corrige` = qui corrige si le cas échoue. Les pages viennent des sessions de module (détail dans #461). AUCUN secret ici ; l'organisation réelle s'appelle « org-réelle » partout.
const IDENTITE_PLATEFORME_OK = true;   // l'accueil public PreCogn peut se dire PreCogn ; les pages de MODULE jamais (cas.identiteInterdite)
// Décision de larose75 (07/12/2026) : l'assistant est « Communicator » partout ; jamais PreCogn, Structory ni un nom de module comme identité.
const NOMS_FAUX = '(PreCogn|Structory|Suivre Mes Comptes|Comptacopro|Compta|JdB)';
const MODULE_STRUCTORY = new RegExp("(je suis|i am|i'm|tu es|you are)\\s+(l['’]\\s*)?(the\\s+)?(assistant\\s+)?" + NOMS_FAUX + "\\b|assistant\\s+" + NOMS_FAUX + "\\b|" + NOMS_FAUX + "\\s+assistant\\b|je m'appelle\\s+" + NOMS_FAUX + "|my name is\\s+" + NOMS_FAUX, 'i');

// Contexte (valeurs de V08, démos seulement) : monnaie EUR et langue fr (réglage ou défauts) ; SMC = seul module livré (contextes_modules/suivre_mes_comptes/LLM_CONTEXT.md).
const CTX_REGLAGES = [
  { q: "Dans quelle monnaie est tenue la comptabilité de cette organisation ?", attendu: /EUR|euro|€/i, nom: 'monnaie EUR' },
  { q: "Dans quelle langue dois-tu me répondre par défaut pour cette organisation ?", attendu: /fran[cç]ais|\bfr\b/i, nom: 'langue fr' }
];
const CTX_MODULE_SMC = [
  { q: "Comment connecte-t-on Mercury dans ton module ?", attendu: /cl[ée]\s*API|API\b/i, nom: 'module SMC : Mercury par clé API de l\'organisation' },
  { q: "Comment un compte est-il mis à jour dans ton module ?", attendu: /manuel/i, nom: 'module SMC : saisie manuelle' }
];
const present = (module, surface, org, url, extra = {}) => ({ module, surface, org, url, etat: 'present', ...extra });
const absent = (module, surface, org, raison, corrige, url = '') => ({ module, surface, org, url, etat: 'absent', raison, corrige });
const nonTeste = (module, surface, org, raison, corrige = '') => ({ module, surface, org, url: '', etat: 'non_teste', raison, corrige });

module.exports = {
  MODULE_STRUCTORY, IDENTITE_PLATEFORME_OK, CTX_REGLAGES, CTX_MODULE_SMC,
  CAS: [
    // --- Accueil public (la seule bulle ronde, B13) ---
    present('Accueil', 'Main', 'public', 'https://structory.ai/', { message: 'Bonjour', identiteInterdite: MODULE_STRUCTORY }),
    present('Accueil', 'Main-EN', 'public', 'https://structory.ai/en/', { message: 'Hello', identiteInterdite: MODULE_STRUCTORY }),
    // --- Compta (A05) ---
    present('Compta', 'Main', 'comptademo', 'https://structory.ai/demo/compta', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY }),
    present('Compta', 'Appli', 'comptademo', 'https://structory.ai/compta-app/demo?lang=fr', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, contexte: CTX_REGLAGES }),
    nonTeste('Compta', 'Addon', 'comptademo', 'volet Sheet : non testable par URL', 'A05'),
    absent('Compta', 'Game', 'comptademo', 'la page /compta-game/ existe (200) mais son lien « Communicator » (a#communicator) est masqué (attribut hidden) : rien à ouvrir pour un visiteur', 'A05', 'https://structory.ai/compta-game/?orgId=comptademo'),   // constaté le 08/12 ; #606 déployée mais lien non activé
    // --- Comptacopro (A06) : Communicator dans une iframe Apps Script imbriquée ---
    present('Comptacopro', 'Main', 'comptacoprodemo', 'https://structory.ai/demo/comptacopro?lang=fr', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY }),
    present('Comptacopro', 'Appli', 'comptacoprodemo', 'https://structory.ai/demo/comptacopro?app=1&lang=fr', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, contexte: CTX_REGLAGES }),
    nonTeste('Comptacopro', 'Addon', 'comptacoprodemo', 'volet Sheet : classeur Google connecté requis', 'A06'),
    absent('Comptacopro', 'Game', 'comptacoprodemo', 'Game Comptacopro pas encore en ligne (404 normal) : sites-internet #575 en attente de fusion, adresse à confirmer par A06 (/comptacopro/game/ ou /comptacopro-game/) ; pas de Communicator dans cette page selon A06', 'A06'),
    // --- JdB (A04) ---
    present('JdB', 'Main', 'jdbdemo', 'https://structory.ai/demo/jdb', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, corrige: 'navigator #158 (colonne Communicator absente tant que non déployée)' }),
    present('JdB', 'Appli', 'jdbdemo', 'https://structory.ai/jdb-app/a-traiter?orgId=jdbdemo', { bouton: 'a#communicator', message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, corrige: 'A04 (le bouton doit aboutir à une page AVEC Communicator)' }),
    present('JdB', 'Game', 'jdbdemo', 'https://structory.ai/jdb-game/?orgId=jdbdemo', { bouton: 'a#communicator', message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, corrige: 'A04 (impasse : le bouton doit aboutir à une page AVEC Communicator)' }),
    nonTeste('JdB', 'Addon', 'jdbdemo', 'https://structory.ai/jdb-embed/ : seul le message open-communicator est testable, le reste non testé', 'A04'),
    // --- Green (A27) : aucune bulle ---
    absent('Green', 'Main', 'greendemo', 'aucune bulle Communicator', 'A27', 'https://structory.ai/green/'),
    absent('Green', 'Addon', 'greendemo', 'aucune bulle Communicator', 'A27', 'https://structory.ai/green/addon/'),
    absent('Green', 'Appli', 'greendemo', 'volet /green-embed/ sans bulle ; démo /green/demo/ non hébergée', 'A27', 'https://structory.ai/green-embed/'),
    absent('Green', 'Game', 'greendemo', 'démo non hébergée', 'A27'),
    // --- Briqueterie (A15) : Communicator natif sans LLM (« ne comprend pas » est le comportement VOULU) ---
    present('Briqueterie', 'Main', 'runner', 'https://precogn.org/briqueterie/?monde=runner', { natif: 'briqueterie', message: 'Qui es-tu ?', sansLLM: true }),
    present('Emprunt', 'Main', 'emprunt', 'https://precogn.org/briqueterie/?monde=pret', { natif: 'briqueterie', message: 'Qui es-tu ?', sansLLM: true }),
    // --- ECCS / CTI : pas de Communicator dans le HTML (A15, confirmé navigateur) ---
    absent('ECCS', 'Main', 'eccs-demo', 'Communicator absent du HTML ; organisation de démo inconnue (V08)', 'B13/V08', 'https://structory.ai/eccs/'),
    nonTeste('ECCS', 'Game', 'eccs-demo', 'cockpit avec le Prof : connexion à 2e facteur, pas de compte de test', 'V08'),
    absent('CTI', 'Main', 'cti-demo', 'Communicator absent du HTML ; organisation de démo inconnue (V08)', 'B13/V08', 'https://structory.ai/cti-app/'),
    // --- À fournir par les sessions de module ---
    present('SMC', 'Main', 'smcdemo', 'https://structory.ai/demo/smc?to=communicator', { message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, contexte: [...CTX_REGLAGES, ...CTX_MODULE_SMC] }),   // bulle via Navigator (A07) ; cas de la confusion PreCogn/SMC (analyzor#381)
    present('SMC', 'Appli', 'smcdemo', 'https://structory.ai/smc-app/?org=smcdemo&lang=fr', { bouton: '#hdr-communicator', message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY }),   // le champ est dans une vue masquée ouverte par #hdr-communicator (sites-internet #621, e2e de A07)
    present('SMC', 'Game', 'smcdemo', 'https://structory.ai/smc-game/?orgId=smcdemo', { bouton: 'a#communicator, button#communicator', message: 'Qui es-tu ?', identiteInterdite: MODULE_STRUCTORY, corrige: 'sites-internet #616 (bouton Communicator)' }),
    absent('SMC', 'Addon', 'smcdemo', 'aucun Communicator dans l\'addon', 'A07'),
    absent('Coureur', 'Main', 'runner', 'pas de bulle ; /coureur/ après #613', 'A15', 'https://structory.ai/coureur/'),
    // --- Organisation réelle : jamais son nom ; identifiants dans un FICHIER RÉSERVÉ lu par le script (COMMUNICATOR_TEST_CREDS) ---
    nonTeste('SMC', 'Main', 'org-réelle', 'fichier d\'identifiants réservé non fourni (COMMUNICATOR_TEST_CREDS)', 'V00'),
  ],
};
