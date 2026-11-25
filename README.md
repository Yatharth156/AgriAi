# AgriAI

A full-stack AI-powered agricultural decision-support application.

- **Backend** — Python FastAPI server with two ML inference endpoints:
  1. **Crop Recommendation** — predicts the optimal crop from soil nutrients (N, P, K), pH, humidity, rainfall, and Indian state.
  2. **Biochar & Sludge Yield Estimation** — predicts plant yield (g/plant) from biochar/sludge amendment rates and soil chemistry.

- **Frontend** — React/Vite SPA (TanStack Router, Tailwind CSS v4, shadcn/ui components).

---

## 📁 Project Structure

```
AgriAI/
├── backend/
│   ├── app.py               # FastAPI application, Pydantic schemas, and ML endpoints
│   ├── requirements.txt     # Python package dependencies
│   ├── .env.example         # Backend environment variable template
│   └── models/
│       ├── crop_recommendation_model.pkl   # Serialized Random Forest crop pipeline
│       └── biochar_xgboost_model.pkl       # Serialized XGBoost yield pipeline
│
├── frontend/
│   ├── src/
│   │   ├── lib/agri-api.ts  # Centralized API client (reads VITE_API_URL)
│   │   ├── routes/          # TanStack Router page components
│   │   └── components/      # Shared UI components (shadcn/ui)
│   ├── public/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── .env.example         # Frontend environment variable template
│
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Install Git LFS before cloning. In an existing checkout, run git lfs pull to download the model files.

| Tool | Minimum version |
|------|----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |

---

### 1. Backend Setup

```bash
cd backend

# (Recommended) Create and activate a virtual environment
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Copy and edit environment variables
cp .env.example .env
```

#### Start the backend server

```bash
# From the backend/ directory:
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

Or run directly with Python:

```bash
python app.py
```

The API will be available at **http://localhost:8000**.  
Interactive Swagger docs: **http://localhost:8000/docs**

---

### 2. Frontend Setup

```bash
cd frontend

# Install Node dependencies
npm install

# Copy and configure the environment file
cp .env.example .env
# Edit .env and set VITE_API_URL to your backend URL (default: http://127.0.0.1:8000)
```

#### Start the frontend dev server

```bash
npm run dev
```

The app will be available at **http://localhost:8080**.

---

## ⚙️ Environment Variables

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://127.0.0.1:8000` | Base URL of the FastAPI backend |

### Backend (`backend/.env`)

The backend currently uses no required environment variables. The `.env.example` file documents optional host/port overrides.

---

## 🌐 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | API status and links |
| `GET` | `/health` | Model readiness check |
| `POST` | `/predict/crop` | Crop recommendation |
| `POST` | `/predict/yield` | Biochar/sludge yield prediction |
| `GET` | `/docs` | Swagger UI |
| `GET` | `/redoc` | ReDoc UI |

See **http://localhost:8000/docs** for full request/response schemas.

---

## 🧪 Quick Smoke-Test

With both servers running:

```bash
# Health check
curl http://localhost:8000/health

# Crop prediction
curl -X POST http://localhost:8000/predict/crop \
  -H "Content-Type: application/json" \
  -d '{"N":90,"P":42,"K":43,"temperature":20.8,"humidity":82,"ph":6.5,"rainfall":202.9,"state":"Punjab"}'

# Yield prediction
curl -X POST http://localhost:8000/predict/yield \
  -H "Content-Type: application/json" \
  -d '{"biochar_pct":20,"sludge_pct":10,"pH":6.8,"EC_dS_per_m":1.2,"N_mg_per_kg":180,"P_mg_per_kg":80,"K_mg_per_kg":220,"soil_temp_C":27,"humidity_pct":60,"blend_type":"Biochar-Sludge"}'
```

---

## 📝 Notes

- Model files (`*.pkl`) are **required at runtime** and are committed to the repository. Do not add them to `.gitignore`.
- The XGBoost model may emit a version warning on load — this is cosmetic and does not affect predictions.
- CORS is configured in `backend/app.py` to allow `localhost` on all common ports and Lovable preview domains.
