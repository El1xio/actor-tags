# Actor Tags – Tags d'acteurs

**URL du manifeste (Foundry VTT)** :
```text
https://github.com/El1xio/actor-tags/releases/latest/download/module.json
```

Module **Foundry VTT v14** qui permet de donner des tags aux acteurs et de les retrouver par la recherche de la barre latérale.

## Fonctionnalités

- **Icône de tag** sur chaque acteur de la barre latérale et en haut de sa fiche. Un clic ouvre une petite fenêtre pour ajouter ou retirer des tags, avec les tags existants en suggestion.
- **Recherche par tag** dans le champ de recherche des acteurs.
- **Bouton de filtre** à côté du champ de recherche : la liste de tous les tags, à cocher d'un clic.

## Recherche

| Saisie | Résultat |
| :--- | :--- |
| `gang` | Acteurs dont le nom ou un tag contient « gang » |
| `#gang` | Acteurs qui ont le tag « gang » |
| `#gang #mort` | Acteurs qui ont les deux tags |
| `marc #gang` | Acteurs nommés « marc » qui ont le tag « gang » |

Les accents et les majuscules sont ignorés. Si aucun tag ne correspond exactement à la saisie, une partie du tag suffit.

## Accès des joueurs

Par défaut, l'interface des tags est réservée au MJ. Le paramètre **Tags accessibles aux joueurs** l'ouvre aux joueurs : ils voient les tags des acteurs visibles pour eux et modifient ceux de leurs propres acteurs.

> Les tags sont enregistrés dans les données de l'acteur. Même avec l'interface masquée, un joueur peut les lire par la console du navigateur s'il a accès à l'acteur : n'y mettez pas de secrets.

## Compatibilité

- **Foundry VTT** : v14
- **Système** : aucun système requis. Testé avec Cyberpunk RED.
- **Langues** : français, anglais
