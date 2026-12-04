# Powerdot

Disponibilité des bornes de recharge rapide Powerdot. Intégration cloud : une connexion internet est nécessaire.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le magasin d'intégrations externes.
2. Cherchez **Powerdot** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Renseignez l'**URL de l'API** du service d'état Powerdot et les **identifiants des bornes** à suivre (séparés par des virgules), puis enregistrez. **Tester la connexion** les vérifie. Un appareil par borne est créé : ajoutez-les depuis l'onglet Découverte. Chacun expose les connecteurs libres et les connecteurs en service.

**Important :** aucune API publique Powerdot n'a pu être vérifiée à l'écriture de cette intégration. Le pilote (`src/powerdot.js`) attend que `GET <URL de l'API>/stations/<id>` réponde en JSON avec une liste `connectors` dont chaque élément porte un `status`. Adaptez-le si le vrai service diffère.

## Scènes et tableaux de bord

- **Déclencheurs** : _Une borne a un connecteur libre_ et _Une borne est complète_, avec filtre facultatif par borne ; variables : nom de la borne, connecteurs libres, connecteurs en service.
- **Action** : _Rafraîchir les bornes_, qui renvoie le nombre de bornes lues, les connecteurs libres et les échecs.
- **Widget** : _Bornes Powerdot_, les connecteurs libres de chaque borne suivie.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-powerdot/issues).
