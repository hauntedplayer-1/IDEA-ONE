# Idea-One 🧠

> A modular student productivity platform built on the MERN stack.

## Vision

Idea-One is built around three future-ready engines:

| Engine | Status | Description |
|---|---|---|
| **Study Environment** | ✅ MVP | Focus timers, lo-fi music, Kanban, Spaced Repetition, AI chatbot, PDF viewer, mind maps, and more |
| **Campus Web** | 🔜 Planned | College portal — internal marks, attendance, GPA |
| **Unacademy** | 🔜 Planned | Senior-led live classes for juniors |

## Tech Stack

- **Frontend**: React (Vite) + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: MongoDB (Mongoose)
- **AI Chatbot**: Gemini (free, open-source integration)
- **Version Control**: Git

## Project Structure

```
idea-one/
├── backend/            # Express API server
│   ├── config/         # DB connection & config
│   ├── controllers/    # Route logic handlers
│   ├── middleware/     # Auth, error handling, etc.
│   ├── models/         # Mongoose schemas
│   ├── routes/         # API routers (per engine)
│   └── server.js       # Entry point
├── frontend/           # Vite + React app
│   └── src/
│       ├── components/ # Shared UI components
│       └── pages/      # Route-level page components
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites
- Node.js ≥ 18
- MongoDB Atlas account (or local MongoDB)

### Backend
```bash
cd backend
cp .env.example .env    # Fill in your MONGO_URI
npm install
npm run dev             # Starts on http://localhost:5000
```

For Render, set the service root directory to `backend`, use `npm install` as
the build command, and `npm start` as the start command. Configure `MONGO_URI`
and `NODE_ENV=production`; set `CORS_ORIGINS` to a comma-separated list of the
Vercel production URL plus any Vercel preview or custom domains.

### Firebase Google authentication

Create a Firebase project, enable Google under Authentication → Sign-in method,
and register the Vercel frontend as a web app. Add the generated `VITE_FIREBASE_*`
values to Vercel and `FIREBASE_SERVICE_ACCOUNT` to Render. The service-account
JSON must remain private and must never be committed to GitHub.

### Frontend
```bash
cd frontend
npm install
npm run dev             # Starts on http://localhost:5173
```

## API Namespace Plan

| Prefix | Engine |
|---|---|
| `/api/study` | Study Environment |
| `/api/campus` | Campus Web *(future)* |
| `/api/unacademy` | Unacademy *(future)* |

---

*Built with ❤️ using Antigravity AI*
