# NoteIQ

NoteIQ is a full-stack study app that turns uploaded notes into practice tests. Students can register, verify their email, upload a document, generate SCQ/MCQ/NAT questions, attempt a test once, and review graded results with explanations.

## Stack

- Frontend: React, Vite, Tailwind CSS, React Router, Axios
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Multer, Zod
- Email: Brevo HTTPS API (SMTP fallback)
- AI: Groq, Mistral, OpenAI-compatible, Anthropic, or Ollama

## Project structure

```text
client/   React app
server/   Express API
```

```text
server/
  config/        environment and app config
  controllers/   request handlers
  middleware/    auth, validation, uploads, errors, rate limits
  models/        MongoDB models
  routes/        API routes
  services/      AI, document parsing, email, evaluation
  utils/         shared helpers
  validators/    request schemas
```

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and fill in real values.

3. Start the app:

```bash
npm run dev
```

- Client: `http://localhost:5173`
- API: `http://localhost:5000`

## Required environment variables

Backend (`.env`):

- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `EMAIL_PROVIDER` (`brevo` or `smtp`)
- `BREVO_API_KEY` when using Brevo
- `SMTP_FROM` (a verified sender in Brevo)
- `AI_PROVIDER`
- `AI_API_KEY`
- `CLIENT_URL` (frontend URL)
- `SERVER_URL` (backend URL)

Frontend (`client/.env` for local, Vercel env for deploy):

- `VITE_API_URL` (example: `https://your-backend.onrender.com/api`)

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Deploy (Vercel frontend + Render backend)

### Backend on Render

1. Create a **Web Service** from this repo.
2. Root directory: repo root (or `server` if you deploy only backend).
3. Build command: `npm install`
4. Start command: `npm run start --workspace server` (or `npm run start` from repo root)
5. Set environment variables:
   - `NODE_ENV=production`
   - `TRUST_PROXY=true`
   - `MONGODB_URI`
   - `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`
   - `EMAIL_PROVIDER=brevo`
   - `BREVO_API_KEY`
   - `SMTP_FROM`
   - `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `SERVER_URL=https://<your-render-service>.onrender.com`

Use Brevo HTTPS API for email on Render free (SMTP ports are blocked).

### Frontend on Vercel

1. Import the same repo in Vercel.
2. Set **Root Directory** to `client`.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`

`client/vercel.json` is included so refresh/deep links work on Vercel.

### Important

- `CLIENT_URL` must match your Vercel URL exactly (used for CORS/origin checks and email links).
- Cookies are configured for cross-site use in production (`SameSite=None; Secure`), so frontend and backend must both be HTTPS.

## Scripts

```bash
npm run dev      # run client + server
npm run build    # build frontend
npm run start    # start backend
npm test         # run backend tests
```

## Tests

```bash
npm test
```

On Windows, if MongoDB Memory Server needs more startup time:

```powershell
$env:MONGOMS_STARTUP_TIMEOUT='60000'; npm test
```
