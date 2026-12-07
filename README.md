# N'KA SUGU

Mon marché, à portée de main.

## P01 — Démarrage local (Windows PowerShell)

```powershell
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(64)); print(secrets.token_urlsafe(32))"
notepad .env
```

Copier les deux valeurs générées dans DJANGO_SECRET_KEY et POSTGRES_PASSWORD, respectivement. Ne pas les partager.

```powershell
docker compose up -d --build
docker compose ps
docker compose exec backend python manage.py check
docker compose exec backend python manage.py makemigrations --check --dry-run
docker compose exec backend python manage.py test
docker compose exec frontend npm test
docker compose exec frontend npm run build
```

- Interface : http://127.0.0.1:8050
- Santé : http://127.0.0.1:8050/api/v1/health/ready/

P01 fournit la fondation, une interface de prévisualisation (aucune demande publiée), et les premiers tests. P02 introduira les comptes. Redis, Celery, PostGIS et les abonnements seront ajoutés seulement lorsque nécessaires.

Voir docs/UI.md et docs/SECURITY.md. Configuration locale uniquement, non destinée à la production.
