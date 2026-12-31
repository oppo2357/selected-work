import unittest
from copy import deepcopy
from preview import TERMS, URL, preview

class PreviewTests(unittest.TestCase):
    def setUp(self):
        self.sample = dict(sample=True, paid_route=URL, price_usdc=0.03,
            data=dict(requested_prefecture='tokyo', recent_earthquakes=[{}]*5,
                jma_weather_forecast=dict(area_name='東京地方', area_code='130010',
                    report_datetime='2026-12-18T05:00:00+09:00',
                    time_defines=['2026-12-18T05:00:00+09:00'], weathers_ja=['晴れ'])))
        self.quote = dict(x402Version=2, resource=dict(url=URL), accepts=[dict(TERMS)])

    def test_terms(self):
        for key in TERMS:
            with self.subTest(key=key):
                changed = deepcopy(self.quote)
                changed['accepts'][0][key] = 'changed'
                with self.assertRaises(ValueError):
                    preview(self.sample, changed)

    def test_wrong_region(self):
        self.sample['data']['requested_prefecture'] = 'osaka'
        with self.assertRaises(ValueError):
            preview(self.sample, self.quote)

    def test_ambiguous_quotes(self):
        self.quote['accepts'].append(dict(TERMS))
        with self.assertRaises(ValueError):
            preview(self.sample, self.quote)

    def test_output(self):
        result = preview(self.sample, self.quote)
        self.assertEqual(set(result), {'free_sample', 'quote_only'})
        self.assertEqual(result['free_sample']['japan_wide_earthquake_history_count'], 5)
        self.assertIs(result['quote_only']['payment_sent'], False)
        self.assertEqual(result['quote_only']['price_usdc'], '0.03')
        self.assertIn('osaka', result['quote_only']['requested_path'])
