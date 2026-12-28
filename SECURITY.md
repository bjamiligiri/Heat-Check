# Security policy

Heat-Check is a hackathon prototype, not a clinical decision system. Use fictional medicine packaging for evaluations; do not upload prescriptions, names, patient identifiers or other private medical information.

## Reporting a vulnerability

Please report security concerns privately to the repository owner through GitHub's private vulnerability reporting feature if enabled. Do not publish API keys, private data, exploit payloads or personal medicine images in issues. If private reporting is unavailable, contact the repository owner privately before disclosing details.

## Secure deployment checklist

- Keep `GEMINI_API_KEY` exclusively on the server (Cloud Run Secret Manager or AI Studio Secrets). Never use a `VITE_` variable or commit a real `.env` file.
- Restrict the key to its intended Gemini API and project; rotate compromised keys immediately.
- Use a dedicated project and least-privilege service account. Set API quotas, budget alerts and a low maximum Cloud Run instance count; budgets are alerts, not hard spending limits.
- Enable GitHub dependency alerts, security updates, and private vulnerability reporting when available. Review dependency update PRs before merge.
- Keep image content and upstream response messages out of logs. Review your Gemini service's data-use and retention terms before accepting real-world photos.
- The extraction endpoint has process-local request and concurrency limits; they are not a distributed abuse-prevention system. Use gateway-level rate limits and monitoring before broader public use.
- Review the source and deployed configuration regularly. Neither successful builds nor GitHub security features establish clinical safety or regulatory compliance.
