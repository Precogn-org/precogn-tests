#!/usr/bin/env bash
# Passage de nuit de Playwright, lancé PAR LE SERVEUR (et non par GitHub, dont les passages « nocturnes » partaient entre 08:00 et 21:48).
# Prévu à 03:20 UTC, après la remise à zéro des démos de 03:00. Résultat dans ~/.local/state/nuit-precogn-tests/ (etat, premiere-erreur.txt,
# resume.json) ; le watchdog lit « etat » : vert attendu, rouge ou instable = panne GRAVE, responsable C01, message à V00 le matin même.
# Même réglage que l'ancien passage de nuit (démos réelles, retries 1 : un test réussi au 2e essai est marqué « instable »).
# Un seul test lourd à la fois sur le serveur (tests-lourds.sh). Aucune clé lue ; aucune écriture hors du dossier d'état et de rapport-html/.
set -uo pipefail
REPO="${PRECOGN_TESTS_DIR:-$HOME/projects/precogn-tests}"
ETAT="${NUIT_ETAT_DIR:-$HOME/.local/state/nuit-precogn-tests}"
cd "$REPO" || { echo "dossier absent : $REPO" >&2; exit 2; }
mkdir -p "$ETAT"
rm -f rapport.json
[ -d node_modules ] || npm ci --no-audit --no-fund >"$ETAT/npm.log" 2>&1
export CI=1 DEMOS_REELLES=1
LOURD="$HOME/outils/tests-lourds.sh"; [ -x "$LOURD" ] || LOURD=""
${LOURD:+bash "$LOURD"} npx playwright test >"$ETAT/derniere-sortie.log" 2>&1
CODE=$?
if [ -f rapport.json ]; then
  node scripts/resumer-rapport.js rapport.json "$ETAT"
else
  printf 'rouge\n' >"$ETAT/etat"; printf 'le passage de nuit n a pas pu se lancer (code %s, aucun rapport) : voir derniere-sortie.log\n' "$CODE" >"$ETAT/premiere-erreur.txt"
fi
exit 0
