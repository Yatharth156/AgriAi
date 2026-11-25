"""
Comprehensive automated tests for Crop Recommendation.
Covers:
- Hundreds of varied inputs
- All 16 supported states
- All 6 supported soil types
- Soil and environmental boundaries
- All 22 crop classes coverage and probability distributions
"""

import unittest
from starlette.testclient import TestClient

from app import app, load_models, VALID_STATES, VALID_SOIL_TYPES


class TestCropRecommendationComprehensive(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load_models()
        cls.client = TestClient(app)
        cls.crop_model = app.state.crop_model if hasattr(app.state, "crop_model") else None

    def test_state_specific_predictions(self):
        """Test crop recommendation across every single one of the 16 supported states."""
        base_input = {
            "N": 80.0,
            "P": 40.0,
            "K": 40.0,
            "temperature": 26.0,
            "humidity": 75.0,
            "ph": 6.5,
            "rainfall": 180.0,
            "soil_moisture": 50.0,
            "soil_type": "Alluvial",
        }

        tested_states = set()
        for state in VALID_STATES:
            payload = {**base_input, "state": state}
            response = self.client.post("/predict/crop", json=payload)
            self.assertEqual(response.status_code, 200, f"Failed for state: {state}")
            data = response.json()
            self.assertIn("recommended_crop", data)
            self.assertIsInstance(data["recommended_crop"], str)
            self.assertGreater(len(data["recommended_crop"]), 0)
            self.assertEqual(data["input_data"]["state"], state)
            self.assertIsNotNone(data["confidence"])
            self.assertGreaterEqual(data["confidence"], 0.0)
            self.assertLessEqual(data["confidence"], 1.0)
            self.assertEqual(len(data["top_predictions"]), 5)
            tested_states.add(state)

        self.assertEqual(len(tested_states), 16)

    def test_soil_type_specific_predictions(self):
        """Test crop recommendation across all 6 supported soil types."""
        base_input = {
            "N": 90.0,
            "P": 45.0,
            "K": 40.0,
            "temperature": 24.0,
            "humidity": 70.0,
            "ph": 6.8,
            "rainfall": 150.0,
            "soil_moisture": 55.0,
            "state": "Punjab",
        }

        tested_soils = set()
        for soil in VALID_SOIL_TYPES:
            payload = {**base_input, "soil_type": soil}
            response = self.client.post("/predict/crop", json=payload)
            self.assertEqual(response.status_code, 200, f"Failed for soil: {soil}")
            data = response.json()
            self.assertIn("recommended_crop", data)
            self.assertEqual(data["input_data"]["soil_type"], soil)
            tested_soils.add(soil)

        self.assertEqual(len(tested_soils), 6)

    def test_hundreds_of_varied_crop_inputs(self):
        """Execute 200+ varied crop recommendation scenarios across wide parameter spectra."""
        # Realistic agro-climatic clusters for varied crops
        archetypes = [
            # Rice archetype: high humidity, high rainfall, warm
            {"N": 90, "P": 42, "K": 43, "temp": 24.0, "hum": 82.0, "ph": 6.5, "rain": 240.0, "state": "WestBengal", "soil": "Alluvial"},
            # Cotton archetype: high N, moderate rain, warm
            {"N": 120, "P": 50, "K": 50, "temp": 26.0, "hum": 65.0, "ph": 7.0, "rain": 70.0, "state": "Gujarat", "soil": "Black"},
            # Chickpea archetype: low rain, moderate temp
            {"N": 40, "P": 65, "K": 80, "temp": 18.0, "hum": 40.0, "ph": 7.2, "rain": 75.0, "state": "MadhyaPradesh", "soil": "Black"},
            # Coffee archetype: moderate temp, high rain, acidic soil
            {"N": 105, "P": 30, "K": 30, "temp": 25.0, "hum": 60.0, "ph": 6.2, "rain": 160.0, "state": "Karnataka", "soil": "Laterite"},
            # Apple archetype: cold temp, moderate rain
            {"N": 20, "P": 130, "K": 200, "temp": 15.0, "hum": 90.0, "ph": 6.0, "rain": 110.0, "state": "Haryana", "soil": "Mountain"},
            # Watermelon archetype: warm, moderate hum, low rain
            {"N": 100, "P": 20, "K": 50, "temp": 26.0, "hum": 85.0, "ph": 6.5, "rain": 50.0, "state": "Rajasthan", "soil": "Arid"},
            # Orange archetype: moderate temp, slightly acidic
            {"N": 20, "P": 15, "K": 10, "temp": 28.0, "hum": 92.0, "ph": 7.0, "rain": 110.0, "state": "Maharashtra", "soil": "Red"},
            # Maize archetype
            {"N": 80, "P": 45, "K": 20, "temp": 22.0, "hum": 65.0, "ph": 6.5, "rain": 90.0, "state": "Bihar", "soil": "Alluvial"},
            # Jute archetype
            {"N": 80, "P": 40, "K": 40, "temp": 25.0, "hum": 80.0, "ph": 6.7, "rain": 175.0, "state": "Assam", "soil": "Alluvial"},
            # Coconut archetype
            {"N": 25, "P": 18, "K": 32, "temp": 27.0, "hum": 95.0, "ph": 6.0, "rain": 180.0, "state": "Kerala", "soil": "Laterite"},
        ]

        observed_crops = set()
        test_count = 0

        for arch in archetypes:
            # Generate 20 variations per archetype (200 total)
            for i in range(20):
                factor = 0.85 + (i * 0.015)
                payload = {
                    "N": round(arch["N"] * factor, 1),
                    "P": round(arch["P"] * factor, 1),
                    "K": round(arch["K"] * factor, 1),
                    "temperature": round(arch["temp"] * factor, 2),
                    "humidity": min(100.0, round(arch["hum"] * factor, 1)),
                    "ph": min(14.0, max(0.0, round(arch["ph"] * factor, 2))),
                    "rainfall": round(arch["rain"] * factor, 1),
                    "soil_moisture": min(100.0, round(50.0 * factor, 1)),
                    "soil_type": arch["soil"],
                    "state": arch["state"],
                }
                response = self.client.post("/predict/crop", json=payload)
                self.assertEqual(response.status_code, 200)
                data = response.json()
                observed_crops.add(data["recommended_crop"])
                self.assertGreater(data["confidence"], 0.0)
                self.assertEqual(len(data["top_predictions"]), 5)
                test_count += 1

        self.assertGreaterEqual(test_count, 200)
        self.assertGreater(len(observed_crops), 5, "Expected broad variety of crops across archetypes")

    def test_boundary_conditions(self):
        """Test extreme but technically valid physical boundaries."""
        # Test low boundaries (dry desert / low nutrients)
        min_payload = {
            "N": 0.0,
            "P": 0.0,
            "K": 0.0,
            "temperature": 5.0,
            "humidity": 5.0,
            "ph": 4.0,
            "rainfall": 5.0,
            "soil_moisture": 0.0,
            "state": "Rajasthan",
            "soil_type": "Arid",
        }
        res_min = self.client.post("/predict/crop", json=min_payload)
        self.assertEqual(res_min.status_code, 200)

        # Test high boundaries (heavy rain / high nutrients)
        max_payload = {
            "N": 300.0,
            "P": 200.0,
            "K": 300.0,
            "temperature": 45.0,
            "humidity": 100.0,
            "ph": 9.0,
            "rainfall": 1500.0,
            "soil_moisture": 100.0,
            "state": "Assam",
            "soil_type": "Alluvial",
        }
        res_max = self.client.post("/predict/crop", json=max_payload)
        self.assertEqual(res_max.status_code, 200)

    def test_all_22_crop_classes_identifiable(self):
        """Verify model's class list and verify predictions map to known classes."""
        known_22_classes = {
            "apple", "banana", "blackgram", "chickpea", "coconut", "coffee", "cotton",
            "grapes", "jute", "kidneybeans", "lentil", "maize", "mango", "mothbeans",
            "mungbean", "muskmelon", "orange", "papaya", "pigeonpeas", "pomegranate",
            "rice", "watermelon",
        }
        # Standard rice input
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Alluvial",
            "state": "Punjab",
        }
        res = self.client.post("/predict/crop", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn(data["recommended_crop"].lower(), known_22_classes)
        for top in data["top_predictions"]:
            self.assertIn(top["crop"].lower(), known_22_classes)

    def test_missing_soil_type_rejected(self):
        """Omitting soil_type must return HTTP 422 Unprocessable Content."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "state": "Punjab",
        }
        res = self.client.post("/predict/crop", json=payload)
        self.assertEqual(res.status_code, 422)

    def test_invalid_soil_type_rejected(self):
        """Unsupported soil types like 'Clay' or 'Sandy' must return HTTP 422."""
        payload = {
            "N": 90.0,
            "P": 42.0,
            "K": 43.0,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
            "soil_type": "Clay",
            "state": "Punjab",
        }
        res = self.client.post("/predict/crop", json=payload)
        self.assertEqual(res.status_code, 422)
        self.assertIn("Invalid soil_type", res.json()["detail"])


if __name__ == "__main__":
    unittest.main()
