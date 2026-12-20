<a id="top"></a>

<div align="center">

<br />

<img src="assets/brand/mark.png" width="88" alt="FitLife" />

# FITLIFE V3

**[Web demo on GitHub Pages](https://admoujta.github.io/fitlife-fitness-nutrition/)** · [Deployment guide](#github-pages)

The demo becomes available after the first deployment from `main`. While Django runs locally, the public site offers a read-only preview.

### TRAIN SMARTER · EAT BETTER · PROGRESS EVERY DAY

**Your workouts, nutrition, and personal progress — in one mobile experience.**

<br />

[![React Native](https://img.shields.io/badge/React_Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Django](https://img.shields.io/badge/Django-5.2-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/Django_REST_Framework-API-A30000?style=for-the-badge)](https://www.django-rest-framework.org/)

<br />

[![Project Status](https://img.shields.io/badge/STATUS-IN_DEVELOPMENT-F59E0B?style=flat-square)](#development-status)
[![Team](https://img.shields.io/badge/TEAM-5_STUDENTS-16A34A?style=flat-square)](#team--collaboration)
[![Platform](https://img.shields.io/badge/PLATFORMS-iOS_%7C_Android_%7C_Web-64748B?style=flat-square)](#getting-started)

**[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Installation](#getting-started) · [Team Tasks](#-detailed-tasks-by-module) · [API Reference](#-api-reference) · [Roadmap](#roadmap)**

</div>

---

## ✦ Overview

**FitLife** is a cross-platform fitness and nutrition companion designed to help users build consistent routines, organize workouts, log meals, and understand their progress in one place.

The project is being developed by a **five-member student team** as part of a mobile development course. It emphasizes practical mobile engineering, modular teamwork, and a clear separation between the React Native application and its Django backend.

> **The challenge:** Workout logs, food tracking, and progress records are often scattered across different tools. FitLife aims to bring these everyday activities into a single, easy-to-use mobile workflow.

### Our mission

Make it simpler to **plan**, **track**, and **review** healthy routines — without turning everyday fitness into a complicated process.


## Midnight Neon

**[FitLife V3 guide and screenshots](docs/fitlife-v3.md)** · [Original vector logo](assets/brand/fitlife.svg)

Open **Profile → Notifications** to schedule seven types of local reminders. Use **Nutrition → Scanner** to scan or enter a barcode, check the nutrients for your portion and add a meal. Product data comes from [Open Food Facts contributors](https://world.openfoodfacts.org/terms-of-use) under ODbL, with images under CC BY-SA. The [V3 deployment guide](docs/fitlife-v3.md) covers attribution, registration and mobile permissions.

[Auth integration and screenshots](docs/auth-integration.md) · [Before and after, setup and design system](docs/fitlife-v2.md) · [API reference](docs/api.md)

The authenticated app opens in dark mode. Use the header to select the light or system theme. The five tabs share the same Axios client and PostgreSQL data.

## ✦ Features

FitLife is an **in-progress mobile application** with integrated Fitness, Nutrition, Dashboard, Progression and Goals screens backed by Django and PostgreSQL.

| Area | Current implementation | Next step |
| :--- | :--- | :--- |
| 🔐 **Account & profile** | Registration, JWT login, personal profile, activity summary and reminder schedules | Native device verification |
| 🏋️ **Workout tracking** | Exercise filters, live sessions, recovery timer, set history, volume and weekly summary | Physical device testing (M2) |
| 🥗 **Nutrition journal** | French food search, barcode scanner, personal labels, favorites, meals and macros | Expand the reference food catalogue and validate on a real device (M3) |
| 📊 **Progress dashboard** | Personal goals, weight, hydration, milestones and 7/30/90-day analytics | Physical device testing (M4) |
| 💾 **Session handling** | Shared Axios client, automatic JWT refresh, logout and Expo SecureStore on native platforms | Native session restoration testing |
| 🌐 **REST integration** | Django REST Framework + PostgreSQL with health, JWT, Nutrition, Workouts and Goals APIs | Real-device validation |

### What makes FitLife useful?

- **One connected experience** for workouts, food tracking, and progress as modules are integrated.
- **Nutritional estimates** computed from per-100 g data, with portion-size validation and per-user meal records.
- **Mobile-first interface**, built with React Native, Expo, JavaScript, and JSX.
- **Modular development** with clear ownership, reviewable Pull Requests, and shared security infrastructure.

> **Scope note:** The five main screens communicate with the Django APIs, including the cross-module Expo Web workflow. Physical device acceptance is pending.


## ✦ Architecture

```mermaid
flowchart TD
    U["iOS / Android user"] --> M["React Native + Expo SDK 58"]
    M --> N["Expo Router"]
    M --> C["Shared Axios API client"]
    C --> T["JWT authentication + refresh"]
    C --> A["Django REST Framework"]
    T --> A
    A --> H["Health + auth endpoints"]
    A --> F["Nutrition app: foods, meals, daily totals"]
    A --> DB[("PostgreSQL 17 · Docker Compose")]
    A -.-> W["Workout domain · pending"]
    A -.-> P["Account/profile domain · pending"]
    A -.-> D["Progress/dashboard domain · pending"]
```

**Technology decisions**

| Layer | Technology | Current role |
| :--- | :--- | :--- |
| Mobile | React Native 0.88.2, React 19.3, Expo SDK 58, JavaScript/JSX | Cross-platform mobile app |
| Navigation | Expo Router | Protected routes, five tabs and profile |
| HTTP client | Axios | Centralized base URL, timeout, authorization, refresh, and errors |
| Credentials | Simple JWT + Expo SecureStore | Access token in memory, refresh token in secure native storage |
| Backend | Python, Django 5.2, Django REST Framework | Shared API infrastructure and Nutrition domain |
| Database | PostgreSQL 17 | Application persistence via Docker Compose; host port `5433` |
| Type checking | TypeScript + JSDoc | Checks JavaScript services with JSDoc |
| Collaboration | Git + GitHub | Module branches, Pull Requests into `develop` |

### Repository structure

```text
fitlife-fitness-nutrition/
├── assets/                  # Mobile assets
├── src/
│   ├── app/                 # Expo Router layouts and routes
│   ├── navigation/          # Protected stacks and floating tabs
│   ├── screens/
│   │   ├── auth/, profile/, dashboard/, progress/, workouts/
│   │   └── nutrition/       # Journal, barcode capture and product preview
│   ├── components/nutrition/
│   ├── reminders/           # Local schedules and platform adapters
│   └── services/            # Shared Axios client and API services
├── backend/
│   ├── config/              # Django configuration and routes
│   ├── accounts/            # Registration, personal profile and reminders
│   ├── core/                # Health and shared API tests
│   ├── nutrition/           # Foods, meals, scans and product cache
│   ├── progress/            # Goals, hydration, weight and analytics
│   ├── workouts/            # Exercises, sessions and sets
│   ├── .env.example         # Safe template; keep .env local
│   ├── manage.py
│   └── requirements.txt
├── docs/                    # API contract, setup and V3 screenshots
├── tests/                   # JavaScript unit and integration tests
├── compose.yaml             # PostgreSQL 17
├── App.js
├── index.js
├── app.json
├── .env.example             # Mobile API URL template
├── tsconfig.json            # JavaScript/JSDoc type checking
├── package.json
└── package-lock.json
```

<a id="getting-started"></a>

## ✦ Getting started

### Prerequisites

- Node.js and npm compatible with Expo SDK 58
- Python 3.13 (tested development environment) and a virtual environment
- Docker Desktop with Compose v2
- Git
- Expo Go compatible with this SDK or a configured Android/iOS development environment

### 1 — Clone and use the integration branch

```bash
git clone https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
git fetch origin
git switch develop
git pull --ff-only origin develop
```

Development and integration happen on `develop`; `main` is not the automatic target for feature work.

### 2 — Configure and start PostgreSQL

Create your local backend environment from the template:

```bash
cp backend/.env.example backend/.env
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Place a strong generated key in `DJANGO_SECRET_KEY`, choose a database password, and set `POSTGRES_PASSWORD` and `DATABASE_URL` consistently in `backend/.env`. The template requires user-specific values; the [backend setup guide](backend/README.md) explains URL-encoding and existing database volumes.

```bash
docker compose --env-file backend/.env up -d --wait db
docker compose --env-file backend/.env ps
```

PostgreSQL is available to the host at `127.0.0.1:5433`.

### 3 — Install and start Django

```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
cd backend
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8001
```

For Windows, activate `backend/.venv` with the appropriate `Scripts/activate` command.

Open `http://127.0.0.1:8001/api/health/` to check the API. The endpoint is public. The Nutrition API and `/api/auth/me/` require a valid JWT.

**Testing on a physical phone:** add your machine's current Wi-Fi IP to `ALLOWED_HOSTS` in the untracked `backend/.env`, then launch `python manage.py runserver 0.0.0.0:8001`. Keep development HTTP restricted to your trusted local network.

### 4 — Configure and launch Expo

From a **second terminal at the repository root** (not inside `backend/`):

```bash
npm ci
cp -n .env.example .env.local
```

For daily Expo Web development on macOS, run `./scripts/start-dev.sh` from the repository root after installing dependencies and applying migrations. It starts the project's PostgreSQL and Django, verifies the health and CORS response, and launches Metro on port 8081. Stop it with Ctrl+C. It can select a free API port if the preferred port 8001 is occupied.

Set `EXPO_PUBLIC_API_URL` in `.env.local` to the complete API root including the trailing slash:

| Environment | Example |
| :--- | :--- |
| iOS Simulator | `http://127.0.0.1:8001/api/` |
| Android Emulator | `http://10.0.2.2:8001/api/` |
| Physical device on same Wi-Fi | `http://YOUR_MAC_WIFI_IP:8001/api/` |

Then:

```bash
npx expo start --clear
```

Scan the QR code using a compatible Expo Go installation or open an available simulator. Restart Expo after changing `.env.local`. Verify the splash screen, platform icons, camera and local reminders in a fresh native build. Production bundles require an HTTPS API URL.

Create an account or sign in with a Django username and password. Open the avatar above the five tabs to edit your profile, review your activity, change the theme or sign out. A full web reload requires signing in again.

**Food catalog:** run `python manage.py seed_reference_foods` from `backend/` to import up to 67 USDA reference foods. Run `python manage.py seed_exercises` for 39 exercises. The command preserves existing records. [Data sources](docs/api.md)

### 5 — Run checks

From `backend/`, with the virtual environment active:

```bash
python manage.py check
python manage.py test
python manage.py makemigrations --check --dry-run
python manage.py migrate --check
```

From the **repository root**:

```bash
npx tsc --noEmit
npx expo lint
node --experimental-test-module-mocks --test tests/*.test.mjs
npx expo-doctor
npx expo export --platform all
```

The Pages integration passed 92 Django tests and 49 JavaScript tests. See [the V3 validation report](docs/fitlife-v3.md) for device limitations.

## GitHub Pages

[Deploy Expo Web](.github/workflows/deploy-pages.yml) checks pull requests into `develop` and `main`. Every push to `main` tests and exports the site, then publishes only `dist/` to [the project URL](https://admoujta.github.io/fitlife-fitness-nutrition/). Keep **Settings → Pages → Source** set to **GitHub Actions**. The `github-pages` deployment environment is restricted to `main`.

### Public preview

GitHub Pages serves the Web app. Django and PostgreSQL run separately. Without a public API URL, the welcome, registration and login screens are accessible in read-only mode. The forms accept no credentials. For full local testing, use the [development setup](#getting-started).

Run `npm ci` and `npm run build:pages` from the repository root with Node 26 to reproduce the Pages export. The build ignores local dotenv files. Only this command sets the [Expo base path](https://docs.expo.dev/guides/publishing-websites/#github-pages) to `/fitlife-fitness-nutrition`. Expo Router generates static HTML for direct links and reloads. The build copies the custom missing-route document to `404.html` and checks the asset paths. A reload of a private URL still requires signing in because the browser session is held in memory.

### Connect the public API

1. Deploy Django separately with HTTPS, `DEBUG=False`, an explicit API hostname in `ALLOWED_HOSTS` and the production settings described in [the backend guide](backend/README.md). Apply migrations and verify `/api/health/`. Production CORS accepts the origin `https://admoujta.github.io`. The repository path belongs only to the frontend URL.
2. Under **Settings → Secrets and variables → Actions → Variables**, add a **repository variable** named `EXPO_PUBLIC_API_URL` with the full HTTPS address ending in `/api/`. Use a public DNS hostname. This value is bundled into JavaScript. Keep database credentials, signing keys, tokens and passwords exclusively on the backend.
3. Select **Actions → Deploy Expo Web to GitHub Pages → Run workflow → main** after changing the variable, or push to `main`. The public API URL is read at build time.

With Django connected, the Web app can edit reminder preferences. Local notification delivery and testing require the mobile app. The scanner requests camera access on demand over HTTPS. Users can enter a barcode manually if the browser lacks camera access.

## ✦ Development status

**Integration branch, December 19, 2026**

| Component | Status | Evidence |
| :--- | :--- | :--- |
| Expo app + Expo Router | ✅ Integrated | Five-tab navigation and login |
| Django REST backend + PostgreSQL | ✅ Integrated | PR #5; Docker Compose |
| Shared JWT endpoints and permissions | ✅ Integrated | PR #5 |
| Axios client + native SecureStore | ✅ Integrated | PR #5 |
| Nutrition models, API, and mobile screen | ✅ Integrated | PR #7 |
| Nutrition fixes, migrations, type checks | ✅ Integrated | PR #12 |
| Registration/profile screens | ✅ Integrated | [M1 and V2](docs/auth-integration.md) |
| Exercise catalog and workouts | ✅ Integrated | PR #24 and PR #25 |
| Dashboard, goals, and charts | ✅ Integrated | PR #16 and PR #21 |
| Nutrition food catalog data | ✅ Initial reference catalogue | Optional USDA seed command |
| Full end-to-end mobile device validation | ⏳ Pending | Needs compatible device/simulator |

**Automated validation reported for PR #12:** 29/29 Django tests, 12/12 shared Axios tests, no TypeScript errors, no ESLint errors, and no outstanding model changes detected by `makemigrations --check --dry-run`.

These are historical validation results for PR #12. The latest integration verification is documented in its Pull Request. Real-device testing and the remaining account features are still required.


## ✦ Roadmap

- [x] Create the repository and initialize React Native + Expo.
- [x] Implement five protected tabs with Expo Router.
- [x] Integrate Django REST Framework into `develop` (PR #5).
- [x] Configure PostgreSQL 17, Docker Compose, and environment-based settings.
- [x] Deliver shared JWT login/refresh, health, `auth/me`, and API conventions.
- [x] Deliver shared Axios, secure session storage, retries/refresh, and tests.
- [x] Implement the Nutrition backend, meal journal screen, and calculation rules (PR #7).
- [x] Correct Nutrition tests, migrations, TypeScript, and React lint issues (PR #12).
- [x] Integrate registration, login screens, authenticated navigation, and profile (M1).
- [ ] Integrate exercise catalog, workout logging, and history (M2).
- [ ] Integrate goals, dashboard, and progress charts (M4).
- [ ] Populate and document the initial food catalog.
- [ ] Run complete cross-module integration and physical-device acceptance.
- [ ] Review npm advisories and deployment security requirements.
- [ ] Prepare final documentation and academic presentation.

## ✦ Team & collaboration

FitLife is developed by **five students**, with clear module ownership and shared responsibility for testing, documentation, and code review.

| Module | Scope | Working branch |
| :--- | :--- | :--- |
| **01 — Auth & Profile** | Registration, login, session and profile | `feature/auth-profile` |
| **02 — Fitness** | Exercise catalog, workouts and sets | `feature/workouts` |
| **03 — Nutrition** | Foods, meal entries, calorie estimates | `feature/nutrition` |
| **04 — Dashboard & UI/UX** | Dashboard, statistics, shared visual consistency | `feature/dashboard-progress` |
| **05 — Backend & Integration** | Django foundation, API conventions, integration support | `feature/backend-api` |

**Repository owner:** [@admoujta](https://github.com/admoujta)  
**Nutrition contribution:** [@mehdithegoat69](https://github.com/mehdithegoat69) (PR #7). Other team member names can be added when confirmed. Follow each contributor's commits and PRs for attribution.

### Contribution workflow

```mermaid
flowchart LR
    M[main] --> D[develop]
    D --> F[feature branch]
    F --> PR[Pull request + review]
    PR --> D
    D --> R[Validated release]
    R --> M
```

1. Start from the latest `develop` branch.
2. Create or switch to the branch assigned to your module.
3. Keep changes focused; commit frequently with clear messages.
4. Push the feature branch and open a pull request **into `develop`**.
5. Review and test changes before merging.
6. Merge validated updates from `develop` into `main` when the team is ready.

**Example:**

```bash
git fetch origin
git switch develop
git pull --ff-only origin develop
git switch -c feature/my-task
# Work on your files, then:
git add src/ backend/   # adjust paths to the files you changed
git commit -m "feat: describe the implemented change"
git push -u origin feature/my-task
```

> Never commit passwords, access tokens, local virtual environments, generated dependencies, or sensitive user data. For tasks, make GitHub Issues with small, verifiable acceptance criteria; open Pull Requests into `develop` and ensure members record their own commits.



---

## ✦ Detailed tasks by module

> **Work assignment / Répartition des tâches.** Checked items include work verified on this integration branch. Remaining items are tasks or acceptance checks, not completed claims. Each member owns and tests their module. **The backend coordinator does not develop the other four modules in their place.**

### 01 — Authentication & Profile · `feature/auth-profile`

**Mission:** Make sure each user can access only their own FitLife account and personal data.

**Mobile frontend**

- [x] **AUTH-01 · Registration screen:** create `RegisterScreen` with email, password, confirmation, required-field checks, and user-friendly validation errors.
- [x] **AUTH-02 · Login screen:** build `LoginScreen`, loading indicator, incorrect-credentials message, and navigation after login.
- [x] **AUTH-03 · Profile screen:** display personal information and allow authorized profile updates, including relevant fitness preferences.
- [x] **AUTH-04 · Session management:** implement a shared authentication context, logout, and protected navigation (authenticated / unauthenticated flows).
- [x] **AUTH-05 · Secure session UI integration:** connect the shared token store (already provided by M5) to the authentication context and protected navigation; never duplicate token storage.

**Backend and data**

- [x] **AUTH-06 · Registration and profile endpoints:** define user/profile fields, registration and self-service profile operations. JWT token issuance, refresh, and `auth/me` are already implemented by M5.
- [x] **AUTH-07 · Permissions:** restrict profile data and authenticated endpoints to the correct user; never trust a user ID supplied by the mobile app alone.

**Suggested files (create only when needed):** `src/screens/auth/LoginScreen.js`, `src/screens/auth/RegisterScreen.js`, `src/screens/profile/ProfileScreen.js`, `src/context/AuthContext.js`, `src/services/authService.js`, and a dedicated Django `accounts/` app.

**Acceptance criteria:** a user can register, sign in, reopen the app with an existing session, edit their own profile, and sign out; invalid inputs and unauthorized requests are handled; happy-path and failure tests are documented.

### 02 — Fitness & Workouts · `feature/workouts`

**Mission:** Let users record meaningful workout data and consult their training history.

**Mobile frontend**

- [ ] **FIT-01 · Exercise catalog:** browse exercises with muscle-group filters and text search; show clear exercise details.
- [ ] **FIT-02 · Workout session flow:** create/start a session, add exercises, end a session, and display a success confirmation.
- [ ] **FIT-03 · Set logging:** record repetitions, weight, duration where relevant, and the selected exercise; validate nonnegative values.
- [ ] **FIT-04 · Workout history:** list completed sessions, view their details, and show a useful empty state for new users.

**Backend and data**

- [ ] **FIT-05 · Data models:** coordinate `Exercise`, `WorkoutSession`, and `WorkoutSet` fields, relationships, migrations, and data ownership with member 5.
- [ ] **FIT-06 · REST operations:** implement or integrate exercise listing, session creation/retrieval, set logging and relevant edits.
- [ ] **FIT-07 · Ownership and tests:** ensure a user cannot read or modify another user's workout history; test invalid weights, repetitions, and missing exercises.

**Suggested files:** `src/screens/fitness/ExercisesScreen.js`, `WorkoutSessionScreen.js`, `WorkoutHistoryScreen.js`, `src/components/fitness/`, `src/services/workoutService.js`, and Django `workouts/`.

**Acceptance criteria:** a real authenticated user can create a workout, save its sets, close it, reopen its history, and see the persisted data from the server after restarting the application.


### 03 — Nutrition & Calories · `feature/nutrition`

**Status:** ✅ **Integrated into `develop`**, via [PR #7](https://github.com/admoujta/fitlife-fitness-nutrition/pull/7). Integration fixes followed in [PR #12](https://github.com/admoujta/fitlife-fitness-nutrition/pull/12).

**Mobile frontend**

- [x] **NUT-01 · Food catalog search:** show food names and calories/macronutrients per 100 g.
- [x] **NUT-02 · Meal form:** select meal type, date, food, and portion size in grams.
- [x] **NUT-03 · Daily journal:** list entries by date, with edit and delete controls for the user's own entries.
- [x] **NUT-04 · Daily totals:** display calories, protein, carbohydrates, and fat, including loading, empty, error, and refresh states.

**Backend and data**

- [x] **NUT-05 · Models:** `Food` and `MealEntry`, migrations, and Django admin.
- [x] **NUT-06 · Calculation rules:** `(value per 100 g × quantity in g) / 100`, Decimal rounding and portion validation.
- [x] **NUT-07 · REST and permission tests:** food search/details, meal CRUD, date filtering, daily summary, and per-user isolation.
- [ ] **NUT-08 · Catalog data:** populate an approved food dataset and document its provenance.
- [ ] **NUT-09 · Mobile acceptance:** verify the complete authenticated workflow on a physical device or simulator with native session restoration.

**Actual files:** `backend/nutrition/`, `src/screens/nutrition/NutritionScreen.js`, `src/components/nutrition/`, and `src/services/nutritionService.js`.

**Existing endpoints:** `GET /api/nutrition/foods/`, `GET /api/nutrition/foods/{id}/`, `GET/POST /api/nutrition/entries/`, `GET/PATCH/DELETE /api/nutrition/entries/{id}/`, `GET /api/nutrition/summary/`.

**Validation evidence:** PR #12 reports 29 successful Django tests, migration consistency, zero TypeScript/ESLint errors, and API checks. Nutrition values are nutritional estimates, not medical recommendations.

### 04 — Dashboard, Progress & UI/UX · `feature/dashboard-progress`

**Mission:** Turn workout and nutrition data into a consistent, useful user experience.

**Mobile frontend and design**

- [ ] **DASH-01 · Design system:** define color tokens, typography, spacing, reusable cards/buttons, and a coherent responsive layout.
- [ ] **DASH-02 · Home dashboard:** show an authenticated user's daily workout status and nutrition summary using real API data.
- [ ] **DASH-03 · Progress screen:** visualize session history and progress over time with readable charts and accessible labels.
- [ ] **DASH-04 · Goals:** allow users to view or edit basic personal goals agreed with member 1 and present the relevant progress indicator.
- [ ] **DASH-05 · UI states:** provide skeleton/loading, empty, error and retry states; test both a new user and a user with history.

**Backend and data**

- [ ] **DASH-06 · Aggregation contract:** define the dates, totals and units expected from the backend together with members 2, 3 and 5.
- [ ] **DASH-07 · Metrics verification:** confirm charts and totals come from persisted workouts and meals, never hardcoded production data; test different dates and missing entries.

**Suggested files:** `src/screens/dashboard/HomeScreen.js`, `src/screens/dashboard/ProgressScreen.js`, `src/components/common/`, `src/components/dashboard/`, `src/constants/theme.js`, `src/services/dashboardService.js`.

**Acceptance criteria:** dashboard and charts show consistent values with workouts and meals, work on small screens, and handle the empty/loading/error scenarios without crashing.


### 05 — Backend, REST API & Integration · `feature/backend-api`

**Status:** ✅ **Shared infrastructure integrated** via [PR #5](https://github.com/admoujta/fitlife-fitness-nutrition/pull/5). All five modules share the same API client.

**Server foundation**

- [x] **API-01 · Django setup:** project configuration, shared DRF defaults, and public `GET /api/health/`.
- [x] **API-02 · Database setup:** PostgreSQL 17 with Docker Compose, environment-based database URL, migrations, and setup guidance.
- [x] **API-03 · Configuration and security:** protected JWT signing settings, explicit `ALLOWED_HOSTS`, environment templates, and secure deployment defaults.
- [x] **API-04 · Shared API standards:** health, JWT, `auth/me` contracts, authentication/permission defaults, error and status documentation.

**Mobile integration**

- [x] **API-05 · Shared HTTP client:** Axios, configurable `EXPO_PUBLIC_API_URL`, timeout, centralized error handling, refresh retry.
- [x] **API-06 · Authentication infrastructure:** token refresh and Expo SecureStore on iOS/Android; shared session lifecycle functions.
- [x] **API-07 · Web integration** covers every domain with real Django and PostgreSQL data.

**Validation and delivery**

- [ ] **API-08 · Cross-module acceptance:** browser flows are verified. Device testing remains pending.
- [x] **API-09 · Developer documentation:** `backend/README.md`, environment templates, installation, `docs/api.md`, and shared HTTP client tests.

**Shared exports:** `api`, `publicApi`, `login`, `clearSession`, and `onSessionExpired` from `src/services/api.js`.

**Module boundary:** M5 owns the shared platform and integration, **not** the domain features assigned to M1–M4.

### Responsibility matrix

| Deliverable | Lead | Collaborators | Evidence expected |
| :--- | :--- | :--- | :--- |
| Register / login / profile | M1 | M5 | Screens + authenticated API tests |
| Exercise catalog / workout logging | M2 | M5 | Saved session + history screenshot |
| Foods / meal journal / calculations | M3 | M5 | Sample calculation + persisted entries |
| Dashboard / progress / shared UI | M4 | M2, M3, M5 | Charts with real test data + empty state |
| Django / PostgreSQL / API client | M5 | M1–M4 | Documented setup + successful end-to-end test |
| Documentation, tests, GitHub evidence | All | All | Issues, PRs, commits, test report |

### Shared definition of done

A task is **done** only when its implementation runs, inputs and failures are validated, access is appropriately protected, at least one realistic use case has been tested, the relevant documentation is updated, and the Pull Request has been reviewed and merged into `develop`.

---


## ✦ API reference

The paths below reflect the integration branch. For the shared authentication contract, token handling, and errors, see [`docs/api.md`](docs/api.md). URLs include a final slash.

### Available now

| Method | Route | Owner | Authentication / purpose |
| :--- | :--- | :--- | :--- |
| GET | `/api/health/` | M5 | Public API health |
| POST | `/api/auth/register/` | M1 | Public registration |
| GET / PATCH | `/api/profile/` | M1 | JWT, personal profile |
| POST | `/api/auth/token/` | M5 | Public; `username` + `password` → JWT pair |
| POST | `/api/auth/token/refresh/` | M5 | Public; refresh token → access token |
| GET | `/api/auth/me/` | M5 | JWT; current user's id, username, email |
| GET | `/api/nutrition/foods/` | M3 | JWT; food catalog, optional `?search=...` |
| GET | `/api/nutrition/foods/{id}/` | M3 | JWT; food details |
| GET / POST | `/api/nutrition/entries/` | M3 | JWT; own meal journal and new entries; optional `?date=YYYY-MM-DD` |
| GET / PATCH / DELETE | `/api/nutrition/entries/{id}/` | M3 | JWT; own meal entry only |
| GET | `/api/nutrition/summary/` | M3 | JWT; daily totals, optional `?date=YYYY-MM-DD` |

**Calculation:** for 150 g of a food containing 120 kcal and 8 g of protein per 100 g, the estimate is **180 kcal and 12 g protein**. Nutrient totals use decimal arithmetic; HTTP JSON renders calculated values as JSON numbers.

**Food catalog note:** the schema and endpoints exist, but the repository does not automatically seed food records.

See [the API reference](docs/api.md) for Workouts, analytics, hydration, weight and goal endpoints.

## ✦ Security & integration checklist

- [x] Keep Django and JWT signing secrets in environment variables, with safe deployment defaults.
- [x] Use explicit `DEBUG` and `ALLOWED_HOSTS`; never set wildcard hosts.
- [x] Keep `backend/.env`, `.env.local`, virtual environments, local data, `node_modules`, and `.expo` out of Git.
- [x] Implement shared JWT expiration, refresh, authorization header, and protected API defaults.
- [x] Keep native refresh tokens in Expo SecureStore, not AsyncStorage or `EXPO_PUBLIC_*`.
- [x] Enforce own-record access on Nutrition meal endpoints.
- [x] Integrate M1 login UI, registration, profile, and authenticated navigation with the shared session API.
- [x] Validate ownership permissions for workouts, goals, meals, hydration, weight and profiles.
- [ ] Use HTTPS, independent production signing keys, and production-ready secret management for any deployment; review rate limiting.
- [ ] Review the three moderate npm advisories in the SVG dependency chain when compatible versions are available.
- [ ] Confirm license and AI/coding instructions remain appropriate for the academic project.

> Local HTTP to Django is intended only for a trusted development network. The current state is **not a production deployment**.


## ✦ Testing & acceptance plan

| Scenario | Current evidence / next acceptance | Main owner |
| :--- | :--- | :--- |
| JWT login, refresh, and protected `auth/me` | Implemented; covered in shared backend tests | M5 |
| Wrong password / expired JWT | API tests and Chrome login flow | M1 + M5 |
| Food math for 150 g | Implemented; Decimal and JSON assertions | M3 |
| Invalid meal quantity and per-user isolation | Implemented; Django tests | M3 |
| Date changes and stale Nutrition requests | Implemented; abort and loading/error handling | M3 |
| Save and review a completed workout | Chrome and PostgreSQL | M2 |
| Dashboard for an empty/new user | Verified in Chrome | M4 |
| Full logged-in mobile flow | Web verified, device acceptance pending | All |

### Automated validation

Results for the FitLife V3 branch on PostgreSQL and Expo SDK 58

| Check | Reported result |
| :--- | :--- |
| Django `manage.py check` | Passed |
| Django `manage.py test` | **92/92 passing** |
| Django `makemigrations --check --dry-run` | **No changes detected** |
| TypeScript `npx tsc --noEmit` | **0 errors** |
| ESLint `npx expo lint` | **0 errors** |
| JavaScript tests | **49/49 passing** |
| Expo Web / iOS / Android | Production bundles exported |
| Physical device / simulator execution | **Not yet validated** |

Use the commands in [Getting started](#getting-started) to reproduce the checks. Do not confuse bundle generation with a successful physical-device test.

**Academic deliverables:** specifications, technical and user guides, documented test results, GitHub PR history, contribution evidence, and final presentation. The app includes five functional tabs and dedicated account screens.

## ✦ Quality & academic deliverables

The project targets the mobile development course requirements: **React Native, JavaScript, React Navigation, state management, REST API consumption, local storage, authentication, functional components, at least five functional screens, error handling, and Git/GitHub teamwork**.

Planned academic deliverables include the specifications document, repository, technical and user documentation, test report, and final presentation.

**Before considering the entire app complete:**

- Verify its key user flow on a mobile device or simulator.
- Validate API responses and error cases.
- Add or update relevant tests and documentation.
- Ensure another teammate has reviewed the pull request.

---

<div align="center">

### 💚 BUILT TO MAKE EVERY STEP COUNT

**FITLIFE** · Move consistently. Eat mindfully. Track what matters.

Made as a collaborative mobile development project.

[Back to top](#top)

</div>
