# Athene IA

Bilingual Senior SDET portfolio and booking concurrency lab.

## Static portfolio

Open `index.html` or run `node scripts/build.mjs` to prepare `dist/`. Eleven interactive examples run locally with synthetic inputs. They do not execute server tests, consume API tokens or dispatch CI jobs.

## Test evidence

The read-only workflow extracts per-case JUnit counts (passed, failed, skipped) into the evidence job name. No raw logs or environment properties are copied. At build time, Pages reads public GitHub Actions metadata for main. If unavailable, it keeps the dated snapshot committed in `booking-report.js`. Run `node scripts/refresh.mjs` to update that snapshot locally. Manual CI runs become visible on the next Pages build. No visitor requests GitHub data.

## Booking service

The [Spring Boot lab](backend/README.md) runs HTTP integration tests against temporary PostgreSQL. With Java 21, run `cd backend` then `sh mvnw verify` or `.\mvnw.cmd verify` on Windows. The GitHub Actions workflow runs on a standard Ubuntu runner for backend changes and manual dispatches. Results are in the build log.

## Cloudflare Pages

Connect the repository through Git integration. Use the Free plan, production branch `main`, no framework, root directory at repository root, build command `node scripts/build.mjs` and output directory `dist`. No Functions, credentials, database or external AI service are needed. Publish only the output directory. Backend source is public in GitHub but not shipped with the static site.
