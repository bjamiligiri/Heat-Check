# Heat-Check

### Every medicine has a storage instruction. Make it easier to understand and act on.

**Developed by J. Bhanu Chandra** · Health track · Gemini 4 Sprints, Hyderabad · December 2026

Heat-Check is a mobile-friendly medicine storage awareness prototype. It combines packaging-label extraction, historical weather and a transparent temperature-exposure model to help households understand whether their storage conditions may have crossed a medicine label's stated limits. It also helps people plan ahead and share an understandable report with a pharmacist.

> **A risk estimate, not a lab test.** Heat-Check cannot determine medicine potency, stability or whether a medicine is safe to take. Ask a qualified pharmacist if unsure.

## The problem

Storage instructions can be printed in tiny text, and many people do not know how much heat a medicine may have encountered on a shelf, in a kitchen, in a handbag or in a parked car. Weather is also unpredictable. Heat-Check translates the label and a modeled storage history into practical, understandable awareness.

## What it does

1. Scan the front and back of a fictional sample package or enter confirmed label details. Gemini Vision extracts the printed medicine name, storage instructions, numeric limits, qualitative warnings and expiry date. The user checks the result before proceeding.
2. Select a city, storage location and time window. Open-Meteo provides historical weather; storage scenarios use explicit, illustrative assumptions rather than indoor measurements.
3. See the number of days outside or within the printed temperature limits, unknown days when evidence is incomplete, and comparison with other storage scenarios.
4. Preview today's remaining hours and tomorrow's forecast to anticipate possible storage excursions, or copy a report for discussion with a pharmacist.

English and Hindi are supported. Sample Mode offers a fictional, repeatable demonstration without a model call.

## How the technology fits together

```mermaid
flowchart LR
    A[Label photos] --> B[Server-side Gemini Vision]
    B --> C[User confirms label]
    D[City and storage scenario] --> E[Open-Meteo weather + forecast]
    C --> F[Deterministic exposure calculation]
    E --> F
    F --> G[Daily summary and storage comparisons]
    G --> H[Pharmacist discussion report]
```

- **Frontend:** React, TypeScript, Vite, responsive Tailwind CSS design.
- **Backend:** Express, server-side Gemini API integration and Open-Meteo requests.
- **Trustworthy calculations:** explicit strict/inclusive bounds, separate qualitative warnings (including “do not freeze”), clear date ranges and unknown-day states. No invented thresholds or clinical verdicts.
- **Storage scenarios:** bedroom shelf = outdoor temperature; kitchen = outdoor +4°C; handbag = outdoor +3°C; parked car = outdoor +15°C during daylight; refrigerator = constant assumed 5°C. These are deliberately simplified scenarios, not measurements or validated thermal models.

## Run locally

Use Node.js 24 or a compatible current Node.js runtime with TypeScript support.

```bash
npm install
cp .env.example .env
# Configure GEMINI_API_KEY locally, never commit it.
npm run dev
```

Open the locally reported URL. A real Gemini key with access to the configured model is needed for live photo extraction; fictional Sample Mode does not require one. Live weather needs internet access.

For a production build:

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

Cloud Run should use a compatible Node runtime, server-side secrets, HTTPS, a low maximum instance count and a port provided by the platform. See [SECURITY.md](SECURITY.md) before public deployment.

## Demo checklist

- Start with the fictional sample medicine label; confirm an explicit upper bound such as strictly below 25°C.
- Select Hyderabad and a recent date range, then compare bedroom shelf and parked car.
- Show the day-based outcome, alternative modeled storage conditions, forecast and pharmacist report.
- Test a missing limit or incomplete weather: the app should report uncertainty, not invent reassurance.

Weather changes; the demo is about a reproducible workflow, not a predetermined number of risky days.

## Privacy and limitations

Images are sent to Gemini for extraction in Live Mode; Heat-Check does not intentionally retain uploaded photos on its server. Do not upload sensitive personal or medical information. Provider data-use and retention terms apply. The product does not diagnose, prescribe, recommend starting/stopping treatment, or guarantee suitability of any medicine. Weather is not a measurement of the medicine itself, and estimated historical/forecast conditions do not establish stability.

Weather data: [Open-Meteo](https://open-meteo.com/) · [Data attribution and license](https://open-meteo.com/en/license).

Gemini is used for label extraction, not as the authority on whether medicine should be taken.

**Creator:** J. Bhanu Chandra. Independently developed for the Gemini 4 Sprints Hyderabad health track; technology references do not imply endorsement or affiliation.
