# Rice Mill Management System

## Prerequisites

- Docker Desktop with Docker Compose

## Run

From the project root, start the database, API, and web app:

```powershell
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173) and sign in with:

- Username: `admin`
- Password: `admin123`

The API is available at [http://localhost:5000](http://localhost:5000). MySQL is exposed on port `3307`.

## Stop and reset

Stop the containers while retaining database data:

```powershell
docker compose down
```

To also delete the database volume and reinitialize the sample data on the next start:

```powershell
docker compose down -v
```