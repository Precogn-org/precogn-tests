# Parcours simulés : créer une organisation, retirer un membre
`~/ledger_api/venv/bin/python tests/parcours-simules/parcours.py`

Code de sortie 0 seulement si les 14 points sont vrais. Un résultat vert veut dire **simulé**, jamais « vérifié en vrai » : les services et la Bibliothèque sont les vrais, Google et Stripe sont faux. Ni les écrans ni la version en ligne ne sont testés.

- `SUBS`, `ANA`, `LEDG`, `BIB` : dossiers des dépôts (par défaut, ceux du serveur). Le script copie le **commit en place** avec git : ni `.env`, ni base, ni donnée, et rien n'est écrit dans ces dossiers.
- Ports 18800, 18880 et 18882 : une seule exécution à la fois.
- Le dossier temporaire est effacé à la fin, même en échec ; la fin des journaux est alors affichée.

# Parcours simulé : une personne inconnue crée son organisation, sans compte Google
`~/ledger_api/venv/bin/python tests/parcours-simules/parcours.py sans-google.py`

47 points, dans un vrai navigateur (Playwright) : français sur téléphone, anglais sur ordinateur. Le Worker du site et les trois services sont les vrais. **L'envoi du courriel est faux** : il est composé par le vrai code puis déposé dans le dossier temporaire.

- En plus des dossiers ci-dessus : `SITE` (dépôt sites-internet), `CHROME` (navigateur, facultatif), `NODE_PATH` (où se trouve playwright-core), `CAPTURES` (dossier des images).
- `garde.py` interdit toute connexion hors des ports 18800-18899 : un essai ne peut pas atteindre les services en ligne.
- Vrai seulement avec subscriptions_api 235, ledger_api 144 et sites-internet 774.
