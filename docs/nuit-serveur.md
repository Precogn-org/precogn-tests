🤖 Wolli proudly powered by Claude Code

# Passage de nuit sur le serveur (Redmine : n° 584 ? à confirmer par V00)

**Pourquoi.** Le passage « nocturne » de GitHub a échoué 11 jours de suite (12 → 22/12) ; son alerte était une issue GitHub (n° 56) que personne n'a lue ; il partait entre 08:00 et 21:48 au lieu de 02:17 UTC.

**Responsable : C01 · Infrastructure.** Le watchdog lit le fichier « etat » du dossier d'état du passage de nuit (sur le serveur, hors dépôt) : un résultat rouge ou instable est une panne grave, écrite dans A-TRAITER.md avec la première erreur et envoyée à V00 le matin même (V00 répartit à la session de la zone). Ni e-mail, ni issue.

## Installation (une fois, sans root, par larose75 ou sur son ordre)
Fichier d'unité utilisateur `nuit-precogn-tests.service` (dossier des unités systemd de l'utilisateur du serveur) :
```
[Unit]
Description=Passage de nuit Playwright (precogn-tests)
[Service]
Type=oneshot
ExecStart=/bin/bash <dossier du dépôt precogn-tests>/scripts/nuit-serveur.sh
Nice=15
TimeoutStartSec=3000
```
Fichier d'unité utilisateur `nuit-precogn-tests.timer` (même dossier) :
```
[Unit]
Description=Passage de nuit Playwright, 03:20 UTC (après la remise à zéro de 03:00)
[Timer]
OnCalendar=*-*-* 03:20:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
```
Activation : `systemctl --user daemon-reload && systemctl --user enable --now nuit-precogn-tests.timer`.
Retour arrière : `systemctl --user disable --now nuit-precogn-tests.timer`.
Premier essai à la main : `bash scripts/nuit-serveur.sh` depuis le dossier du dépôt (compter 20 à 40 minutes).

## Ce qui sort
`etat` (vert | instable | rouge) · `premiere-erreur.txt` (une ligne, adresses et longues chaînes masquées) · `resume.json` (compteurs).
Un test qui ne réussit qu'au second essai est **instable**, jamais vert.
