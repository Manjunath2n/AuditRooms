# AuditRooms

A 3D psychological-horror web security audit tool built with Next.js, Three.js, and FastAPI that turns live website audits into an explorable foggy graveyard. AuditRooms performs real-time Security Headers/TLS, Broken Links, WCAG Accessibility, and Performance scans on any public URL and manifests vulnerabilities as animated 3D jump-scare entities in a first-person horror experience.

## Key Features

- **Live Async URL Scanning** — Real automated audits against live websites using Python httpx and BeautifulSoup (no mock data or shortcuts)
- **3D Three.js Graveyard** — Explorable first-person environment with 4 audit shrines (Security, Links, Accessibility, Performance)
- **3D Animated Hacker Jumpscare** — Failed audit checks with severity_score >= 50 spawn procedurally generated horror entities
- **Minimalist Monochrome Report** — Clean, detailed audit results with full PDF export capability
- **Sunrise Exit Gate** — Reward mechanic for clean websites that pass all audits

## Tech Stack

**Frontend:**
- Next.js (App Router)
- React
- Three.js (3D rendering and first-person controls)
- Tailwind CSS

**Backend:**
- FastAPI (Python 3.11+)
- httpx (async HTTP client)
- BeautifulSoup4 (HTML parsing)
- certifi (TLS/SSL verification)
- pytest (automated testing)

## Local Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Git

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The backend API will be available at `http://localhost:8000`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`

### Running the Application

1. Start the backend server in one terminal (from `backend/` directory)
2. Start the frontend dev server in another terminal (from `frontend/` directory)
3. Navigate to `http://localhost:3000` in your browser
4. Enter any public URL or select a preset to begin your audit

## Project Structure

```
AuditRooms/
├── .kiro/                 # Kiro configuration and steering guides
├── backend/               # FastAPI Python server
│   ├── main.py           # FastAPI application entry point
│   ├── scanners/         # Automated audit scanner modules
│   ├── requirements.txt  # Python dependencies
│   └── tests/            # pytest unit tests
├── frontend/             # Next.js application
│   ├── src/
│   │   ├── app/         # Next.js App Router pages
│   │   └── components/  # React components (3D scenes, UI)
│   ├── package.json     # Node dependencies
│   └── public/          # Static assets
├── LICENSE              # MIT License
└── README.md            # This file
```

## How It Works

1. User enters a public URL or selects from 3 preset websites
2. Backend runs 4 concurrent automated audits: Security Headers/TLS, Broken Links, WCAG Accessibility, and Performance
3. Frontend renders a foggy 3D graveyard with 4 shrines representing each audit category
4. Users explore in first-person to collect audit results
5. Severe vulnerabilities (severity_score >= 50) trigger animated 3D Hacker jump-scares with Web Audio API horror sounds
6. Clean audits unlock the Sunrise Exit Gate as a reward
7. Final report displays all findings with detailed remediation guidance and PDF export

## Development

### Running Tests

Backend tests use pytest:

```bash
cd backend
pytest
```

### API Documentation

When the backend is running, visit `http://localhost:8000/docs` for interactive API documentation.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Built For

Kiroween 2026 — A horror-themed hackathon exploring the intersection of automated security testing and interactive gaming experiences.
