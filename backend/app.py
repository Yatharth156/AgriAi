"""
AgriAI FastAPI Backend
Provides prediction endpoints for Crop Recommendation and Biochar Crop Yield Estimation.
"""

from contextlib import asynccontextmanager
from collections import UserList
import os
import sys
import logging
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import joblib
import pandas as pd
import numpy as np
import sklearn.compose._column_transformer as ct

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("agriai-api")

# Compatibility shim for unpickling scikit-learn models across versions
class _RemainderColsList(UserList):
    def __init__(self, initlist=None, future_dtype=None):
        super().__init__(initlist)
        self.future_dtype = future_dtype

ct._RemainderColsList = _RemainderColsList

# Model file paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.getenv("MODELS_DIR", os.path.join(BASE_DIR, "models"))
CROP_MODEL_PATH = os.path.join(MODELS_DIR, "crop_recommendation_model.pkl")
YIELD_MODEL_PATH = os.path.join(MODELS_DIR, "biochar_xgboost_model.pkl")

# Exact state values the crop model's OneHotEncoder was trained on.
# Do NOT change these without retraining the model.
VALID_STATES: List[str] = [
    "AndhraPradesh",
    "Assam",
    "Bihar",
    "Gujarat",
    "Haryana",
    "Karnataka",
    "Kerala",
    "MadhyaPradesh",
    "Maharashtra",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "TamilNadu",
    "Telangana",
    "UttarPradesh",
    "WestBengal",
]

VALID_SOIL_TYPES: List[str] = [
    "Alluvial",
    "Arid",
    "Black",
    "Laterite",
    "Mountain",
    "Red",
]

VALID_BLEND_TYPES: List[str] = [
    "Biochar-Sludge",
    "Biochar-only",
    "Control",
    "Sludge-only",
]

# Normalization mapping helpers
STATE_LOOKUP: Dict[str, str] = {s.lower(): s for s in VALID_STATES}
for s in VALID_STATES:
    STATE_LOOKUP[s.lower().replace(" ", "")] = s

SOIL_LOOKUP: Dict[str, str] = {st.lower(): st for st in VALID_SOIL_TYPES}

BLEND_LOOKUP: Dict[str, str] = {b.lower(): b for b in VALID_BLEND_TYPES}
for b in VALID_BLEND_TYPES:
    BLEND_LOOKUP[b.lower().replace("-", " ")] = b
    BLEND_LOOKUP[b.lower().replace("-", "_")] = b

# Global model holders
models: Dict[str, Any] = {
    "crop": None,
    "yield": None,
    "crop_loaded": False,
    "yield_loaded": False,
    "crop_error": None,
    "yield_error": None,
}


def load_models():
    """Load both serialized machine learning models exactly as they are."""
    # 1. Load Crop Recommendation Model
    try:
        if os.path.exists(CROP_MODEL_PATH):
            logger.info(f"Loading Crop Recommendation Model from {CROP_MODEL_PATH}...")
            models["crop"] = joblib.load(CROP_MODEL_PATH)
            models["crop_loaded"] = True
            models["crop_error"] = None
            logger.info("Crop Recommendation Model successfully loaded.")
        else:
            models["crop_error"] = f"File not found: {CROP_MODEL_PATH}"
            logger.error(models["crop_error"])
    except Exception as e:
        models["crop_loaded"] = False
        models["crop_error"] = str(e)
        logger.exception("Failed to load Crop Recommendation Model")

    # 2. Load Yield Prediction Model
    try:
        if os.path.exists(YIELD_MODEL_PATH):
            logger.info(f"Loading Biochar Yield Model from {YIELD_MODEL_PATH}...")
            models["yield"] = joblib.load(YIELD_MODEL_PATH)
            models["yield_loaded"] = True
            models["yield_error"] = None
            logger.info("Biochar Yield Model successfully loaded.")
        else:
            models["yield_error"] = f"File not found: {YIELD_MODEL_PATH}"
            logger.error(models["yield_error"])
    except Exception as e:
        models["yield_loaded"] = False
        models["yield_error"] = str(e)
        logger.exception("Failed to load Biochar Yield Model")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for application startup and shutdown."""
    load_models()
    yield
    logger.info("Shutting down AgriAI API...")


# Initialize FastAPI Application
app = FastAPI(
    title="AgriAI Backend API",
    description="Machine learning API for Crop Recommendation and Biochar Soil Amendment Yield Estimation.",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS origins for local development and Lovable preview environments
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|https:\/\/.*\.lovable\.(app|dev)|https:\/\/.*\.lovableproject\.com)$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS", "HEAD", "PUT", "DELETE"],
    allow_headers=["*"],
)


# ==========================================
# Pydantic Schemas
# ==========================================

class CropPredictionRequest(BaseModel):
    N: float = Field(..., ge=0.0, le=1000.0, description="Nitrogen content ratio in soil (mg/kg or ratio)", example=90.0)
    P: float = Field(..., ge=0.0, le=1000.0, description="Phosphorus content ratio in soil (mg/kg or ratio)", example=42.0)
    K: float = Field(..., ge=0.0, le=1000.0, description="Potassium content ratio in soil (mg/kg or ratio)", example=43.0)
    temperature: float = Field(..., ge=-20.0, le=70.0, description="Ambient temperature in °C", example=20.87)
    humidity: float = Field(..., ge=0.0, le=100.0, description="Relative humidity percentage (%)", example=82.00)
    ph: float = Field(..., ge=0.0, le=14.0, description="Soil pH level (0-14)", example=6.50)
    rainfall: float = Field(..., ge=0.0, le=10000.0, description="Rainfall in mm", example=202.93)
    soil_moisture: Optional[float] = Field(default=50.0, ge=0.0, le=100.0, description="Soil moisture level (%)", example=50.0)
    soil_type: str = Field(..., description=f"Soil type — must be one of: {', '.join(sorted(VALID_SOIL_TYPES))}", example="Alluvial")
    state: str = Field(..., description=f"State name — must be one of: {', '.join(VALID_STATES)}", example="Punjab")


class TopPrediction(BaseModel):
    crop: str
    probability: float


class CropPredictionResponse(BaseModel):
    recommended_crop: str
    confidence: Optional[float] = None
    top_predictions: Optional[List[TopPrediction]] = None
    input_data: Dict[str, Any]


class YieldPredictionRequest(BaseModel):
    biochar_pct: float = Field(..., ge=0.0, le=100.0, description="Biochar amendment percentage in soil (0-100)", example=5.0)
    sludge_pct: float = Field(..., ge=0.0, le=100.0, description="Sewage sludge amendment percentage in soil (0-100)", example=2.0)
    amendment_ratio_biochar_sludge: Optional[float] = Field(
        default=None,
        ge=0.0,
        description="Biochar to sludge ratio (calculated automatically if omitted: biochar_pct / sludge_pct)",
        example=2.5
    )
    pH: float = Field(..., ge=0.0, le=14.0, description="Soil pH level (0-14)", example=6.5)
    EC_dS_per_m: float = Field(..., ge=0.0, le=100.0, description="Electrical Conductivity in dS/m", example=1.2)
    N_mg_per_kg: float = Field(..., ge=0.0, le=5000.0, description="Soil Nitrogen in mg/kg", example=150.0)
    P_mg_per_kg: float = Field(..., ge=0.0, le=5000.0, description="Soil Phosphorus in mg/kg", example=35.0)
    K_mg_per_kg: float = Field(..., ge=0.0, le=5000.0, description="Soil Potassium in mg/kg", example=200.0)
    soil_temp_C: float = Field(..., ge=-20.0, le=70.0, description="Soil temperature in °C", example=25.0)
    humidity_pct: float = Field(..., ge=0.0, le=100.0, description="Relative humidity percentage (%)", example=60.0)
    blend_type: Optional[str] = Field(
        default="Biochar-Sludge",
        description="Amendment blend type: 'Biochar-Sludge', 'Biochar-only', 'Sludge-only', or 'Control'",
        example="Biochar-Sludge"
    )


class YieldPredictionResponse(BaseModel):
    yield_g_per_plant: float
    unit: str = "g/plant"
    amendment_ratio_biochar_sludge: float
    blend_type: str
    input_data: Dict[str, Any]


class HealthResponse(BaseModel):
    status: str
    models: Dict[str, Any]


# ==========================================
# Endpoints
# ==========================================

@app.get("/", tags=["Root"])
def root():
    """Root metadata endpoint."""
    return {
        "name": "AgriAI Prediction API",
        "status": "online",
        "docs_url": "/docs",
        "health_check": "/health"
    }


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """Check health status and verify if models are successfully loaded."""
    both_loaded = models["crop_loaded"] and models["yield_loaded"]
    overall_status = "healthy" if both_loaded else "degraded"

    return {
        "status": overall_status,
        "models": {
            "crop_recommendation": {
                "loaded": models["crop_loaded"],
                "model_type": type(models["crop"]).__name__ if models["crop_loaded"] else None,
                "error": models["crop_error"],
            },
            "yield_prediction": {
                "loaded": models["yield_loaded"],
                "model_type": type(models["yield"]).__name__ if models["yield_loaded"] else None,
                "error": models["yield_error"],
            }
        }
    }


@app.post(
    "/predict/crop",
    response_model=CropPredictionResponse,
    status_code=status.HTTP_200_OK,
    tags=["Predictions"]
)
def predict_crop(request: CropPredictionRequest):
    """
    Recommend the optimal crop based on soil nutrients and weather conditions.
    """
    if not models["crop_loaded"] or models["crop"] is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Crop recommendation model is not loaded"
        )

    # Normalize and validate state against known training values
    raw_state = request.state.strip()
    clean_state_key = raw_state.lower().replace(" ", "")
    normalized_state = STATE_LOOKUP.get(clean_state_key)

    if not normalized_state:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Invalid state '{request.state}'. "
                f"Must be one of: {', '.join(sorted(VALID_STATES))}."
            ),
        )

    # Normalize and validate soil type against known training categories
    raw_soil = request.soil_type.strip()
    clean_soil_key = raw_soil.lower()
    normalized_soil = SOIL_LOOKUP.get(clean_soil_key)

    if not normalized_soil:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Invalid soil_type '{request.soil_type}'. "
                f"Must be one of: {', '.join(sorted(VALID_SOIL_TYPES))}."
            ),
        )

    try:
        # Prepare DataFrame matching the model's expected column names
        features = {
            "n": float(request.N),
            "p": float(request.P),
            "k": float(request.K),
            "temperature": float(request.temperature),
            "humidity": float(request.humidity),
            "ph": float(request.ph),
            "rainfall": float(request.rainfall),
            "soil_moisture": float(request.soil_moisture if request.soil_moisture is not None else 50.0),
            "soil_type": str(normalized_soil),
            "state": str(normalized_state),
        }

        input_df = pd.DataFrame([features])
        crop_model = models["crop"]

        # Predict
        predicted_crop = str(crop_model.predict(input_df)[0])

        confidence = None
        top_predictions = None

        # Extract probabilities if supported by the model
        if hasattr(crop_model, "predict_proba"):
            probabilities = crop_model.predict_proba(input_df)[0]
            classes = crop_model.classes_

            # Sort predictions by probability descending
            sorted_indices = np.argsort(probabilities)[::-1]
            confidence = float(probabilities[sorted_indices[0]])

            top_predictions = [
                TopPrediction(
                    crop=str(classes[idx]),
                    probability=round(float(probabilities[idx]), 4)
                )
                for idx in sorted_indices[:5]  # Top 5 recommended crops
            ]

        return CropPredictionResponse(
            recommended_crop=predicted_crop,
            confidence=round(confidence, 4) if confidence is not None else None,
            top_predictions=top_predictions,
            input_data={
                "N": request.N,
                "P": request.P,
                "K": request.K,
                "temperature": request.temperature,
                "humidity": request.humidity,
                "ph": request.ph,
                "rainfall": request.rainfall,
                "soil_moisture": request.soil_moisture if request.soil_moisture is not None else 50.0,
                "soil_type": normalized_soil,
                "state": normalized_state,
            }
        )

    except Exception as e:
        logger.exception("Error during crop prediction")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error executing crop prediction: {str(e)}"
        )


@app.post(
    "/predict/yield",
    response_model=YieldPredictionResponse,
    status_code=status.HTTP_200_OK,
    tags=["Predictions"]
)
def predict_yield(request: YieldPredictionRequest):
    """
    Predict crop yield (g/plant) based on biochar/sludge amendment parameters and soil conditions.
    """
    if not models["yield_loaded"] or models["yield"] is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Yield prediction model is not loaded"
        )

    try:
        # Automatic amendment ratio calculation:
        # amendment_ratio_biochar_sludge = biochar_pct / sludge_pct (or 0.0 if sludge_pct is 0)
        if request.amendment_ratio_biochar_sludge is not None:
            ratio = max(0.0, float(request.amendment_ratio_biochar_sludge))
        else:
            ratio = float(request.biochar_pct / request.sludge_pct) if request.sludge_pct > 0 else 0.0

        # Determine and normalize blend_type
        raw_blend = (request.blend_type or "").strip()
        normalized_blend = BLEND_LOOKUP.get(raw_blend.lower())

        if not normalized_blend:
            if request.biochar_pct > 0 and request.sludge_pct > 0:
                normalized_blend = "Biochar-Sludge"
            elif request.biochar_pct > 0:
                normalized_blend = "Biochar-only"
            elif request.sludge_pct > 0:
                normalized_blend = "Sludge-only"
            else:
                normalized_blend = "Control"

        # Prepare DataFrame matching the exact feature names of the yield pipeline
        features = {
            "biochar_pct": float(request.biochar_pct),
            "sludge_pct": float(request.sludge_pct),
            "amendment_ratio_biochar_sludge": float(ratio),
            "pH": float(request.pH),
            "EC_dS_per_m": float(request.EC_dS_per_m),
            "N_mg_per_kg": float(request.N_mg_per_kg),
            "P_mg_per_kg": float(request.P_mg_per_kg),
            "K_mg_per_kg": float(request.K_mg_per_kg),
            "soil_temp_C": float(request.soil_temp_C),
            "humidity_pct": float(request.humidity_pct),
            "blend_type": str(normalized_blend),
        }

        input_df = pd.DataFrame([features])
        yield_model = models["yield"]

        # Predict and clamp negative numbers to 0.0
        predicted_yield = max(0.0, float(yield_model.predict(input_df)[0]))

        return YieldPredictionResponse(
            yield_g_per_plant=round(predicted_yield, 2),
            unit="g/plant",
            amendment_ratio_biochar_sludge=round(ratio, 4),
            blend_type=normalized_blend,
            input_data={
                "biochar_pct": request.biochar_pct,
                "sludge_pct": request.sludge_pct,
                "amendment_ratio_biochar_sludge": round(ratio, 4),
                "pH": request.pH,
                "EC_dS_per_m": request.EC_dS_per_m,
                "N_mg_per_kg": request.N_mg_per_kg,
                "P_mg_per_kg": request.P_mg_per_kg,
                "K_mg_per_kg": request.K_mg_per_kg,
                "soil_temp_C": request.soil_temp_C,
                "humidity_pct": request.humidity_pct,
                "blend_type": normalized_blend,
            }
        )

    except Exception as e:
        logger.exception("Error during yield prediction")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error executing yield prediction: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    if BASE_DIR not in sys.path:
        sys.path.insert(0, BASE_DIR)
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True, app_dir=BASE_DIR)
