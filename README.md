# LiveScore

A live scoreboard for cricket, kabaddi, and football tournaments. This repository is prepared for a single-project Vercel deployment: Vite serves the site and a Vercel Function serves the Express API.

## What you need

- Node.js 22.12 or newer
- A MongoDB database reachable from Vercel (MongoDB Atlas works)
- A GitHub account and a Vercel account

Live match data refreshes automatically every five seconds. This keeps updates working across serverless function instances without requiring a separate realtime service.

## Deploy from GitHub to Vercel

1. Extract this ZIP and push the `live-score-main` folder contents to a GitHub repository. Keep `backend/.env` out of Git; the included `.gitignore` excludes it.
2. In Vercel, import that GitHub repository. Use the repository root as the Root Directory. The included `vercel.json` sets the build command, output folder, API function, and single-page-app routing.
3. Add these environment variables in Vercel Project Settings → Environment Variables, for Production and Preview as needed:

   - `MONGO_URI`: your MongoDB connection string
   - `JWT_ACCESS_SECRET`: a long, random secret
   - `JWT_REFRESH_SECRET`: a different long, random secret

   Generate each JWT secret on your own computer with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and run it twice. Do not put these values in GitHub or in this README.

4. Deploy. Vercel runs the configured install and build commands, publishes `frontend/dist`, and serves the API from `api/[...path].js`. The install command skips downloading a MongoDB binary used only by the optional test suite.

`VITE_API_URL` is optional. Leave it unset for this deployment so the browser uses the same Vercel domain for the site and `/api` requests.

## Create the first admin

The application intentionally has no public admin signup. Create the first admin once using the same MongoDB database configured in Vercel:

1. In the extracted project folder, run these commands in PowerShell to install the app without downloading the test database binary:

   ```powershell
   $env:MONGOMS_DISABLE_POSTINSTALL = "1"
   npm ci
   Remove-Item Env:MONGOMS_DISABLE_POSTINSTALL
   ```
2. Copy `backend/.env.example` to `backend/.env` and edit it. Set `MONGO_URI` to the database connection string, set two different JWT secrets, and choose a unique `ADMIN_PASSWORD`. Do not leave the example placeholders in place.
3. Run `npm run seed` from the project root. Keep the admin email and password somewhere safe; they are used to sign in to the deployed app.

The seed script refuses to run without `MONGO_URI` and `ADMIN_PASSWORD`; it does not create an account with a built-in default password. The `.env` file is ignored by Git.

## Run locally

From the project root, install dependencies once:

```powershell
npm ci
```

Copy `backend/.env.example` to `backend/.env`, then set the MongoDB URI and distinct JWT secrets. Start the backend in one terminal:

```powershell
npm run dev:backend
```

Start the frontend in a second terminal:

```powershell
npm run dev:frontend
```

Open `http://localhost:5173`.

## Environment variables

Required by the deployed API:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Signs short-lived access tokens |
| `JWT_REFRESH_SECRET` | Signs refresh tokens; keep it different from the access secret |

Used when seeding the first admin: `ADMIN_PASSWORD` (required), `ADMIN_EMAIL` (defaults to `admin@livescore.local`), and `ADMIN_NAME` (defaults to `Admin`). `PORT` defaults to `5000` for local backend development. `CLIENT_URL` defaults to `http://localhost:5173`; it is not needed for the same-origin Vercel deployment. Token lifetimes default to 15 minutes and 7 days.

## Project layout

- `frontend/`: React and Vite user interface
- `backend/`: Express API, MongoDB models, and admin seed script
- `api/`: Vercel serverless API entry point
- `vercel.json`: Vercel build and SPA route configuration
