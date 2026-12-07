# P04 — Demandes de marchandises
- Les clients connectés publient une demande (article, catégorie, quantité entière, unité, ville, quartier facultatif, précisions). L'accueil prépare le formulaire, sans publication automatique.
- La demande expire automatiquement après 7 jours ; seul son auteur peut la terminer ou l'annuler. Historique privé, pagination et filtres.
- Les commerçants ayant une boutique approuvée consultent les demandes ouvertes des catégories sélectionnées dans leur dossier. Une suspension retire l'accès lors de la requête suivante. Le filtrage géographique est facultatif (ville saisie manuellement), pas de GPS.
- Les demandes sont lues à la consultation ou à l'actualisation, pas de push ni de notification en temps réel. Aucun numéro ou nom de client n'est transmis par l'API. Les textes libres peuvent contenir des données personnelles saisies volontairement : avertissement dans le formulaire, modération nécessaire avant production.
- Maximum 30 demandes ouvertes et 20 créations par compte/15 minutes, détection de doublons ouverts, contrôle CSRF et autorisations serveur.
- Les offres, prix, comparaison et négociation arrivent en P05 ; messagerie et notifications en P06, photo/vocal en P07. Aucun paiement dans P04.
- Avant production : vérification téléphone, modération des contenus et gestion du signalement, limitation des abus côté proxy, politique de conservation et suppression des demandes, HTTPS.
