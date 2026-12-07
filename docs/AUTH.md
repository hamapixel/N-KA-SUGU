# P02 — Authentification locale

- Client et commerçant : inscription par téléphone malien, mot de passe robuste, profil et changement du mot de passe. Le numéro sert d'identifiant mais **n'est pas vérifié** ; aucune preuve de possession du numéro.
- Commerçant : rôle choisi à l'inscription, sans validation de boutique ni privilège commercial avant P03.
- Superadmin : /administration, mot de passe + TOTP obligatoire. Aucun superadmin créé automatiquement.
- Créer un compte d'administration depuis un terminal privé : docker compose exec backend python manage.py provision_admin
- Ajouter la clé affichée dans une application TOTP. Ne jamais partager la clé. Les codes utilisés sont rejetés.
- Les sessions sont stockées en base ; cookie HttpOnly ; jeton CSRF ; expiration de 24 h pour le public et 1 h pour le superadmin. Les espaces utilisent le même cookie : se connecter à un autre compte remplace la session, utiliser un autre profil de navigateur pour tester simultanément.
- Limites en base : 8 tentatives par numéro et 100 par IP/15 min, par action. Le proxy local partage son IP ; configurer le proxy de confiance et le contrôle des abus avant production.
- Nettoyage périodique à configurer : python manage.py prune_auth_attempts ; python manage.py clearsessions.
- Aucune récupération de mot de passe par SMS/e-mail sans fournisseur et preuve de possession. Pas de réinitialisation publique ni de récupération TOTP en libre-service dans ce lot.
- Interdire l'ouverture publique des inscriptions avant la vérification du téléphone, le mécanisme de récupération, le durcissement HTTPS, la protection anti-abus et les tests de sécurité de production.
- Les secrets TOTP sont chiffrés avec une clé dérivée de DJANGO_SECRET_KEY ; une rotation de cette clé requiert un plan de ré-enrôlement.
- API administrative : vérifier explicitement le rôle et le marqueur MFA à chaque endpoint, ne pas se fier au seul état connecté. Aucun tableau de bord métier admin en P02.
