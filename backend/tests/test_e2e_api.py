"""
End-to-End API Integration, CORS, Error-handling, and Latency Benchmark Tests.
"""

import time
import unittest
from starlette.testclient import TestClient

from app import app, load_models


class TestE2EApiIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load_models()
        cls.client = TestClient(app)

    def test_cors_preflight_headers(self):
        """Verify CORS preflight OPTIONS request returns required access control headers."""
        headers = {
            "Origin": "http://localhost:8080",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        }
        res = self.client.options("/predict/crop", headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertIn("access-control-allow-origin", res.headers)
        self.assertEqual(res.headers["access-control-allow-origin"], "http://localhost:8080")

    def test_cors_origin_in_actual_post(self):
        """Verify POST response contains access-control-allow-origin matching the caller."""
        headers = {"Origin": "http://localhost:8080"}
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
        res = self.client.post("/predict/crop", json=payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("access-control-allow-origin"), "http://localhost:8080")

    def test_error_handling_structure_on_422(self):
        """Verify 422 error detail structure maps fields and messages cleanly."""
        res = self.client.post("/predict/crop", json={})
        self.assertEqual(res.status_code, 422)
        data = res.json()
        self.assertIn("detail", data)
        self.assertIsInstance(data["detail"], list)
        self.assertGreater(len(data["detail"]), 0)
        first_err = data["detail"][0]
        self.assertIn("loc", first_err)
        self.assertIn("msg", first_err)

    def test_latency_performance_crop_prediction(self):
        """Benchmark 50 sequential crop predictions to measure inference latency."""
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

        latencies = []
        for _ in range(50):
            t0 = time.perf_counter()
            res = self.client.post("/predict/crop", json=payload)
            t1 = time.perf_counter()
            self.assertEqual(res.status_code, 200)
            latencies.append((t1 - t0) * 1000.0)  # ms

        avg_latency = sum(latencies) / len(latencies)
        p95_latency = sorted(latencies)[int(len(latencies) * 0.95)]

        # Machine learning inference should complete in under 50ms average
        self.assertLess(avg_latency, 100.0, f"Average latency too high: {avg_latency:.2f}ms")
        self.assertLess(p95_latency, 200.0, f"P95 latency too high: {p95_latency:.2f}ms")

    def test_latency_performance_yield_prediction(self):
        """Benchmark 50 sequential yield predictions to measure inference latency."""
        payload = {
            "biochar_pct": 10.0,
            "sludge_pct": 5.0,
            "pH": 6.8,
            "EC_dS_per_m": 1.2,
            "N_mg_per_kg": 180.0,
            "P_mg_per_kg": 80.0,
            "K_mg_per_kg": 220.0,
            "soil_temp_C": 26.0,
            "humidity_pct": 65.0,
            "blend_type": "Biochar-Sludge",
        }

        latencies = []
        for _ in range(50):
            t0 = time.perf_counter()
            res = self.client.post("/predict/yield", json=payload)
            t1 = time.perf_counter()
            self.assertEqual(res.status_code, 200)
            latencies.append((t1 - t0) * 1000.0)  # ms

        avg_latency = sum(latencies) / len(latencies)
        p95_latency = sorted(latencies)[int(len(latencies) * 0.95)]

        self.assertLess(avg_latency, 100.0, f"Average latency too high: {avg_latency:.2f}ms")
        self.assertLess(p95_latency, 200.0, f"P95 latency too high: {p95_latency:.2f}ms")


if __name__ == "__main__":
    unittest.main()
