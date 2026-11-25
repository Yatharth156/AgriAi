/**
 * Centralized API service layer for the AgriAI FastAPI backend.
 *
 * Backend Endpoints:
 *   GET  /health        -> Health check and model readiness
 *   POST /predict/crop  -> Crop Recommendation
 *   POST /predict/yield -> Biochar & Sludge Yield Prediction
 */

export const API_BASE_URL: string =
  (
    (import.meta.env["VITE_API_URL"] || import.meta.env["VITE_ML_API_URL"]) as string | undefined
  )?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export const isBackendConfigured = () => Boolean(API_BASE_URL);

export class ModelConnectionError extends Error {
  constructor(message = "Model connection required") {
    super(message);
    this.name = "ModelConnectionError";
  }
}

export interface CropRecommendationInput {
  N: number;
  P: number;
  K: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
  soil_moisture?: number;
  soil_type?: string;
  state?: string;
}

export interface TopPrediction {
  crop: string;
  probability: number;
}

export interface CropRecommendationResult {
  recommended_crop: string;
  crop: string;
  confidence?: number | undefined;
  top_predictions?: TopPrediction[] | undefined;
  input_data?: Record<string, unknown> | undefined;
}

export type BlendType = "Control" | "Biochar-only" | "Sludge-only" | "Biochar-Sludge";

export interface YieldPredictionFormValues {
  biochar_pct: number;
  sludge_pct: number;
  blend_type: BlendType;
  pH: number;
  EC_dS_per_m: number;
  N_mg_per_kg: number;
  P_mg_per_kg: number;
  K_mg_per_kg: number;
  soil_temp_C: number;
  humidity_pct: number;
  amendment_ratio_biochar_sludge?: number | undefined;
}

export interface YieldPredictionResult {
  yield_g_per_plant: number;
  unit: string;
  amendment_ratio_biochar_sludge: number;
  blend_type: string;
  input_data?: Record<string, unknown> | undefined;
}

export interface HealthResponse {
  status: string;
  models: {
    crop_recommendation: {
      loaded: boolean;
      model_type?: string | null;
      error?: string | null;
    };
    yield_prediction: {
      loaded: boolean;
      model_type?: string | null;
      error?: string | null;
    };
  };
}

function sanitizeErrorMessage(msg: string): string {
  // Never leak raw .pkl file paths or internal details to user
  return msg.replace(/[\w./\\-]+\.pkl/gi, "model");
}

async function requestJson<TResult>(path: string, options?: RequestInit): Promise<TResult> {
  if (!isBackendConfigured()) {
    throw new ModelConnectionError("Backend API URL is not configured.");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers ?? {}),
      },
    });
  } catch {
    throw new ModelConnectionError(
      `Could not connect to AgriAI service at ${API_BASE_URL}. Ensure the FastAPI server is running.`,
    );
  }

  if (!response.ok) {
    let errorDetail = "";
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === "string") {
        errorDetail = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        errorDetail = errBody.detail
          .map((d: { loc?: (string | number)[]; msg?: string }) => {
            const field = d.loc && d.loc.length > 1 ? `${String(d.loc[d.loc.length - 1])}: ` : "";
            return `${field}${d.msg || "Invalid input"}`;
          })
          .join("; ");
      }
    } catch {
      // Body not json
    }

    if (errorDetail) {
      throw new ModelConnectionError(sanitizeErrorMessage(errorDetail));
    }

    throw new ModelConnectionError(
      response.status >= 500
        ? "The prediction service encountered an internal error. Please try again later."
        : `The prediction service returned an error (HTTP ${response.status}).`,
    );
  }

  try {
    return (await response.json()) as TResult;
  } catch {
    throw new ModelConnectionError("The prediction service returned an invalid response.");
  }
}

/**
 * Health check endpoint: GET /health
 */
export async function checkHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health", { method: "GET" });
}

/**
 * Crop recommendation endpoint: POST /predict/crop
 */
export async function recommendCrop(
  data: CropRecommendationInput,
): Promise<CropRecommendationResult> {
  interface BackendCropResponse {
    recommended_crop: string;
    confidence?: number;
    top_predictions?: TopPrediction[];
    input_data?: Record<string, unknown>;
  }

  const res = await requestJson<BackendCropResponse>("/predict/crop", {
    method: "POST",
    body: JSON.stringify(data),
  });

  return {
    recommended_crop: res.recommended_crop,
    crop: res.recommended_crop, // ensure compatibility
    confidence: res.confidence,
    top_predictions: res.top_predictions,
    input_data: res.input_data,
  };
}

/**
 * Yield prediction endpoint: POST /predict/yield
 * Note: amendment_ratio_biochar_sludge is computed automatically by the backend.
 */
export async function predictYield(
  data: YieldPredictionFormValues,
): Promise<YieldPredictionResult> {
  return requestJson<YieldPredictionResult>("/predict/yield", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
