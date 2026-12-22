# Aletheia

Aletheia (ἀλήθεια) means truth. This bilingual Senior SDET portfolio explores a practical question: what evidence would change our mind about the way a system works?

## Static portfolio

Use Node 22.20 and `npm ci`, then `npm run dev`. Run `npm run check` for TypeScript, `npm run build` for OpenAPI validation code and the static Vite bundle, and `npm run preview` to serve `dist/`. After building, `npm run test:ui` exercises the bilingual navigation and labs in installed Chrome with external requests blocked.

React mounts one view per link. Start at [Labs](https://aletheia-qa.pages.dev/#lab), [Reports](https://aletheia-qa.pages.dev/#ci), [Projects](https://aletheia-qa.pages.dev/#projects) or [QA Lead](https://aletheia-qa.pages.dev/#release). Add `?lang=en` before the hash for English. The TypeScript views in `src/` reuse JavaScript lab and reporting engines. The CV is a separate React entry point. Shared buttons, links, segment groups, language controls, headings, panels and selects live in `src/ui.tsx`. Use primary for the main action and secondary for supporting actions. Use links for navigation. The DOM engines use the same data attributes through `src/runtime.js`. Shared materials and interaction states live in `src/ui.css`, with page layouts in the lower-priority CSS layer in `style.css`.

Eleven interactive examples run locally. They do not execute server tests, consume API tokens or dispatch CI jobs.

[Portfolio](https://aletheia-qa.pages.dev/) · [Profile](https://aletheia-qa.pages.dev/cv?lang=en) · [English CV](https://aletheia-qa.pages.dev/cv-en.pdf) · [CV en español](https://aletheia-qa.pages.dev/cv-es.pdf)

- [Backend](https://aletheia-qa.pages.dev/#backend) lets visitors inspect eight examples, change the event ID, key and expected HTTP status, and send repeat requests against in-memory state. Switching cases resets this state. No visitor request is sent to the booking service.
- [Contracts](https://aletheia-qa.pages.dev/#contracts) checks HTTP response bodies against the five OpenAPI schemas using standalone Ajv validators.
- [Performance](https://aletheia-qa.pages.dev/#performance-lab) separates a deterministic queue model from a real k6 run on the runner's loopback interface. The script runs 4 virtual users, 25 iterations each, one booking and one retry per iteration.
- [Trace AI](https://aletheia-qa.pages.dev/#ai) runs a quantized all-MiniLM-L6-v2 encoder in an opt-in Web Worker via ONNX Runtime Web. Serve the built directory over localhost or HTTPS for the model.

## Trace AI

The first analysis downloads about 35 MB of same-origin static assets. No inference API, keys, remote telemetry or log uploads are used. Unload the worker to release model memory. Browser caching depends on the device. WASM SIMD support is required.

The worker tokenizes logs with uncased WordPiece, mean-pools the non-padding tokens and normalizes each embedding. It ranks the closest example for each of four categories by cosine similarity. Scores are not probabilities. This is a semantic classifier, not a text generator. Thresholds are illustrative. The four demo fixtures are a smoke test, not a representative benchmark. An independent evidence check flags disagreements. Numeric error codes, negation, unfamiliar languages and mixed errors warrant human review.

Model source and licenses are listed in [NOTICE](trace/NOTICE.txt). The static build verifies the pinned SHA-256 hashes before copying the weights and vocabulary.

## Test evidence

The [Booking guide](https://aletheia-qa.pages.dev/#backend) shows one verified sample per HTTP scenario, using the first repetition for concurrency tests. The evidence steps carry only generated test UUIDs and four status/duration pairs in milliseconds (contract, two submissions, replay or third rejection). When available, the build embeds the first archived exchanges for each scenario. The page labels fields reconstructed from the verified summaries when no archive is present. Concurrent requests appear in submission order. Local replay does not contact the service.

Suite filters separate functional JUnit cases, the dedicated OpenAPI negative test and k6 measurements from the same CI workflow. Trace AI displays up to ten local four-example evaluations in memory, without storing user input in the dashboard.

The bilingual chart shows the last ten main runs at most, one bar per run using its latest attempt. Duration is measured from the recorded start to the last update. A selected run shows its own steps, assertions and saved exchanges. Earlier runs retain the evidence available when they ran.

The Booking job has read access. It exports synthetic requests using an allowlist of test fields. A separate main-only publish job has repository contents write permission and pushes one JSON file per run and attempt to `codex/booking-reports`. The browser fetches that file on demand, checking its run ID, attempt and revision before display. The archive covers test calls from JUnit and k6, excluding infrastructure and health checks.

The workflow extracts per-case JUnit counts (passed, failed, skipped) into the evidence job name. No raw logs or environment properties are copied. At build time, Pages reads public GitHub Actions metadata for main. If unavailable, it keeps the dated snapshot committed in `booking-report.js`. Run `node scripts/refresh.mjs` to update that snapshot locally. While the status panel is visible, the browser checks public GitHub Actions run and step metadata for main without credentials or a referrer. No input from labs is sent. The dated snapshot remains available offline or if rate limited.

## Booking service

From `backend/`, run `./mvnw -Dgroups=backend test` for functional cases or `./mvnw -Dgroups=contracts test` for the negative schema test. Use `.\\mvnw.cmd` on Windows. The standard verification command includes both tags. Load testing remains a separate k6 step.

The [Spring Boot lab](backend/README.md) runs HTTP integration tests against temporary PostgreSQL. With Java 21, run `cd backend` then `sh mvnw verify` or `.\mvnw.cmd verify` on Windows. The GitHub Actions workflow runs on a standard Ubuntu runner for backend changes and manual dispatches. Results are in the build log.

## Cloudflare Pages

Connect the repository through Git integration. Use the Free plan, production branch `main`, no framework, root directory at repository root, build command `node scripts/build.mjs` and output directory `dist`. No Functions, credentials, database or external AI service are needed. Publish only the output directory. Backend source is public in GitHub but not shipped with the static site.
