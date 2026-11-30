import importlib.util
from pathlib import Path
import time
import unittest

spec = importlib.util.spec_from_file_location('bridge', Path(__file__).resolve().parents[1] / 'backend/server.py')
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)


class CrowdTests(unittest.TestCase):
    def setUp(self):
        bridge.STATE.update(count=None, observed_at=None, received_at=None)
        bridge.CONFIG['simulation_enabled'] = False

    def test_levels_and_common_source(self):
        for count, level in [(0, 'baja'), (5, 'baja'), (6, 'media'), (15, 'media'), (16, 'alta')]:
            bridge.accept({'count': count})
            self.assertEqual(bridge.snapshot()['level'], level)
            self.assertEqual(bridge.snapshot(), bridge.snapshot())

    def test_invalid_and_old_measurements(self):
        for count in [True, -1, 2.5, '3', None]:
            with self.assertRaises(ValueError):
                bridge.accept({'count': count})
        with self.assertRaises(ValueError):
            bridge.accept({'count': 3, 'observed_at': time.time() - 100})

    def test_fallback_and_recovery(self):
        self.assertIsNone(bridge.snapshot()['count'])
        bridge.CONFIG['simulation_enabled'] = True
        self.assertEqual(bridge.snapshot()['source'], 'simulation')
        bridge.accept({'count': 2})
        self.assertEqual(bridge.snapshot()['source'], 'detector')
        bridge.STATE['observed_at'] -= 100
        self.assertEqual(bridge.snapshot()['source'], 'simulation')
