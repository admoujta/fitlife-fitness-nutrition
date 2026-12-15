<a id="top"></a>

<div align="center">

<br />

# 🏋️‍♂️ FITLIFE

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
[![Platform](https://img.shields.io/badge/PLATFORMS-iOS_%7C_Android-64748B?style=flat-square)](#getting-started)

**[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Installation](#getting-started) · [Team Tasks](#-detailed-tasks-by-module) · [API Contract](#-api-contract-draft) · [Roadmap](#roadmap)**

</div>

---

## ✦ Overview

**FitLife** is a cross-platform fitness and nutrition companion designed to help users build consistent routines, organize workouts, log meals, and understand their progress in one place.

The project is being developed by a **five-member student team** as part of a mobile development course. It emphasizes practical mobile engineering, modular teamwork, and a clear separation between the React Native application and its Django backend.

> **The challenge:** Workout logs, food tracking, and progress records are often scattered across different tools. FitLife aims to bring these everyday activities into a single, easy-to-use mobile workflow.

### Our mission

Make it simpler to **plan**, **track**, and **review** healthy routines — without turning everyday fitness into a complicated process.

## ✦ Features

> The items below describe the **planned MVP**. They should not be interpreted as completed features; see [Development status](#development-status) for what is currently implemented.

| Area | Planned experience |
| :--- | :--- |
| 🔐 **Account & profile** | Sign up, sign in, manage personal details and fitness goals. |
| 🏋️ **Workout tracking** | Browse exercises and record sessions, sets, repetitions, and weights. |
| 🥗 **Nutrition journal** | Log meals and quantities; calculate estimated calories and macronutrients from food data. |
| 📊 **Progress dashboard** | Review activity history, workout consistency, and personal progress charts. |
| 📅 **Daily overview** | See key fitness and nutrition information at a glance. |
| 💾 **Local preferences** | Keep selected non-sensitive settings available on the device. |
| 🌐 **REST integration** | Exchange data between the mobile application and Django APIs. |

### What makes FitLife useful?

- **One connected experience** for fitness and nutrition instead of separate notes and trackers.
- **Progress you can understand** through simple history views and visual summaries.
- **Mobile-first interaction** for recording a session or meal when it happens.
- **Modular development** so different parts of the application can evolve independently.

---

## ✦ Architecture

```mermaid
flowchart TD
    U["User · iOS / Android"] --> M["React Native + Expo"]
    M --> N["React Navigation"]
    M --> S["Local preferences · planned"]
    M --> C["HTTP API client · planned"]
    C --> A["Django REST Framework · planned APIs"]
    A --> DB[("PostgreSQL · target")]
    A --> W["Fitness domain · planned"]
    A --> F["Nutrition domain · planned"]
    A --> P["Account domain · planned"]
```

**Technology decisions**

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| Mobile | React Native, Expo, JavaScript | Cross-platform app |
| Navigation | React Navigation | Screen and tab navigation |
| State | React Context + Hooks *(planned)* | Shared state and session management |
| API client | Axios *(planned)* | HTTP communication and error handling |
| Backend | Python, Django 5.2, Django REST Framework | REST services |
| Database | SQLite *(current local default)* → PostgreSQL *(planned)* | Application persistence |
| Authentication | JWT + secure device storage *(planned)* | Authenticated access |
| Collaboration | Git, GitHub | Branches, issues, reviews |

### Repository structure

```text
fitlife-fitness-nutrition/
├── assets/                  # App assets
├── src/
│   ├── navigation/          # React Navigation setup
│   └── screens/             # Initial placeholder screens
├── backend/
│   ├── config/              # Django settings and routing
│   ├── core/                # Initial Django application
│   ├── manage.py
│   └── requirements.txt
├── App.js                   # Mobile application entry component
├── index.js                 # Expo / React Native entry point
├── app.json                 # Expo configuration
├── package.json
├── package-lock.json
└── .gitignore
```

*The directory tree represents the scaffold tracked on `main` as verified on December 15, 2026. The `develop` branch currently contains the mobile scaffold but has not yet integrated the `backend/` folder. Contributors must verify their branch before following backend instructions.*

---

## ✦ Getting started

### Prerequisites

- Node.js and npm compatible with the project's Expo SDK
- Python compatible with Django 5.2
- Git
- Expo Go or a compatible development environment for testing the mobile app

### 1 — Clone the repository

```bash
git clone https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
```

### 2 — Run the mobile app

```bash
npm ci
npx expo start
```

Scan the terminal QR code using an appropriate Expo client, or follow the terminal instructions to launch an available simulator. The current app shows the **Accueil**, **Entraînements**, **Nutrition**, and **Progression** tabs with placeholder content.

### 3 — Run the Django backend

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate      # macOS / Linux
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

On **Windows**, activate the virtual environment with `.venv\Scripts\activate` (Command Prompt) or `.venv\Scripts\Activate.ps1` (PowerShell).

The initial Django development server runs at `http://127.0.0.1:8000/`. **The domain REST endpoints are not yet implemented**; the scaffold currently exposes the Django admin route. The backend is visible on `main` and `feature/backend-api` but must still be integrated into `develop`.

> **Development only:** Never deploy the scaffold's default development configuration as-is. Production settings must move secrets to environment variables, disable debug mode, configure allowed hosts, and secure the database and API.

---

## ✦ Development status

| Component | Status |
| :--- | :--- |
| Expo app bootstrapped | ✅ Initialized |
| React Navigation / 4-tab shell | ✅ Initialized |
| Django project scaffold (`main` / `feature/backend-api`) | ✅ Initialized |
| Core business APIs | 🛠️ Planned |
| Authentication and profile | 🛠️ Planned |
| Workout features | 🛠️ Planned |
| Nutrition features | 🛠️ Planned |
| Dashboard and statistics | 🛠️ Planned |
| PostgreSQL integration | 🛠️ Planned |
| Automated tests and API documentation | 🛠️ Planned |

The project is actively being developed. Status indicators describe **repository progress**, not product availability.

## ✦ Roadmap

- [x] Create the repository and initialize Expo.
- [x] Set up the initial mobile navigation.
- [x] Scaffold the Django backend on `main` / `feature/backend-api`.
- [ ] Integrate the reviewed backend changes into `develop`.
- [ ] Define the API contracts and database entities.
- [ ] Configure environment-based settings and PostgreSQL.
- [ ] Add account authentication and profile management.
- [ ] Develop workout tracking and exercise data.
- [ ] Develop the meal journal and nutrition calculations.
- [ ] Connect mobile screens to the REST API.
- [ ] Build the dashboard and progression views.
- [ ] Add validation, tests, error handling, and documentation.
- [ ] Prepare the final academic presentation.

---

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
**Team member names:** To be added after confirmation; each member should be linked to the appropriate GitHub account when confirmed.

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

> **Work assignment / Répartition des tâches.** This section is the implementation plan, not a claim that the items are finished. All unchecked items are pending verification. The source of this distribution is the team's FitLife task-selection document. Each member builds and tests their module and contributes to documentation. **The backend coordinator does not do the other four members' work.**

### 01 — Authentication & Profile · `feature/auth-profile`

**Mission:** Make sure each user can access only their own FitLife account and personal data.

**Mobile frontend**

- [ ] **AUTH-01 · Registration screen:** create `RegisterScreen` with email, password, confirmation, required-field checks, and user-friendly validation errors.
- [ ] **AUTH-02 · Login screen:** build `LoginScreen`, loading indicator, incorrect-credentials message, and navigation after login.
- [ ] **AUTH-03 · Profile screen:** display personal information and allow authorized profile updates, including relevant fitness preferences.
- [ ] **AUTH-04 · Session management:** implement a shared authentication context, logout, and protected navigation (authenticated / unauthenticated flows).
- [ ] **AUTH-05 · Secure device storage:** store access/refresh tokens using a secure solution such as Expo SecureStore; use AsyncStorage only for non-sensitive preferences.

**Backend and data**

- [ ] **AUTH-06 · Users and endpoints:** agree on user/profile fields and implement registration, token issuance/refresh, and profile read/update in coordination with member 5.
- [ ] **AUTH-07 · Permissions:** restrict profile data and authenticated endpoints to the correct user; never trust a user ID supplied by the mobile app alone.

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

**Mission:** Provide a clear daily food journal with transparent nutritional estimates.

**Mobile frontend**

- [ ] **NUT-01 · Food catalog:** list/search foods and display calories plus protein/carbohydrate/fat values **per 100 g**.
- [ ] **NUT-02 · Add food to a meal:** select meal type and date, enter portion size in grams, and confirm the entry.
- [ ] **NUT-03 · Daily food journal:** list the food entries by day and meal type, with edit/delete controls for the user's own entries.
- [ ] **NUT-04 · Daily totals:** display estimated calories and macronutrient totals, with clear units and empty states.

**Backend and data**

- [ ] **NUT-05 · Data models:** define `Food` and `MealEntry` and document the nutritional data source used for the catalog.
- [ ] **NUT-06 · Calculation rules:** calculate each nutrient as `(value per 100 g × quantity in g) / 100`, with consistent rounding and unit validation.
- [ ] **NUT-07 · API and test cases:** implement/integrate food search, meal CRUD and daily summary; test zero, negative, missing and unusually large quantities.

**Suggested files:** `src/screens/nutrition/FoodsScreen.js`, `AddMealScreen.js`, `MealJournalScreen.js`, `src/components/nutrition/`, `src/services/nutritionService.js`, and Django `nutrition/`.

**Acceptance criteria:** adding 150 g of a food updates the user's daily totals correctly; entries remain after reload; invalid portions produce useful errors. Nutrition values are estimates, not medical recommendations.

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

**Mission:** Supply the shared server foundation and make the five modules work together reliably.

**Server foundation**

- [ ] **API-01 · Django setup:** maintain `backend/config/`, the Django project, installed dependencies and a basic health endpoint (`GET /api/health/`).
- [ ] **API-02 · Database setup:** move from the temporary SQLite development default to PostgreSQL; prepare migrations, connection settings and reproducible setup instructions.
- [ ] **API-03 · Configuration and security:** use environment variables, documented `.env.example`, restricted `ALLOWED_HOSTS`, permissions, JWT integration and appropriate CORS configuration when required.
- [ ] **API-04 · Shared API standards:** agree on route naming, pagination where necessary, validation, status codes, error JSON and authentication contracts with members 1–4.

**Mobile integration**

- [ ] **API-05 · Shared HTTP client:** implement `src/services/api.js` with Axios, configurable base URL, request timeouts and standardized error handling.
- [ ] **API-06 · Auth and networking integration:** coordinate JWT refresh/storage with member 1 and verify how the iPhone or Android emulator reaches the local server.
- [ ] **API-07 · End-to-end integration:** help other members connect real screens to real endpoints, including loading, network errors and retry flows.

**Validation and delivery**

- [ ] **API-08 · Test coverage:** check health endpoint, authentication errors, model validation, ownership/authorization and at least one complete mobile → API → database → mobile scenario per module.
- [ ] **API-09 · Developer documentation:** provide `backend/requirements.txt`, `.env.example`, installation instructions, an API contract and example non-sensitive JSON responses.

**Suggested files:** `backend/config/settings.py`, `backend/config/urls.py`, `backend/core/views.py`, `backend/core/tests.py`, `backend/requirements.txt`, `backend/.env.example`, `src/services/api.js`, `docs/api.md`.

**Acceptance criteria:** a teammate can clone the repository, configure environment variables, run Django, call documented endpoints and reproduce an authenticated mobile-to-database flow. **Member 5 is the infrastructure/integration coordinator, not the sole developer of all domain endpoints.**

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

## ✦ API contract draft

These are **proposed endpoints**, not currently available features. Final routes and JSON schemas must be agreed by the team before implementation.

| Method | Route (proposal) | Owner | Purpose |
| :--- | :--- | :--- | :--- |
| GET | `/api/health/` | M5 | Service health check |
| POST | `/api/auth/register/` | M1 + M5 | Register account |
| POST | `/api/auth/token/` | M1 + M5 | Login / receive JWT |
| POST | `/api/auth/token/refresh/` | M1 + M5 | Refresh access token |
| GET / PATCH | `/api/profile/` | M1 | View / update own profile |
| GET | `/api/exercises/` | M2 | Exercise catalog |
| GET / POST | `/api/workouts/` | M2 | List and create workouts |
| GET / PATCH | `/api/workouts/{id}/` | M2 | Read or update own workout |
| GET | `/api/foods/` | M3 | Search foods |
| GET / POST | `/api/meals/` | M3 | List and log food entries |
| GET | `/api/nutrition/daily/` | M3 | Daily nutritional summary |
| GET | `/api/dashboard/` | M4 + M5 | Daily overview |
| GET | `/api/progress/` | M4 + M5 | Historical progress metrics |

**Example of the planned food calculation:** if an item contains 120 kcal and 8 g protein per 100 g, a 150 g entry contains approximately **180 kcal and 12 g protein**.

**Common API rules (to implement):** require authentication for private data; restrict records to their owner; use sensible HTTP statuses (`200`, `201`, `400`, `401`, `403`, `404`); return consistent validation errors; document units and date formats; never expose a real secret in response examples.

---

## ✦ Security & integration checklist

- [ ] Move Django `SECRET_KEY` from source control to an environment variable; rotate the exposed development key before further use. The existing repository contains a scaffold key and is **not production-ready**.
- [ ] Use environment-based `DEBUG` and `ALLOWED_HOSTS` settings; disable debug for deployments.
- [ ] Keep `backend/.env`, virtual environments, SQLite development database, `node_modules`, and `.expo` out of Git.
- [ ] Confirm JWT configuration, token expiration, refresh, logout and resource permissions with member 1.
- [ ] Keep JWT and other sensitive values out of `AsyncStorage` and `EXPO_PUBLIC_*` variables.
- [ ] Use HTTPS for remote deployments. Local HTTP is appropriate only for controlled development/testing.
- [ ] Review the root `AGENTS.md`: it currently prescribes Expo Router, while this academic project requires and already uses **React Navigation**.
- [ ] Review the existing `LICENSE`: its current copyright text belongs to the Expo project; do not present it as a finalized FitLife license until the team chooses one.

---

## ✦ Testing & acceptance plan

| Scenario | Minimum expected result | Main owner |
| :--- | :--- | :--- |
| New account / wrong password | Valid registration; clear login error | M1 |
| Missing/expired JWT | No private data returned; appropriate `401` | M1 + M5 |
| Empty exercises / workouts | Useful empty state; no crash | M2 |
| Save and reopen workout | Sets/repetitions/weights persist | M2 + M5 |
| Enter 150 g of food | Macros and calories calculated correctly | M3 |
| Invalid meal quantity | Form and API reject invalid entry | M3 + M5 |
| Empty progress history | Readable zero-data dashboard | M4 |
| Backend unavailable | Useful network error and retry | M4 + M5 |
| Reload app / sign out | Session and private data treated correctly | M1 + M5 |
| Full cross-module flow | Workout and meal records appear in summaries | All |

**Documentation to deliver:** technical guide, user guide, test report, team task sheet, GitHub PR history, and academic presentation (10–15 minutes). The professor's requirements call for **at least five functional screens**; the current four tabs are placeholders and do **not** yet satisfy that requirement.


---

## ✦ Quality & academic deliverables

The project targets the mobile development course requirements: **React Native, JavaScript, React Navigation, state management, REST API consumption, local storage, authentication, functional components, at least five functional screens, error handling, and Git/GitHub teamwork**.

Planned academic deliverables include the specifications document, repository, technical and user documentation, test report, and final presentation.

**Before considering a feature complete:**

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