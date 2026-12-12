# VYBE — Windows Local Setup & Operations Guide

## 1. Prerequisites
- **Windows 10 / 11**
- **Node.js `>= 20`** & npm
- **PostgreSQL 19** (`postgresql-x64-19` Windows service on port `5432`)

## 2. Verify PostgreSQL Service & Database
Open an elevated **Administrator PowerShell** only if the service is stopped:
```powershell
# Check PostgreSQL service status
sc.exe query postgresql-x64-19

# Start PostgreSQL if STOPPED (requires Administrator PowerShell)
net start postgresql-x64-19

# Verify port 5432 is listening
netstat -ano | findstr :5432
```

Ensure database `vybe` exists in PostgreSQL (replace `<YOUR_POSTGRES_PASSWORD>` locally; never commit secrets):
```powershell
psql -h 127.0.0.1 -p 5432 -U postgres -c "CREATE DATABASE vybe;"
```

## 3. Environment Variables
Configure `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:<YOUR_POSTGRES_PASSWORD>@127.0.0.1:5432/vybe?schema=public"
TEST_DATABASE_URL="postgresql://postgres:<YOUR_POSTGRES_PASSWORD>@127.0.0.1:5432/vybe_test?schema=public"
PORT=4000
NODE_ENV="development"
JWT_SECRET="replace-with-a-secure-random-jwt-secret-min-32-chars"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173,http://127.0.0.1:5173"
```

Configure `frontend/.env`:
```env
VITE_API_URL="http://127.0.0.1:4000/api"
```

## 4. Install Dependencies, Migrate & Seed
```powershell
npm.cmd --prefix backend install
npm.cmd --prefix frontend install

# Generate Prisma client, verify migrations, and deploy without resetting data
cd backend
npx.cmd prisma generate
npx.cmd prisma migrate status
npx.cmd prisma migrate deploy
npm.cmd run prisma:seed
cd ..
```

## 5. Start VYBE Locally
Run the unified PowerShell startup script:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-dev.ps1
```
Or launch in two terminals:
```powershell
# Terminal 1: Backend API on http://127.0.0.1:4000
npm.cmd --prefix backend run dev

# Terminal 2: Frontend Vite app on http://localhost:5173
npm.cmd --prefix frontend run dev
```

## 6. Verification URLs & Development Accounts
- **Frontend**: `http://localhost:5173`
- **Admin Control Center**: `http://localhost:5173/admin/control-center`
- **API Root**: `http://127.0.0.1:4000/`
- **API Health**: `http://127.0.0.1:4000/api/health`
- **Database Health**: `http://127.0.0.1:4000/api/health/database`
- **Dev Admin**: `admin@vybe.com` / `VybeAdmin2026!`
- **Dev User**: `user@vybe.com` / `VybeUser2026!`
