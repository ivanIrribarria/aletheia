# Athene IA

Bilingual Senior SDET portfolio and booking concurrency lab.

## Static portfolio

Open `index.html` or run `node scripts/build.mjs` to prepare `dist/`. The frontend uses local assets and has no runtime dependencies. The Backend tab models one seat, two requests and a retry in browser memory. This is a sequential simulation. It does not execute the server tests, consume API tokens or dispatch CI jobs.

## Booking service

The [Spring Boot lab](backend/README.md) runs HTTP integration tests against temporary PostgreSQL. With Java 21, run `cd backend` then `sh mvnw verify` or `.\mvnw.cmd verify` on Windows. The GitHub Actions workflow runs on a standard Ubuntu runner for backend changes and manual dispatches. Results are in the build log.

## Cloudflare Pages

Connect the repository through Git integration. Use the Free plan, production branch `main`, no framework, root directory at repository root, build command `node scripts/build.mjs` and output directory `dist`. No Functions, credentials, database or external AI service are needed. Publish only the output directory. Backend source is public in GitHub but not shipped with the static site.
