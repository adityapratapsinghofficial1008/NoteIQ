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

- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `EMAIL_PROVIDER` (`brevo` or `smtp`)
- `BREVO_API_KEY` when using Brevo
- `SMTP_FROM` (a verified sender in Brevo)
- `AI_PROVIDER`
- `AI_API_KEY`
- `CLIENT_URL`
- `SERVER_URL`

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Production notes

- Keep all secrets in backend environment variables only.
- Set `NODE_ENV=production`.
- Use public HTTPS values for `CLIENT_URL` and `SERVER_URL`.
- Set `TRUST_PROXY=true` when running behind a reverse proxy (Render, etc.).
- For Render free, use `EMAIL_PROVIDER=brevo` (HTTPS). Render free blocks outbound SMTP ports.
- The backend serves `client/dist` when a frontend build is present.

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
