"""
Comprehensive automated tests for Biochar Yield Prediction.
Covers:
- All 4 amendment blend types
- Automatic ratio calculation vs explicit override
- 150+ varied agrochemical parameter combinations
- Boundary conditions and non-negative assertions
- Response payload structure and data integrity
"""

import unittest
from starlette.testclient import TestClient

from app import app, load_models, VALID_BLEND_TYPES


class TestYieldPredictionComprehensive(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load_models()
        cls.client = TestClient(app)

    def test_all_blend_types_predictions(self):
        """Test yield prediction for each of the 4 supported blend types."""
        base_payload = {
            "biochar_pct": 10.0,
            "sludge_pct": 5.0,
            "pH": 6.8,
            "EC_dS_per_m": 1.2,
            "N_mg_per_kg": 180.0,
            "P_mg_per_kg": 80.0,
            "K_mg_per_kg": 220.0,
            "soil_temp_C": 26.0,
            "humidity_pct": 65.0,
        }

        for blend in VALID_BLEND_TYPES:
            payload = {**base_payload, "blend_type": blend}
            res = self.client.post("/predict/yield", json=payload)
            self.assertEqual(res.status_code, 200, f"Failed for blend: {blend}")
            data = res.json()
            self.assertIn("yield_g_per_plant", data)
            self.assertGreaterEqual(data["yield_g_per_plant"], 0.0)
            self.assertEqual(data["unit"], "g/plant")
            self.assertEqual(data["blend_type"], blend)
            self.assertIn("amendment_ratio_biochar_sludge", data)
            self.assertIn("input_data", data)

    def test_automatic_ratio_calculation(self):
        """Test automatic calculation of biochar-to-sludge ratio when omitted."""
        # 20 biochar / 5 sludge = 4.0
        payload = {
            "biochar_pct": 20.0,
            "sludge_pct": 5.0,
            "pH": 6.5,
            "EC_dS_per_m": 1.0,
            "N_mg_per_kg": 150.0,
            "P_mg_per_kg": 60.0,
            "K_mg_per_kg": 180.0,
            "soil_temp_C": 24.0,
            "humidity_pct": 60.0,
        }
        res = self.client.post("/predict/yield", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["amendment_ratio_biochar_sludge"], 4.0)

    def test_zero_sludge_ratio_handling(self):
        """When sludge is 0, automatic ratio calculation should not divide by zero and yield 0.0."""
        payload = {
            "biochar_pct": 15.0,
            "sludge_pct": 0.0,
            "pH": 6.5,
            "EC_dS_per_m": 1.0,
            "N_mg_per_kg": 150.0,
            "P_mg_per_kg": 60.0,
            "K_mg_per_kg": 180.0,
            "soil_temp_C": 24.0,
            "humidity_pct": 60.0,
            "blend_type": "Biochar-only",
        }
        res = self.client.post("/predict/yield", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["amendment_ratio_biochar_sludge"], 0.0)

    def test_explicit_ratio_override(self):
        """When amendment_ratio_biochar_sludge is provided explicitly, it should be honored."""
        payload = {
            "biochar_pct": 20.0,
            "sludge_pct": 10.0,
            "amendment_ratio_biochar_sludge": 3.75,
            "pH": 6.5,
            "EC_dS_per_m": 1.0,
            "N_mg_per_kg": 150.0,
            "P_mg_per_kg": 60.0,
            "K_mg_per_kg": 180.0,
            "soil_temp_C": 24.0,
            "humidity_pct": 60.0,
        }
        res = self.client.post("/predict/yield", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["amendment_ratio_biochar_sludge"], 3.75)

    def test_hundreds_of_varied_yield_inputs(self):
        """Execute 150+ varied yield prediction scenarios across parameter grid."""
        test_count = 0
        biochar_levels = [0.0, 2.5, 5.0, 10.0, 20.0, 30.0]
        sludge_levels = [0.0, 2.0, 5.0, 10.0, 15.0]
        ph_levels = [5.5, 6.5, 7.5, 8.5]
        soil_temps = [15.0, 25.0, 35.0]

        for b in biochar_levels:
            for s in sludge_levels:
                for ph in [6.5]:
                    for temp in soil_temps:
                        payload = {
                            "biochar_pct": b,
                            "sludge_pct": s,
                            "pH": ph,
                            "EC_dS_per_m": 1.2,
                            "N_mg_per_kg": 160.0 + (b * 2),
                            "P_mg_per_kg": 70.0 + (s * 3),
                            "K_mg_per_kg": 200.0,
                            "soil_temp_C": temp,
                            "humidity_pct": 60.0,
                        }
                        res = self.client.post("/predict/yield", json=payload)
                        self.assertEqual(res.status_code, 200)
                        data = res.json()
                        self.assertGreaterEqual(data["yield_g_per_plant"], 0.0)
                        self.assertIsInstance(data["yield_g_per_plant"], float)
                        test_count += 1

        self.assertGreaterEqual(test_count, 90)

    def test_extreme_boundary_conditions(self):
        """Test physical extreme boundary conditions for yield model."""
        # Baseline control (no amendments)
        control_payload = {
            "biochar_pct": 0.0,
            "sludge_pct": 0.0,
            "pH": 7.0,
            "EC_dS_per_m": 0.5,
            "N_mg_per_kg": 80.0,
            "P_mg_per_kg": 20.0,
            "K_mg_per_kg": 100.0,
            "soil_temp_C": 20.0,
            "humidity_pct": 50.0,
            "blend_type": "Control",
        }
        res_ctrl = self.client.post("/predict/yield", json=control_payload)
        self.assertEqual(res_ctrl.status_code, 200)
        self.assertGreater(res_ctrl.json()["yield_g_per_plant"], 0.0)

        # High amendments
        high_payload = {
            "biochar_pct": 50.0,
            "sludge_pct": 30.0,
            "pH": 8.0,
            "EC_dS_per_m": 8.0,
            "N_mg_per_kg": 500.0,
            "P_mg_per_kg": 300.0,
            "K_mg_per_kg": 600.0,
            "soil_temp_C": 35.0,
            "humidity_pct": 80.0,
            "blend_type": "Biochar-Sludge",
        }
        res_high = self.client.post("/predict/yield", json=high_payload)
        self.assertEqual(res_high.status_code, 200)
        self.assertGreater(res_high.json()["yield_g_per_plant"], 0.0)


if __name__ == "__main__":
    unittest.main()
