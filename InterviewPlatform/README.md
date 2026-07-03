# 🤖 InterviewAI - AI Mock Interview Prep Platform

InterviewAI is a state-of-the-art, full-stack application built to help candidates practice technical and behavioral interviews. Powered by **React, Express, MySQL, and Google Gemini AI**, it generates personalized questions, registers responses, evaluates answer accuracy, outlines candidate strengths/weaknesses, and suggests ideal responses.

---

## 🏗️ Project Architecture

```
interview-ai/
├── database.sql            # MySQL schema script and seed data
├── backend/                # Node.js + Express.js API Server
│   ├── config/             # DB configuration & auto-migrations
│   ├── middleware/         # Auth guard (JWT verification)
│   ├── routes/             # Authentication, Interview, Profile, & Dashboard APIs
│   ├── utils/              # Gemini prompt engine & mock fallbacks
│   ├── server.js           # Express server entry point (Port: 5001)
│   └── .env                # Server credentials (DB & API Keys)
│
└── frontend/               # React + Vite client app (Port: 5174)
    ├── index.html          # HTML Entry
    ├── vite.config.js      # Vite configurations
    ├── package.json        # Frontend dependencies
    └── src/
        ├── assets/         # Project assets
        ├── components/     # Global layout components (Navbar, etc.)
        ├── pages/          # Auth, Dashboard, Select, Session, & Report views
        ├── App.jsx         # Routing and global state hub
        ├── App.css         # Animations & style helpers
        └── index.css       # Custom Cosmic Dark HSL design system
```

---

## ⚡ Quick Start Guide

Follow these steps to run the application:

### Step 1: Initialize the Database
1. Open **MySQL Workbench** or your preferred MySQL CLI.
2. Load and run the SQL script in `database.sql` to create the `interview_ai` database, set up tables, and seed initial interview categories (`Frontend`, `Backend`, `Full Stack`, `DSA`, `HR`).

### Step 2: Configure Server Credentials (`backend/.env`)
1. Open the configuration file [backend/.env](file:///d:/Coding/Project/interview-ai/backend/.env).
2. Confirm your MySQL database credentials (default: user `root`, password `Avi@9492`).
3. Set your Gemini API key to enable actual AI evaluations:
   ```env
   GEMINI_API_KEY=YOUR_GEMINI_API_KEY
   ```
   *Note: If you don't have a Gemini API key yet, the application has an integrated dynamic mock interviewer that runs evaluations in real-time based on answer length and quality, so you can test all features instantly!*

### Step 3: Run the Backend API Server
Open a terminal in the `interview-ai/backend` directory and run:
```powershell
cd backend
npm run dev
```
The backend server will launch at `http://localhost:5001`. You should see terminal logs indicating successful table validations and database connection.

### Step 4: Run the React Frontend Client
Open a second terminal in the `interview-ai/frontend` directory and run:
```powershell
cd frontend
npm run dev
```
Vite will start the client on `http://localhost:5174`. Open the URL in your browser, register a new account, build your profile, and start launching mock sessions!

---

## 🎨 Design System & Polish
- **Cosmic Dark HSL Theme**: Features glowing buttons, glassmorphic cards (`glass-card`), and custom loading animations.
- **Dynamic Stats Chart**: Uses inline React SVG rendering to draw a progress line chart dynamically tracking candidate scores over time.
- **Score Celebration**: Launches explosive canvas-confetti on the report screen when the user achieves an overall score of 80% or higher.
- **Detailed Accordions**: Lets candidates expand/collapse questions in the report view to review answers, scores, strengths, weaknesses, and ideal suggested answers in a clean layout.
