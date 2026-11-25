"""
Regression tests for all Phase 1 bug fixes in AgriAI backend.
"""

import unittest
from starlette.testclient import TestClient

from app import app, load_models, VALID_STATES, VALID_SOIL_TYPES, VALID_BLEND_TYPES


class TestRegressionBugFixes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load_models()
        cls.client = TestClient(app)

    def test_health_check_returns_healthy(self):
        """Verify /health reports healthy and both models are loaded."""
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertTrue(data["models"]["crop_recommendation"]["loaded"])
        self.assertTrue(data["models"]["yield_prediction"]["loaded"])

    def test_root_endpoint_metadata(self):
        """Verify root metadata endpoint."""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "online")
        self.assertIn("docs_url", data)

    def test_bug_state_normalization_with_spaces(self):
        """Bug 1: State strings with spaces like 'Tamil Nadu' must normalize to 'TamilNadu'."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "Tamil Nadu",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["input_data"]["state"], "TamilNadu")
        self.assertIn("recommended_crop", data)

    def test_bug_state_normalization_lowercase(self):
        """Bug 1: Lowercase state strings like 'punjab' must normalize to 'Punjab'."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "punjab",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["input_data"]["state"], "Punjab")

    def test_invalid_state_rejection(self):
        """Invalid states must return HTTP 422 with a helpful message."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "Atlantis",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 422)
        self.assertIn("Invalid state", response.json()["detail"])

    def test_bug_soil_type_normalization(self):
        """Bug 2: Lowercase soil types must normalize to training casing (e.g. 'alluvial' -> 'Alluvial')."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "alluvial",
            "state": "Punjab",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["input_data"]["soil_type"], "Alluvial")

    def test_bug_blend_type_normalization(self):
        """Bug 3: Blend types like 'biochar-sludge' or 'control' must normalize properly."""
        payload = {
            "biochar_pct": 10.0,
            "sludge_pct": 5.0,
            "pH": 6.5,
            "EC_dS_per_m": 1.5,
            "N_mg_per_kg": 150.0,
            "P_mg_per_kg": 50.0,
            "K_mg_per_kg": 200.0,
            "soil_temp_C": 25.0,
            "humidity_pct": 60.0,
            "blend_type": "biochar-sludge",
        }
        response = self.client.post("/predict/yield", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["blend_type"], "Biochar-Sludge")

    def test_bug_input_validation_crop_negative_nutrients(self):
        """Bug 4: Negative N/P/K or rainfall must be rejected with 422."""
        payload = {
            "N": -5.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "Punjab",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_bug_input_validation_crop_invalid_ph(self):
        """Bug 4: pH > 14 must be rejected with 422."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 15.0,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "Punjab",
        }
        response = self.client.post("/predict/crop", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_bug_input_validation_yield_negative_biochar(self):
        """Bug 4: Negative biochar amendment must be rejected with 422."""
        payload = {
            "biochar_pct": -2.0,
            "sludge_pct": 5.0,
            "pH": 6.5,
            "EC_dS_per_m": 1.5,
            "N_mg_per_kg": 150.0,
            "P_mg_per_kg": 50.0,
            "K_mg_per_kg": 200.0,
            "soil_temp_C": 25.0,
            "humidity_pct": 60.0,
        }
        response = self.client.post("/predict/yield", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_bug_yield_non_negative_output(self):
        """Bug 5: Yield must never be negative even under extreme conditions."""
        payload = {
            "biochar_pct": 0.0,
            "sludge_pct": 0.0,
            "pH": 14.0,
            "EC_dS_per_m": 30.0,
            "N_mg_per_kg": 0.0,
            "P_mg_per_kg": 0.0,
            "K_mg_per_kg": 0.0,
            "soil_temp_C": 60.0,
            "humidity_pct": 0.0,
            "blend_type": "Control",
        }
        response = self.client.post("/predict/yield", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertGreaterEqual(data["yield_g_per_plant"], 0.0)


if __name__ == "__main__":
    unittest.main()
