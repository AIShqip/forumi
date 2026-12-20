# Forumi i Shqiptarëve — Backend

Shërbyes Node.js/Express për forumin e komunitetit shqiptar.

## Kërkesat
- Node.js 20+
- PostgreSQL 14+

## Instalimi

1. Instaloni varësitë:
   ```bash
   npm install
   ```

2. Kopjoni `.env.example` në `.env` dhe plotësoni vlerat:
   ```bash
   cp .env.example .env
   ```

3. Gjeneroni çelësin e enkriptimit (32 bajt):
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Vendoseni vlerën në `ENCRYPTION_KEY` brenda `.env`.

4. Krijoni bazën e të dhënave dhe përdoruesin Postgres:
   ```sql
   CREATE DATABASE forumi_shqiptar;
   CREATE USER forum_user WITH PASSWORD 'fjalëkalimi_yt';
   GRANT ALL PRIVILEGES ON DATABASE forumi_shqiptar TO forum_user;
   ```

5. Ekzekutoni migrimin (krijon tabelat dhe kategoritë fillestare):
   ```bash
   npm run migrate
   ```

6. Nisni shërbyesin:
   ```bash
   npm run dev
   ```

## Siguria / Enkriptimi
- Fushat e ndjeshme (emri i shfaqur, titulli dhe përmbajtja e temave/postimeve, email-i) ruhen të enkriptuara me **AES-256-GCM** në nivel aplikacioni.
- Email-i përdoret për kërkim përmes **hash-it HMAC-SHA256** (pa ruajtur vlerën në tekst të thjeshtë si indeks unik).
- Fjalëkalimet ruhen me **bcrypt** (12 raunde).
- Autentifikimi me **JWT** me skadim të konfigurueshëm.
- Rate limiting dhe `helmet` për mbrojtje bazë.

## Rolet
- `user`: krijim i temave, përgjigjeve dhe votave.
- `admin`: të gjitha e drejta e `user` + menaxhim i përdoruesve (aktivizim/çaktivizim, role) dhe moderim i temave (fiksim, bllokim, fshirje).

Për të krijuar adminin e parë, pas regjistrimit ekzekutoni:
```sql
UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'admin') WHERE id = <id>;
```

## API-në kryesore
| Metoda | Rruga | Përshkrimi |
|---|---|---|
| POST | /api/auth/register | Regjistrim |
| POST | /api/auth/login | Hyrje (kthen JWT) |
| GET | /api/auth/me | Profili aktual |
| GET | /api/auth/users | (admin) Lista e përdoruesve |
| PATCH | /api/auth/users/:id/status | (admin) Aktivizim/çaktivizim |
| PATCH | /api/auth/users/:id/role | (admin) Ndryshim roli |
| GET | /api/forum/categories | Kategoritë |
| GET | /api/forum/topics | Lista e temave |
| GET | /api/forum/topics/:id | Tema + përgjigje |
| POST | /api/forum/topics | Tema e re |
| POST | /api/forum/topics/:id/replies | Përgjigje |
| POST | /api/forum/topics/:id/vote | Votim |
| PATCH | /api/forum/topics/:id/flags | (admin) Fiksim/bllokim |
| DELETE | /api/forum/topics/:id | (admin) Fshirje |