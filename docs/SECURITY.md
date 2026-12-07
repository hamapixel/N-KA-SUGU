# Sécurité P01

- Dépôt public : jamais de secrets, données clients ou fichiers réels.
- Les secrets sont requis via .env ignoré par Git. DEBUG désactivé par défaut.
- La base et l'API ne sont pas publiées sur l'hôte. L'interface locale est liée à 127.0.0.1.
- API protégée par défaut ; seuls les endpoints de santé sont publics, sans informations sensibles.
- P02 : identité téléphone, authentification, sessions, limitation des tentatives, contrôle des permissions et tests d'accès.
- Avant production : HTTPS, cookies Secure, HSTS après validation, CSP, proxy de confiance, sauvegardes testées, images durcies, dépendances verrouillées et auditées. Ne jamais déployer le serveur Vite de développement en production.
- Les fichiers photo/audio feront l'objet de contrôles de taille, type réel, stockage privé et modération.
