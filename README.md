# Aletheia

Aletheia (ἀλήθεια) means truth. This bilingual Senior SDET portfolio explores a practical question: what evidence would change our mind about the way a system works?

## Static portfolio

Use Node 22.20 and `npm ci`, then `npm run dev`. Run `npm run check` for TypeScript, `npm run build` for OpenAPI validation code and the static Vite bundle, and `npm run preview` to serve `dist/`. After building, `npm run test:ui` exercises the bilingual navigation and labs in installed Chrome with external requests blocked.

React mounts one view per link. Start at [Labs](https://aletheia-qa.pages.dev/#lab), [Reports](https://aletheia-qa.pages.dev/#ci), [Projects](https://aletheia-qa.pages.dev/#projects) or [QA Lead](https://aletheia-qa.pages.dev/#release). Add `?lang=en` before the hash for English. The TypeScript views in `src/` reuse JavaScript lab and reporting engines. The CV is a separate React entry point. Shared buttons, links, segment groups, language controls, headings, panels and selects live in `src/ui.tsx`. Use primary for the main action and secondary for supporting actions. Use links for navigation. The DOM engines use the same data attributes through `src/runtime.js`. Shared materials and interaction states live in `src/ui.css`, with page layouts in the lower-priority CSS layer in `style.css`.

Fourteen interactive examples run locally. They do not execute server tests, consume API tokens or dispatch CI jobs.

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

## Component gallery and visual checks

Open [Components](https://aletheia-qa.pages.dev/#ui) from the footer. The bilingual gallery uses the production React primitives. Try `#ui/buttons`, `#ui/segments`, `#ui/forms`, `#ui/panels` and `#ui/status`. Copied JSX assumes imports from `src/ui.tsx` and React's `useState` for interactive examples. Samples run in memory.

After `npm ci`, install the pinned browser once with `npx playwright install chromium --only-shell`. Run `npm run test:visual` to build and compare 14 screenshots across 12 tests in Chromium at 1360×900 and 390×844. The suite blocks external requests and disables animation for repeatability. It runs locally on demand. The public site includes the visual lab’s selected screenshots and summary. Browser binaries, traces and the Playwright HTML report stay local.

Use `npm run visual:report` to open the local HTML report. Review expected, actual and diff images on failure. The comparison allows 40 differing pixels at a per-pixel threshold of 0.12. Missing references fail the check. Windows references are committed in `visual/baseline/win32`. Other operating systems require their own reviewed baselines due to font rendering differences.

For an intentional design change, use e.g. `npm run visual:update -- --grep buttons` to update just the relevant cases. Inspect changes and rerun `npm run test:visual` before committing references. Use `npm run visual:update` only when intentionally creating or replacing the full set.

## Visual Testing lab

[Visual Testing](https://aletheia-qa.pages.dev/#visual) shows a dated local run. On Windows, run `npm run visual:record` after installing the browser. The command builds the app, runs the same 12 tests in recording mode and builds again on success. Commit the reviewed files in `visual/evidence` to publish a new run. Normal comparisons and baseline updates do not publish results. A changed baseline invalidates the report until the next recording.

Recording uses the same screenshot buffer for Playwright's snapshot assertion and pixelmatch. Identical decoded images reuse the baseline. A zero count means no differences above the color threshold, even if raw pixels differ. Two extra captures deliberately recolor the sample button, one per viewport. They must exceed the limit and are excluded from suite totals. The reporter requires all 16 captures at their expected dimensions. Incomplete runs or changed dimensions require checking the local failure before replacing the report.

### QA Lead exercise

Open the [desktop](https://aletheia-qa.pages.dev/#visual/desktop/control) or [mobile](https://aletheia-qa.pages.dev/#visual/mobile/control) control. Treat both injected color changes as proposed designs. Each decision requires a reason. The [release review](https://aletheia-qa.pages.dev/#release) includes both controls and any recorded comparisons over the pixel limit. A rejection blocks the simulated release. Outstanding reviews or unchecked manual criteria leave it pending. The verdict also requires successful automatic checks. It is a simulation, never a deployment command.

The app keeps decisions and the checklist in session storage for this report, with an in-memory fallback. Changing a decision does not change the test outcome, approve a baseline, or deploy anything.

### Automatic evidence in QA Lead

[QA Lead](https://aletheia-qa.pages.dev/#release) shares the latest Booking run with Status & tests. It checks public read-only CI metadata while visible and provides a manual refresh. If unavailable, the UI labels the last known snapshot and its date. Each CI link targets that run and attempt. Manual confirmations are tied to the Booking attempt and local visual run. The two sources are independently dated and do not establish that the same commit was tested.

- Booking must finish successfully. Backend requires at least five last-seat, five idempotency and one invalid-request pass. The OpenAPI negative test must pass. Failures block and missing or skipped results stay pending.
- The bounded k6 scenario requires 200 HTTP requests, zero HTTP errors and failed checks, and p95 below 300 ms. Recovery and production capacity still require human evidence.
- The separate Playwright report must pass all 12 tests and 14 comparisons. Injected color controls belong to the human exercise only.
- Payments, authorization, recovery, critical end-to-end flows and rollback ownership are manual checks. Reviewers cannot toggle the automated results.

The local navigation suite exercises evidence links, loss of CI access, a running workflow, threshold failure, skipped and missing tests, failure and reset on a new attempt. Its fixtures are not part of the production site.

### Risk register and executive report

The bilingual QA Lead simulation uses a 5 × 5 likelihood and impact matrix. Select a cell and save a finding to register a risk. Defects use S1 to S4 severity. Open risks scoring 15–25 and S1/S2 defects block release. Scores 6–14 and S3 defects keep the decision pending. Lower findings remain visible for follow-up. Mitigation and resolution require a note. Reopening restores the original decision rule. Go is a recommendation for human approval only.

The register is per Booking attempt and visual report, stored in the tab session. Use fictional data. Download the executive report in the current language as a standalone HTML file and use browser print to save a PDF. It includes saved findings, owners, resolutions, test summaries, evidence links, manual confirmations and visual decisions. Links open Aletheia and require a connection. The download stays local and does not trigger a workflow.

### Local QA Lead assistant

Open [QA Lead](https://aletheia-qa.pages.dev/#release) and choose **Analyze evidence**. This optional action reuses Trace AI's same-origin MiniLM assets with a dedicated Web Worker. It matches up to 16 signals from open findings, rejected reviews and outstanding checks to eight bilingual risk topics. If all checks pass, the prompt for further investigation concerns recovery beyond the bounded load test. Scores are cosine similarities, not failure probabilities. The worker abstains for a top score below 0.45, a lead below 0.055 or a truncated token sequence. These are heuristic cutoffs. Up to three distinct matches are shown with their source and a follow-up check.

MiniLM is an encoder. The Go, No-Go or defer recommendation is drafted with bilingual templates from the full gate state. Suggestions never change gates, findings or manual decisions. The reviewer can record a justified simulated No-Go independently of the model, or a Go when the gates permit. Evidence changes invalidate the analysis and decision. Both are in memory until reload and can be included in the downloaded executive report. Model download failure leaves the manual path available. No reviewer text is sent to a model API.

### AI evaluation

[Evaluate the QA Lead assistant](https://aletheia-qa.pages.dev/#eval) runs the shared MiniLM worker, reference topics and abstention policy locally on demand. The 24 fixed synthetic inputs in `src/benchmark.ts` cover eight risk topics in English and Spanish plus eight cases with insufficient, negated or irrelevant evidence. Labels are withheld from the worker. Results stay in page memory. Review the error filters and expand a case to inspect its scores. These examples are a small diagnostic set, not an estimate of production performance.

- Precision counts correct topics divided by all non-abstained predictions. A dash means no predictions.
- False positive rate counts emitted topics on negative examples divided by eight. Correct abstention is its complement. Unnecessary abstention counts unanswered positive examples divided by sixteen.
- The independent numeric audit exercises the same gate evaluator and report fact builder on four synthetic releases. It compares emitted numbers to fixed expected values, including cases with no k6 or no CI report. Missing fields are counted separately. A deliberately incorrect p95 is checked outside the totals. The metric does not cover unrestricted prose or estimate the hallucination rate of a generative model.
- The lab does not change release gates, decisions, or model thresholds. Run `npm run build` and `npm run test:ui` for browser checks.

### Interactive threshold calibration

[Calibration](https://aletheia-qa.pages.dev/#calibration) and [AI evaluation](https://aletheia-qa.pages.dev/#eval) share one in-memory set of 24 MiniLM score vectors. Run either first. Moving the sliders applies the worker's classifier from `trace/decision.mjs` to those scores without requesting new inference. Similarity and top-two margin are cutoffs on model scores, not calibrated probabilities. Truncated inputs still abstain.

The chart sweeps 101 similarity thresholds from 0 to 1 at the selected margin. Precision is correct topics divided by predictions and is undefined when the model emits no predictions. False positive rate uses the eight negative examples. Coverage is the share of all 24 cases receiving a topic. Differences in percentage points and changed cases use the original QA Lead predictions as the reference. The two alternative presets illustrate tradeoffs only. Changes stay within the lab. Validate any candidate thresholds on independent examples before deployment.

## Booking integration labs

- Run `node backend/verify.mjs` to compare Booking parameters and flat response schemas against the frozen 0.1.0 consumer. The interactive contract lab uses the same rules. This is a targeted check, not a full OpenAPI compatibility engine.
- On main, the Booking workflow runs `backend/flow.py` against ephemeral loopback services. A real API transaction writes the booking and outbox row. A test harness drives the WireMock payment retry, RabbitMQ redelivery and Mailpit assertion using the same booking ID. This covers a disconnect after SMTP success, not recovery from an SMTP failure. No payment or notification service runs on Pages.
- The independent 30-second k6 scenario replays one booking with four virtual users. The global p95 threshold is 500 ms including setup. The chart excludes setup and groups retries by start time in five-second windows. The separate 200-request baseline keeps its 300 ms threshold.
- `node scripts/refresh.mjs` bundles dated results from the matching public archive. The simulation controls never launch CI. The extended labs show the build snapshot and do not change the QA Lead gates.
