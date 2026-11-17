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

### Google sign-in with Supabase

The frontend and backend default to IDEA-ONE's Supabase project using its public
publishable key. To use a different project, configure the URL and publishable key
in both services using the variables in their respective .env.example files.
On Vercel, point VITE_API_URL at the Render backend's /api URL.

Enable Google in Supabase and set the Site URL to your production frontend.
Allow http://localhost:5173 in Supabase Redirect URLs for local testing.
Store the Google client secret in the Supabase Google provider configuration.

Existing records retain their original ownership. For a Firebase-to-Supabase
move, an administrator must verify the account mapping before updating MongoDB
userId values to the corresponding Supabase user IDs. Legacy records without
an owner also require explicit assignment.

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
