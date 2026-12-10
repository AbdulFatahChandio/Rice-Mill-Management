# Rice Mill Management System

Rice Mill Management System is a web app for managing rice-mill operations and reports.
It uses React with Vite, Node.js with Express, and MySQL 8, with a single administrator login.
Default login: username `admin`, password `admin123`.

## Option A — Run with Docker (recommended)

### Prerequisite

- Docker Desktop with Docker Compose

### Start

Run from the project root:

```powershell
docker compose up --build
```

Open these endpoints after the services start:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:5000](http://localhost:5000)
- MySQL: `localhost:3307`

Sign in with `admin` / `admin123`.

### Stop and reset

Stop containers and keep the database volume:

```powershell
docker compose down
```

Remove the database volume as well (the sample schema and data are imported again on the next start):

```powershell
docker compose down -v
```

## Option B — Run manually without Docker

### Prerequisites

- Node.js 18 or newer and npm
- MySQL 8 running locally
- MySQL command-line client, or phpMyAdmin

### Step 1: Create and initialize the database

Create a database named `rice_mill`. The schema file also creates it if it does not exist.

**phpMyAdmin:** Open phpMyAdmin, create/select the `rice_mill` database, then use its **Import** tab to import `db/schema.sql`. Import `db/seed.sql` into the same database afterward.

**Command line:** From the project root, create the database and import both SQL files in order:

```sh
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS rice_mill;"
mysql -u root -p rice_mill < db/schema.sql
mysql -u root -p rice_mill < db/seed.sql
```

Enter your local MySQL password when prompted.

### Step 2: Start the backend

Open a terminal in the project root and run:

```sh
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and set your local MySQL username/password and a private JWT secret. For a typical local MySQL installation, use `DB_HOST=localhost`, `DB_PORT=3306`, and `DB_NAME=rice_mill`; set `DB_USER` and `DB_PASSWORD` to your MySQL credentials. Keep `PORT=5000` unless you need another free port.

Start the API:

```sh
npm run dev
```

### Step 3: Start the frontend

Open a **second terminal** in the project root and run:

```sh
cd client
npm install
```

Copy `client/.env.example` to `client/.env`. Set `VITE_API_URL=http://localhost:5000` (or the backend URL if you changed its port), then start Vite:

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and sign in with `admin` / `admin123`. The backend and frontend must remain running in their separate terminals.

## Folder structure

```text
db/                   MySQL schema and sample seed data
server/               Express API, database access, and backend environment example
client/               React/Vite web app and frontend environment example
docker-compose.yml    Docker configuration for MySQL, API, and frontend
```

## Environment variables

Copy the relevant `.env.example` file to `.env` for manual runs. The Docker Compose service settings are configured in `docker-compose.yml`.

| Variable | Where used | Example value |
| --- | --- | --- |
| `DB_HOST` | Backend MySQL connection | `localhost` (manual) / `mysql` (Docker network) |
| `DB_PORT` | Backend MySQL connection | `3306` |
| `DB_USER` | Backend MySQL connection | `root` |
| `DB_PASSWORD` | Backend MySQL connection | `your_mysql_password` |
| `DB_NAME` | Backend MySQL connection | `rice_mill` |
| `JWT_SECRET` | Backend token signing | `replace_with_a_private_random_secret` |
| `PORT` | Backend HTTP listener | `5000` |
| `VITE_API_URL` | Frontend API requests | `http://localhost:5000` |
| `MYSQL_ROOT_PASSWORD` | MySQL container, set in Compose | `root123` (Compose default) |
| `MYSQL_DATABASE` | MySQL container, set in Compose | `rice_mill` |

## Troubleshooting

- **Port `5173`, `5000`, or `3307` is already in use:** Find the process listening on the port (on Windows, run `netstat -ano | findstr :5173`, replacing the port as needed), then stop it with `taskkill /PID <PID> /F` using the PID from the last column, or choose another port. For a manual run, Vite accepts `npm run dev -- --port 5174`; set backend `PORT` and frontend `VITE_API_URL` to match any backend port change. For Docker, change the host side of the relevant Compose mapping (for example, `5174:5173`). If changing the backend host port, also update `VITE_API_URL` in `docker-compose.yml`; rebuild/restart with `docker compose up --build`.
- **MySQL connection refused or access denied:** Confirm the local MySQL 8 service is running, then verify `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` in `server/.env`. For Docker, check that the MySQL service is healthy.
- **Frontend loads but shows no data:** Confirm the backend is running at `http://localhost:5000` and `VITE_API_URL` in `client/.env` points to that backend. Restart the Vite server after changing the env file.
- **Docker changes are not showing:** Rebuild and start the services with `docker compose up --build`.