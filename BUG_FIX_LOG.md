# AgriAI — Bug Fix Log

This document records all confirmed bugs identified and resolved during **Phase 1: Code Review & Minor Bug Fixes**.

---

## Summary of Fixes

| ID | Issue Description | Severity | Files Changed | Status |
| :--- | :--- | :--- | :--- | :--- |
| **BUG-001** | State name casing & whitespace fragility in crop recommendation | **Medium** | `backend/app.py` | **Fixed & Verified** |
| **BUG-002** | Unnormalized soil type in crop recommendation pipeline | **Medium** | `backend/app.py` | **Fixed & Verified** |
| **BUG-003** | Unnormalized blend type in yield prediction pipeline | **Medium** | `backend/app.py` | **Fixed & Verified** |
| **BUG-004** | Missing input boundaries and physical constraints on requests | **Medium** | `backend/app.py` | **Fixed & Verified** |
| **BUG-005** | Potential negative yield prediction output on extreme outliers | **Low** | `backend/app.py` | **Fixed & Verified** |
| **BUG-006** | Working-directory import sensitivity when executing `app.py` directly | **Low** | `backend/app.py` | **Fixed & Verified** |
| **BUG-007** | Stale validation error when choosing a blend type in yield UI | **Low** | `frontend/src/routes/yield-prediction.tsx` | **Fixed & Verified** |
| **BUG-008** | Missing field names in frontend API validation error messages | **Low** | `frontend/src/lib/agri-api.ts` | **Fixed & Verified** |
| **BUG-009** | Restrictive CORS origin regular expression (HTTP only) | **Low** | `backend/app.py` | **Fixed & Verified** |
| **BUG-010** | Obsolete Starlette HTTP status code constant deprecation | **Low** | `backend/app.py` | **Fixed & Verified** |

---

## Detailed Bug Reports

### BUG-001: State Name Casing & Whitespace Fragility
- **Description**: The crop recommendation endpoint strictly expected exact PascalCase string matches (e.g. `TamilNadu`, `WestBengal`). Any client, user, or automated script passing standard state strings with spaces (`"Tamil Nadu"`, `"West Bengal"`) or lowercase (`"punjab"`) received an HTTP 422 error.
- **Severity**: Medium
- **Root Cause**: `if request.state not in VALID_STATES:` performed an exact string equality check against the OneHotEncoder's internal training labels.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Added a normalization dictionary `STATE_LOOKUP` that strips whitespace and matches case-insensitively to the canonical training string while retaining strict rejection of non-Indian or untrained states.
- **Verification Performed**: Tested with `"Tamil Nadu"`, `"punjab"`, `"west bengal"`, and confirmed canonical response state in `test_regression_bugs.py` (`test_bug_state_normalization_with_spaces` & `test_bug_state_normalization_lowercase`).
- **Remaining Uncertainty**: None.

---

### BUG-002: Unnormalized Soil Type in Crop Recommendation
- **Description**: Soil types passed with inconsistent casing (e.g. `"alluvial"` or `" red "`) bypassed the exact category match in OneHotEncoder, causing silent zero-vector encoding and suboptimal predictions.
- **Severity**: Medium
- **Root Cause**: `features["soil_type"]` was assigned directly from raw string input without casing normalization.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Added `SOIL_LOOKUP` mapping lowercase strings to the 6 canonical categories (`Alluvial`, `Arid`, `Black`, `Laterite`, `Mountain`, `Red`).
- **Verification Performed**: Verified `"alluvial"` normalizes to `"Alluvial"` in `test_regression_bugs.py` (`test_bug_soil_type_normalization`).
- **Remaining Uncertainty**: None.

---

### BUG-003: Unnormalized Blend Type in Yield Prediction
- **Description**: If a user or API client supplied `"biochar-sludge"` or `"biochar_only"` (lowercase or alternate separator), the OneHotEncoder treated it as an unknown category, zeroing out all one-hot features.
- **Severity**: Medium
- **Root Cause**: Missing case and hyphen/underscore normalization before passing `blend_type` to `pd.DataFrame`.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Added `BLEND_LOOKUP` mapping lowercase, space-separated, and underscore-separated blend names to the 4 canonical categories (`Biochar-Sludge`, `Biochar-only`, `Control`, `Sludge-only`).
- **Verification Performed**: Verified `"biochar-sludge"` normalizes to `"Biochar-Sludge"` in `test_regression_bugs.py` (`test_bug_blend_type_normalization`).
- **Remaining Uncertainty**: None.

---

### BUG-004: Missing Input Boundaries and Physical Constraints
- **Description**: Negative nutrient values (e.g. N = -10), invalid soil pH (e.g. pH = 25), and negative amendment percentages were accepted by Pydantic models.
- **Severity**: Medium
- **Root Cause**: `Field(...)` declarations lacked `ge` and `le` bounds.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Added physical bounds:
  - N, P, K: `ge=0.0, le=1000.0`
  - pH: `ge=0.0, le=14.0`
  - Temperature: `ge=-20.0, le=70.0`
  - Humidity: `ge=0.0, le=100.0`
  - Rainfall: `ge=0.0, le=10000.0`
  - Biochar/Sludge amendment percentages: `ge=0.0, le=100.0`
  - Electrical conductivity (EC): `ge=0.0, le=100.0`
- **Verification Performed**: Tested negative nutrients and out-of-range pH in `test_regression_bugs.py`, confirming proper 422 responses.
- **Remaining Uncertainty**: None.

---

### BUG-005: Potential Negative Yield Output on Extreme Outliers
- **Description**: Extreme combinations of unamended, hypersaline, or ultra-dry soil could theoretically lead XGBoost to output a small negative number for `predicted_yield`.
- **Severity**: Low
- **Root Cause**: Regression trees do not inherently enforce non-negativity without an explicit post-prediction clamp or custom objective.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Added `predicted_yield = max(0.0, float(yield_model.predict(input_df)[0]))`.
- **Verification Performed**: Verified in `test_regression_bugs.py` (`test_bug_yield_non_negative_output`) with extreme values.
- **Remaining Uncertainty**: None.

---

### BUG-006: Working-Directory Import Sensitivity When Running Directly
- **Description**: Running `python backend/app.py` from repository root resulted in Uvicorn failing to resolve `"app:app"`.
- **Severity**: Low
- **Root Cause**: `uvicorn.run("app:app")` relied on the current working directory matching the file directory.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Passed `app_dir=BASE_DIR` to `uvicorn.run()` and prepended `BASE_DIR` to `sys.path`.
- **Verification Performed**: Executed `app.py` from both root and `backend/`.
- **Remaining Uncertainty**: None.

---

### BUG-007: Stale Validation Error in Yield Prediction UI
- **Description**: In `frontend/src/routes/yield-prediction.tsx`, selecting a blend type after a validation failure did not clear the `"Please choose a blend type"` error message until the user clicked submit again.
- **Severity**: Low
- **Root Cause**: The select dropdown inline handler updated `blendType` directly without clearing `errors.blend_type`.
- **Files Changed**: `frontend/src/routes/yield-prediction.tsx`
- **Fix Applied**: Introduced `onBlendTypeChange` which updates state and removes `blend_type` from `errors`.
- **Verification Performed**: Verified in component structure and build passes.
- **Remaining Uncertainty**: None.

---

### BUG-008: Missing Field Names in Frontend API Validation Error Messages
- **Description**: When FastAPI returned an array of validation errors, `agri-api.ts` only rendered the error message string (e.g. `"Field required"`), leaving the user with no context on which field was invalid.
- **Severity**: Low
- **Root Cause**: Mapping logic did not inspect the `loc` path array from FastAPI's 422 detail response.
- **Files Changed**: `frontend/src/lib/agri-api.ts`
- **Fix Applied**: Updated error parser to prepend the field name (e.g. `"N: Field required"`).
- **Verification Performed**: Verified error formatting in `frontend` build and test cases.
- **Remaining Uncertainty**: None.

---

### BUG-009: Restrictive CORS Origin Regex
- **Description**: The CORS regex only matched `http://localhost`, rejecting local secure development setups on `https://localhost`.
- **Severity**: Low
- **Root Cause**: Regex was hardcoded to `http:\/\/`.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Updated regex to `https?:\/\/`.
- **Verification Performed**: Verified CORS options and response headers in `test_e2e_api.py`.
- **Remaining Uncertainty**: None.

---

### BUG-010: Starlette HTTP Status Code Deprecation
- **Description**: Use of `status.HTTP_422_UNPROCESSABLE_ENTITY` raised runtime deprecation warnings in newer Starlette releases.
- **Severity**: Low
- **Root Cause**: Starlette renamed the constant to `HTTP_422_UNPROCESSABLE_CONTENT`.
- **Files Changed**: `backend/app.py`
- **Fix Applied**: Updated constant to `status.HTTP_422_UNPROCESSABLE_CONTENT`.
- **Verification Performed**: Verified no deprecation warnings emitted during test executions.
- **Remaining Uncertainty**: None.
