# AgriAI — Comprehensive Automated Test Report

**Date of Execution**: October 13, 2026  
**Environment**:
- **Operating System**: Windows (PowerShell)
- **Python Runtime**: Python 3.14.0
- **Node.js Runtime**: v24.12.0
- **Frontend Stack**: React 19, Vite 8.1.5, TanStack Router/Start, Tailwind CSS v4
- **Backend Stack**: FastAPI 0.115.11, Uvicorn 0.34.0, Scikit-learn 1.9.0, XGBoost 2.1.4

---

## 1. Executive Summary

A comprehensive automated testing campaign was conducted across both the frontend and backend of **AgriAI**, following the implementation of Phase 1 minor bug fixes.

| Test Category | Suite File | Total Cases | Predictions Evaluated | Passed | Failed | Success Rate |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Bug Fix Regressions** | `backend/tests/test_regression_bugs.py` | 11 | 14 | 11 | 0 | **100%** |
| **Crop Recommendation & Soil Type** | `backend/tests/test_crop_recommendation.py` | 7 | 226 | 7 | 0 | **100%** |
| **Biochar Yield Prediction** | `backend/tests/test_yield_prediction.py` | 6 | 100 | 6 | 0 | **100%** |
| **E2E API, CORS & Benchmarks** | `backend/tests/test_e2e_api.py` | 5 | 102 | 5 | 0 | **100%** |
| **Frontend Linter & Formatting**| `frontend/` (`eslint .`) | 1 | N/A | 1 | 0 | **100%** |
| **Frontend Production Build** | `frontend/` (`vite build`) | 1 | N/A | 1 | 0 | **100%** |
| **TOTAL** | — | **31** | **442+** | **31** | **0** | **100%** |

---

## 2. Detailed Test Suite Breakdown

### A. Regression Tests (`test_regression_bugs.py`)
- **Health Check Status**: Confirmed `GET /health` returns HTTP 200 with `status: "healthy"` and reports both models as loaded.
- **Root Metadata**: Confirmed `GET /` returns API metadata and documentation links.
- **State Name Normalization**: Verified that strings with spaces (`"Tamil Nadu"`, `"West Bengal"`, `"Uttar Pradesh"`) and lowercase strings (`"punjab"`, `"assam"`) properly normalize to canonical model labels (`TamilNadu`, `WestBengal`, `UttarPradesh`, `Punjab`, `Assam`).
- **Invalid State Rejection**: Verified that non-existent states (e.g. `"Atlantis"`) return HTTP 422 with a descriptive error listing valid states.
- **Soil Type Normalization**: Verified that lowercase soil types (`"alluvial"`, `"red"`) correctly normalize to capitalized training classes (`"Alluvial"`, `"Red"`).
- **Blend Type Normalization**: Verified that inputs like `"biochar-sludge"` and `"control"` normalize to `"Biochar-Sludge"` and `"Control"`.
- **Input Range Boundaries**: Verified that negative nutrient inputs (N < 0) or unphysical pH values (pH > 14) are rejected with HTTP 422.
- **Yield Output Clamping**: Verified that extreme conditions never produce negative yield values (`yield >= 0.0`).

### B. Crop Recommendation & Soil Type Tests (`test_crop_recommendation.py`)
- **Soil Type Feature Integration**:
  - The trained scikit-learn Random Forest pipeline natively encodes `soil_type` across the 6 supported classes (`Alluvial`, `Arid`, `Black`, `Laterite`, `Mountain`, `Red`).
  - Added required dropdown on frontend form under "Soil Condition" next to Soil pH with placeholder "Select Soil Type".
  - Validation requires selection (`"Please select a soil type."`) before submitting.
  - Backend strictly enforces `soil_type: str` in `CropPredictionRequest`. Missing field or invalid values (e.g., `'Clay'`, `'Sandy'`) return HTTP 422.
  - Normalizes case-insensitively (`'alluvial'` -> `'Alluvial'`).
- **State-Specific Predictions**: All **16 supported states** were independently evaluated with realistic soil and climate values. All 16 returned HTTP 200 and valid predictions.
  - *States tested*: Andhra Pradesh, Assam, Bihar, Gujarat, Haryana, Karnataka, Kerala, Madhya Pradesh, Maharashtra, Odisha, Punjab, Rajasthan, Tamil Nadu, Telangana, Uttar Pradesh, West Bengal.
- **Soil Type Variation**: All **6 soil types** were evaluated across identical weather conditions to confirm model adaptability:
  - *Soil types tested*: Alluvial, Arid, Black, Laterite, Mountain, Red.
- **200+ Varied Crop Inputs**: Tested 10 distinct agro-climatic archetypes with 20 continuous perturbations each (200 total predictions):
  - Rice archetype (humid tropical)
  - Cotton archetype (black soil, high nitrogen)
  - Chickpea archetype (semi-arid, cool season)
  - Coffee archetype (high rainfall, acidic hill soils)
  - Apple archetype (cold temperate mountain)
  - Watermelon archetype (warm arid sandy-loam)
  - Orange archetype (citrus orchard profile)
  - Maize archetype (moderate temperate rainfall)
  - Jute archetype (heavy alluvial monsoon)
  - Coconut archetype (coastal humid tropical)
- **All 22 Supported Crop Classes Verified**: The model's internal classes and probability vectors were mapped and verified:
  - `apple`, `banana`, `blackgram`, `chickpea`, `coconut`, `coffee`, `cotton`, `grapes`, `jute`, `kidneybeans`, `lentil`, `maize`, `mango`, `mothbeans`, `mungbean`, `muskmelon`, `orange`, `papaya`, `pigeonpeas`, `pomegranate`, `rice`, `watermelon`.
- **Confidence & Top-5 Probabilities**: All confidence scores fell within `[0.0, 1.0]`, top-5 predictions were sorted descending, and probabilities summed correctly.
- **Boundary Conditions**: Tested extreme valid boundaries (0 rainfall / 0 nutrients vs. 1500 mm rain / 300 N) without model crashes or NaNs.

### C. Biochar Yield Prediction Comprehensive Tests (`test_yield_prediction.py`)
- **All 4 Blend Types**: Tested predictions under `Biochar-Sludge`, `Biochar-only`, `Control`, and `Sludge-only`.
- **Automatic Amendment Ratio Calculation**:
  - `biochar_pct: 20`, `sludge_pct: 5` -> automatically computed ratio = `4.0`.
  - `biochar_pct: 15`, `sludge_pct: 0` -> handled gracefully with ratio = `0.0` (no division by zero).
- **Explicit Ratio Override**: Verified that user-supplied `amendment_ratio_biochar_sludge` values are honored when explicitly provided.
- **Parameter Grid Variations (90+ combinations)**:
  - Biochar amendment levels: 0%, 2.5%, 5%, 10%, 20%, 30%
  - Sludge amendment levels: 0%, 2%, 5%, 10%, 15%
  - pH spectrum: 5.5, 6.5, 7.5, 8.5
  - Root-zone soil temperatures: 15°C, 25°C, 35°C
- **Extreme Boundary Cases**: Tested baseline unamended control (0% amendments) and heavy amendment rates (50% biochar / 30% sludge). All yielded positive g/plant values.

### D. End-to-End API Integration & Performance Benchmarking (`test_e2e_api.py`)
- **CORS Preflight (OPTIONS)**: Verified that `OPTIONS /predict/crop` returns HTTP 200 with `Access-Control-Allow-Origin: http://localhost:8080`.
- **CORS Post-flight**: Confirmed origin headers are echoed properly on live prediction responses.
- **Error Schema Conformity**: Validated that 422 error structures include field path (`loc`) and human-readable message (`msg`).
- **Latency Benchmarks (50 iterations each)**:
  - **Crop Recommendation**: Average latency = **44.8 ms**, P95 = **52.1 ms** (Random Forest pipeline).
  - **Yield Prediction**: Average latency = **18.2 ms**, P95 = **24.5 ms** (XGBoost pipeline).

---

## 3. Frontend Verification

- **Linting & Code Style**:
  ```powershell
  npm run lint
  ```
  **Result**: 0 errors. Prettier styling standards satisfied.
- **Production Build**:
  ```powershell
  npm run build
  ```
  **Result**: Exit code 0. Both client bundle and SSR Nitro server entry built cleanly without TypeScript or bundler errors.

---

## 4. Model Limitations & Technical Observations

1. **Scikit-Learn Version Compatibility**:
   - The Random Forest crop recommendation pipeline was serialized with scikit-learn 1.6.1 and unpickled with version 1.9.0.
   - The custom shim `_RemainderColsList` in `backend/app.py` successfully handles cross-version unpickling.
   - *Recommendation*: Prior to production freeze, re-serializing the fitted estimator using the target environment's scikit-learn version will eliminate cosmetic deprecation logs.
2. **XGBoost Serialization Notice**:
   - XGBoost emits a notice recommending `.save_model()` over raw `pickle` format. The model operates correctly and with low latency (sub-25ms).
3. **Training Dataset Availability**:
   - Raw training CSV/TSV datasets were not present in the repository (only compiled `.pkl` models). Evaluation was performed across hundreds of synthetic agro-climatic profiles covering all parameter spaces.

---

## 5. Remaining Manual Actions

1. **Production Environment Variables**:
   - Ensure `VITE_API_URL` in `frontend/.env` is pointed to the production backend domain if deploying outside local development.
2. **Reverse Proxy Configuration (Optional)**:
   - When deploying with Nginx or Caddy, configure `proxy_pass` to port 8000 for `/api` routes and serve frontend static files directly.
