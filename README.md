# NutriVision AI 🌿

A **full-stack, AI-powered daily nutrition tracking system** built with Next.js, Node.js/Express, PostgreSQL, Redis, and Claude AI.

## 🚀 Features

- **Smart NLP Meal Parsing** — Describe meals in plain English (or Indian languages), Claude AI parses them with accurate nutritional data
- **Voice Input** — Speak your meals, Web Speech API transcribes and parses them
- **120+ Food Database** — Indian + International foods with complete macro data
- **Real-time Dashboard** — Health Score, Calorie tracking, Water intake, Streak, BMI — all live via WebSockets
- **Interactive Analytics** — 5 Recharts visualizations: caloric trend, macros over time, meal frequency, water, and health score
- **AI Assistant** — Multi-turn Claude chat with full meal context, quick prompts
- **Profile & Goals** — Mifflin-St Jeor TDEE calculator, Protein/Carbs/Fat/Water/Fiber goals
- **Onboarding Wizard** — 3-step setup on first visit
- **Toast Notifications** — Real-time feedback for every action
- **Mobile Responsive** — Bottom tab bar on mobile screens

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React, TailwindCSS, Recharts |
| Backend | Node.js, Express.js, Socket.io |
| Database | PostgreSQL (via Prisma ORM) |
| Cache | Redis |
| AI | Claude API (Anthropic) + local NLP fallback |
| Auth | JWT |
| Deployment | Docker Compose |

## 📦 Quick Start

### Prerequisites
- Docker Desktop installed and running
- (Optional) Anthropic Claude API Key for full AI features

### Run with Docker

```bash
git clone https://github.com/Dhanvanth-123/Nutrivision.git
cd Nutrivision
docker-compose up -d --build
```

Then seed the food database:
```bash
docker-compose exec backend node src/seed.js
```

Open **http://localhost:3000** 🎉

### Environment Variables (optional — Claude AI)

Create a `.env` file in the project root:
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Then rebuild: `docker-compose up -d --build`

Without the API key, the app uses an intelligent local NLP fallback — all features still work.

## 🗂️ Project Structure

```
health-ai/
├── frontend/          # Next.js app
│   ├── src/
│   │   ├── app/           # Page layouts
│   │   ├── components/    # React components
│   │   ├── context/       # Global state (Auth, Data)
│   │   └── data/
│   │       └── foods.json # 120+ food database
├── backend/           # Express.js API
│   ├── src/
│   │   ├── routes/        # API routes (auth, meals, ai, analytics, water)
│   │   └── middleware/    # JWT auth
│   └── prisma/
│       └── schema.prisma  # DB schema
├── ml-service/        # Python FastAPI (AI extensions)
└── docker-compose.yml
```

## 📱 Screenshots

### Dashboard
5 stat cards (Health Score, Calories, Water, Streak, BMI) + Macro bars + AI Insight

### Log Meal
NLP parser + Voice input + 120-food typeahead + nutrition preview

### Analytics
5 Recharts graphs + CSV export

### AI Chat
Claude-powered multi-turn nutritional assistant

## 📜 License

MIT — built for daily health tracking.
