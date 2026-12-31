# agenda_app

Application web installable (PWA) pour suivre son agenda à la semaine sur téléphone, même hors ligne.

- App en ligne : https://yacine64.github.io/agenda_app/
- Ce dépôt ne contient que le code. Les événements sont dans `events.json`, dans le dépôt **privé** `agenda_data`.
- L'app lit et écrit ce fichier avec un jeton GitHub limité à `agenda_data` (Contents : lecture et écriture), gardé seulement sur le téléphone.
- Aucune étape de build : GitHub Pages sert la branche `main` telle quelle. Si la liste des fichiers change, modifier `C` et `F` dans `sw.js`.
- Police Figtree, licence SIL Open Font 1.1.

Ne jamais mettre d'événement ni de jeton dans ce dépôt.
