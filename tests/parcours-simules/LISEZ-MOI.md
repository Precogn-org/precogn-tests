# Parcours simulés : créer une organisation, retirer un membre
`~/ledger_api/venv/bin/python tests/parcours-simules/parcours.py`

Code de sortie 0 seulement si les 14 points sont vrais. Un résultat vert veut dire **simulé**, jamais « vérifié en vrai » : les services et la Bibliothèque sont les vrais, Google et Stripe sont faux. Ni les écrans ni la version en ligne ne sont testés.

- `SUBS`, `ANA`, `LEDG`, `BIB` : dossiers des dépôts (par défaut, ceux du serveur). Le script copie le **commit en place** avec git : ni `.env`, ni base, ni donnée, et rien n'est écrit dans ces dossiers.
- Ports 18800, 18880 et 18882 : une seule exécution à la fois.
- Le dossier temporaire est effacé à la fin, même en échec ; la fin des journaux est alors affichée.
