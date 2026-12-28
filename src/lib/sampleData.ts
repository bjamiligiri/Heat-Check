import type { ExtractedLabel, WeatherHourlySample } from '../types/label';

export const SAMPLE_PACKAGING_ASSETS = [
  {
    id: 'sample-front',
    name: 'calm-relief-front.jpg',
    url: '/src/assets/images/sample_label_front_1798440795738.jpg',
    mimeType: 'image/jpeg',
  },
  {
    id: 'sample-back',
    name: 'calm-relief-back.jpg',
    url: '/src/assets/images/sample_label_back_1798440797006.jpg',
    mimeType: 'image/jpeg',
  },
];

export function getSamplePreset(lang: 'en' | 'hi'): ExtractedLabel {
  return {
    productName: 'Calm Relief Syrup — Oral Suspension · 100 mL',
    printedStorageInstructions:
      'Store below 25°C. Do not freeze. Keep bottle tightly closed and protect from direct sunlight.',
    minTempC: null,
    minTempInclusive: true,
    maxTempC: 25,
    maxTempInclusive: false, // "below 25°C" is strictly < 25°C
    doNotFreeze: true,
    doNotRefrigerate: null,
    qualitativeWarnings: [
      'Do not freeze',
      'Keep bottle tightly closed',
      'Protect from direct sunlight',
    ],
    expiryRaw: 'EXP 11/2027',
    expiryNormalized: '2027-11',
    isDemoPackaging: true,
    uncertainties:
      lang === 'hi'
        ? [
            '"Store below 25°C" को सख्ती से < 25°C (25.0°C बाहर) माना गया है।',
            'कोई संख्यात्मक न्यूनतम °C सीमा छपी नहीं है — "Do not freeze" को 0°C नहीं माना गया।',
            'यह एक काल्पनिक सैंपल प्रीसेट है; वास्तविक दवा के लिए लाइव स्कैन का उपयोग करें।',
          ]
        : [
            '"Store below 25°C" is treated strictly as < 25°C (25.0°C counts as outside the bound).',
            'No numeric lower °C limit is printed — "Do not freeze" is kept qualitative and never assumed to be 0°C.',
            'Loaded from the fictional sample preset; use live scan for real packaging.',
          ],
    processedImageCount: 0,
    sourceMode: 'sample_preset',
  };
}

/**
 * Reproducible fictional warm-day hourly weather samples (24 hours)
 * strictly for clearly-labeled Sample Mode previews — NEVER substituted
 * for live Open-Meteo API results.
 */
const SAMPLE_DAY_DATE = '2026-06-15';
const SAMPLE_DAY_TEMPS: Array<[number, boolean]> = [
  [21.4, false], // 00:00
  [20.8, false], // 01:00
  [20.3, false], // 02:00
  [19.9, false], // 03:00
  [19.6, false], // 04:00
  [20.1, false], // 05:00
  [21.5, true],  // 06:00
  [23.2, true],  // 07:00
  [25.0, true],  // 08:00 — exact boundary equality test point
  [26.8, true],  // 09:00
  [28.4, true],  // 10:00
  [29.7, true],  // 11:00
  [30.9, true],  // 12:00
  [31.6, true],  // 13:00
  [32.0, true],  // 14:00
  [31.4, true],  // 15:00
  [30.1, true],  // 16:00
  [28.5, true],  // 17:00
  [26.7, true],  // 18:00
  [25.0, false], // 19:00 — exact boundary equality test point
  [23.8, false], // 20:00
  [22.9, false], // 21:00
  [22.2, false], // 22:00
  [21.7, false], // 23:00
];

export const SAMPLE_MODE_HOURLY: WeatherHourlySample[] = SAMPLE_DAY_TEMPS.map(
  ([tempC, isDay], hour) => ({
    time: `${SAMPLE_DAY_DATE}T${String(hour).padStart(2, '0')}:00`,
    date: SAMPLE_DAY_DATE,
    hour,
    tempC,
    isDay,
  })
);
