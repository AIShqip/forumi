# Forumi i Shqiptarëve

Forum për komunitetin shqiptar — shkëmbim ideash për projekte që rrisin produktivitetin e anëtarëve dhe përmirësojnë marrëdhëniet mes shqiptarëve.

## Teknologjitë
- **Frontend:** Angular 18 (standalone components, lazy loading)
- **Backend:** Node.js + Express
- **Baza e të dhënave:** PostgreSQL
- **Siguria:** enkriptim AES-256-GCM i të dhënave, bcrypt për fjalëkalimet, JWT për autentifikimin

## Strukturës
```
├── forum-backend/    # API Express + Postgres (shiko README-n për detajet)
└── forum-frontend/   # Aplikacioni Angular
```

## Funksionalitetet
- Regjistrim dhe hyrje me JWT
- Tema dhe përgjigje të enkriptuara në bazë të dhënash
- Kategoritë: Produktiviteti, Projekte të dobishme, Marrëdhëniet, Arsimi
- Votim i temave
- **Rolet:**
  - `user`: krijim temash, përgjigje, vota
  - `admin`: moderim (fiksim/bllokim/fshirje temash) + menaxhim i përdoruesve

## Si të nisni

### 1. Backend
Shiko udhëzimet e plota në `forum-backend/README.md`. shkurt:
```bash
cd forum-backend
npm install
cp .env.example .env   # plotëso vlerat, gjenero ENCRYPTION_KEY
npm run migrate        # kërkon Postgres të konfiguruar
npm run dev
```

### 2. Frontend
```bash
cd forum-frontend
npm start              # http://localhost:4200
```

## Krijimi i adminit të parë
Regjistrohuni nga aplikacioni, pastaj në Postgres:
```sql
UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'admin') WHERE id = <id>;
```