// Réponses SIMULÉES de l'API d'espace et de cours de THE FACTORY (lot A, tests de parcours).
// Date : 2026-11-29. Aucune donnée réelle, aucun jeton réel : uniquement des chaînes factices.
//
// FORME : celle que reçoit le NAVIGATEUR, c'est-à-dire les réponses du relais du Worker (`/api/factory-space/*`, src/index.js ligne 537 de
//   sites-internet), qui lui-même appelle le service `.../gw/subs/api/factory/space/*`. Sources :
//   - `me` : forme du service d'espace (subscriptions_api #151 : `authLevel` toujours présent ; #155 : `studentId`) + les champs que lit la
//     page Mon espace (student, months, contract) ;
//   - `course-outline` / `course-turn` / `course-point` : src/connectors/factory-course.js (en-tête du fichier, tableau CODES_ROBOT).
// À METTRE À JOUR si le contrat change : c'est le SEUL endroit où vivent ces exemples.
const maintenant = Date.now();
const iso = (decalageJours) => new Date(maintenant + decalageJours * 86400e3).toISOString();

const ME = {
  success: true,
  authLevel: 'full',            // « first » = premier facteur seulement (voir ME_PREMIER_FACTEUR)
  accessActive: true,
  liveAllowed: false,
  studentId: 'etu-test-0001',
  student: { firstName: 'Prénom-test', lastName: 'Nom-test', email: 'test@example.invalid', phone: '', address: '' },
  months: [{ status: 'active', startsAt: iso(0), endsAt: iso(29) }],
  contract: {},
  providers: {},
  certificates: [],
  steps: {},
};

// Session « premier facteur » : le service ne renvoie PAS de profil (subscriptions_api, FACTORY_2FA actif).
const ME_PREMIER_FACTEUR = {
  success: true,
  authLevel: 'first',
  secondFactor: { enabled: true, required: true, enrolled: false, methods: [] },
  session: { expiresAt: iso(1) },
};

// Plan de cours FICTIF : 2 leçons, 3 chapitres ; chapitre 1.1 = un point à choix + un point ouvert.
const PLAN = [
  { lecon: 1, titre: 'Test lesson one', sousTitre: 'Leçon test un', segments: [
    { id: '1.1', titre: 'Chapitre test 1.1', texteEleve: '- **R** : Résumé fictif du chapitre un.', points: [
      { id: '1.1-P1', type: 'choix', question: 'Question à choix fictive ?', choix: [{ id: 'A', texte: 'Réponse A' }, { id: 'B', texte: 'Réponse B' }] },
      { id: '1.1-P2', type: 'libre', question: 'Question ouverte fictive ?', choix: [] }] },
    { id: '1.2', titre: 'Chapitre test 1.2', texteEleve: '- **R** : Résumé fictif du chapitre deux.', points: [
      { id: '1.2-P1', type: 'libre', question: 'Autre question ouverte fictive ?', choix: [] }] } ] },
  { lecon: 2, titre: 'Test lesson two', sousTitre: 'Leçon test deux', segments: [
    { id: '2.1', titre: 'Chapitre test 2.1', texteEleve: '- **R** : Résumé fictif du chapitre trois.', points: [] }] },
];
const OUTLINE = { success: true, mode: 'live', lecons: PLAN };

// Codes de refus tels que le RELAIS les transmet au navigateur (factory-course.js, CODES_ROBOT) : [code, statut HTTP].
const REFUS = {
  second_factor_needed: 403, month_not_active: 403, session_invalid: 401, not_member: 403, unavailable: 502,
};
// Verrou « professeur réel réservé » (Analyzor academy.py, code `professeur_reel_reserve`) tel que le RELAIS le transmet depuis sites-internet#490 :
// `live_reserved` (403). Avant #490 le Worker ne le reconnaissait pas (l'élève voyait « ne répond pas »).
const REFUS_PROFESSEUR_RESERVE = { code: 'live_reserved', statut: 403 };

module.exports = { ME, ME_PREMIER_FACTEUR, PLAN, OUTLINE, REFUS, REFUS_PROFESSEUR_RESERVE };
