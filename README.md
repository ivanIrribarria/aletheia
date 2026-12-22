# Aletheia

Aletheia (ἀλήθεια) means truth. This bilingual Senior SDET portfolio explores a practical question: what evidence would change our mind about the way a system works?

## Static portfolio

Open `index.html` or run `npm ci` and `npm run build` to compile the OpenAPI response validators and prepare `dist/`. Eleven interactive examples run locally. They do not execute server tests, consume API tokens or dispatch CI jobs.

[Portfolio](https://aletheia-qa.pages.dev/) · [Profile](https://aletheia-qa.pages.dev/cv?lang=en) · [English CV](https://aletheia-qa.pages.dev/cv-en.pdf) · [CV en español](https://aletheia-qa.pages.dev/cv-es.pdf)

- [Contracts](https://aletheia-qa.pages.dev/#contracts) checks HTTP response bodies against the five OpenAPI schemas using standalone Ajv validators.
- [Performance](https://aletheia-qa.pages.dev/#performance-lab) separates a deterministic queue model from a real k6 run on the runner's loopback interface. The script runs 4 virtual users, 25 iterations each, one booking and one retry per iteration.
- [AI evaluation](https://aletheia-qa.pages.dev/#ai) compares candidate answers with labeled fixtures and explicit evidence rules. This is a local evaluator with no generative model.

## Test evidence

The read-only workflow extracts per-case JUnit counts (passed, failed, skipped) into the evidence job name. No raw logs or environment properties are copied. At build time, Pages reads public GitHub Actions metadata for main. If unavailable, it keeps the dated snapshot committed in `booking-report.js`. Run `node scripts/refresh.mjs` to update that snapshot locally. Manual CI runs become visible on the next Pages build. No visitor requests GitHub data.

## Booking service

The [Spring Boot lab](backend/README.md) runs HTTP integration tests against temporary PostgreSQL. With Java 21, run `cd backend` then `sh mvnw verify` or `.\mvnw.cmd verify` on Windows. The GitHub Actions workflow runs on a standard Ubuntu runner for backend changes and manual dispatches. Results are in the build log.

## Cloudflare Pages

Connect the repository through Git integration. Use the Free plan, production branch `main`, no framework, root directory at repository root, build command `node scripts/build.mjs` and output directory `dist`. No Functions, credentials, database or external AI service are needed. Publish only the output directory. Backend source is public in GitHub but not shipped with the static site.
