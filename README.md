# MovieDex

> Discover. Collect. Review. Build Your Own Movie Universe.

MovieDex is a full-stack movie discovery and personal
collection management web application developed for the
Web Application Programming course at the
Romanian-American University.

The application combines a shared movie catalog,
personal watchlists, movie collections, community reviews,
user profiles, and an administration dashboard.

It is designed to provide an engaging collecting experience
while demonstrating relational database design, REST API
development, authentication, authorization, server-side
validation, and secure file handling.

---

## 1. Design Concept

MovieDex reimagines a traditional movie watchlist as an
interactive digital movie encyclopedia.

Inspired by futuristic collectible cards and holographic
interfaces, the application provides:

- A futuristic dark-themed interface.
- Collectible movie cards with unique catalog numbers.
- Interactive movie archive animations.
- Expandable community review archives.
- Personalized digital Collector ID cards.
- Holographic movie creation and editing interfaces.
- Live movie poster previews.
- Responsive layouts and interactive feedback.

The objective is to combine functional movie management
with an immersive and personalized user experience.

---

## 2. Key Features

### Authentication

- User registration.
- User login and logout.
- Session persistence across page refreshes.
- Password hashing.
- User and administrator roles.

### Movie Discovery

- Browse the shared movie catalog.
- Search for movies by title.
- Filter movies by genre.
- View movie details and community reviews.
- Add movies to a personal watchlist.

### Personal Watchlist

- Save movies for future viewing.
- Remove movies from the watchlist.
- Mark movies as watched.
- Transfer watched movies to the personal collection.

### Movie Collection

- Maintain a collection of watched movies.
- Manage collected movies.
- Create, update, and delete personal reviews.
- View personal ratings and review history.

### Community Reviews

- Read reviews published by other users.
- Rate watched movies.
- Write and update personal reviews.
- Delete owned reviews.
- Prevent duplicate reviews for the same movie.

### User Profile

- View personal account information.
- Update profile information.
- Upload a personalized avatar.
- Restore the default avatar.
- View personal collection statistics.
- Display a personalized digital Collector ID.

### Administration Dashboard

- Create new movies.
- Update existing movie information.
- Delete movies from the shared catalog.
- Upload movie posters.
- Provide external poster URLs.
- Preview movie cards before saving.
- Search and filter the movie catalog.
- Refresh movie views after catalog changes.

---

## 3. Application Screens

MovieDex contains eight distinct application views.

| Screen | Purpose |
| --- | --- |
| Landing | Project introduction and entry point |
| Login | User authentication |
| Sign Up | New account registration |
| Discover | Movie discovery and catalog browsing |
| Watchlist | Personal list of movies to watch |
| Collection | Watched movies and personal reviews |
| My Profile | Account information and avatar management |
| Admin Dashboard | Administrator-only movie management |

Additional interfaces include movie detail modals,
review dialogs, profile editing panels, movie creation
and editing panels, and deletion confirmation dialogs.

---

## 4. User Roles and Permissions

The application implements two user roles.

| Action | User | Admin |
| --- | --- | --- |
| Browse movie catalog | Yes | Yes |
| Search and filter movies | Yes | Yes |
| Manage own watchlist | Yes | Yes |
| Manage own collection | Yes | Yes |
| Read community reviews | Yes | Yes |
| Manage own reviews | Yes | Yes |
| Update own profile | Yes | Yes |
| Upload own avatar | Yes | Yes |
| Access admin dashboard | No | Yes |
| Create movies | No | Yes |
| Update movies | No | Yes |
| Delete movies | No | Yes |
| Upload movie posters | No | Yes |

Personal data is intended to remain restricted to its
owner. Administrator privileges apply to catalog
management and do not automatically grant unrestricted
access to another user's private account information.

Authorization must be enforced by the backend, not
solely by frontend navigation or hidden buttons.

---

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 |
| Build Tool | Vite 8 |
| Programming Language | JavaScript |
| Styling | CSS |
| Backend Runtime | Node.js |
| Backend Framework | Express 5 |
| Database | SQLite |
| Password Hashing | bcrypt |
| Authentication | JSON Web Tokens (JWT) |
| Session Transport | HTTP cookies |
| File Upload | Multer |
| Input Validation | Validator and custom validation |
| Environment Configuration | dotenv |
| Automated Testing | Node.js Test Runner |
| Version Control | Git and GitHub |

The project implements its own authentication,
authorization, database operations, and application
business logic without relying on hosted authentication
services.

---

## 6. System Architecture

MovieDex follows a client-server architecture.

```mermaid
flowchart TD
    U[Regular User]
    A[Administrator]
    F[React Frontend]
    API[REST API]
    B[Express Backend]
    AUTH[Authentication and Authorization]
    VAL[Server-side Validation]
    DB[(SQLite Database)]
    FS[Avatar and Poster Storage]

    U --> F
    A --> F
    F <-->|JSON and FormData| API
    API --> B
    B --> AUTH
    AUTH --> VAL
    VAL --> DB
    VAL --> FS
```

### Frontend

The React frontend manages application views,
interactive components, form validation, API requests,
loading states, and user feedback.

### Backend

The Express backend manages authentication,
authorization, request validation, database operations,
and file uploads.

### Database

SQLite stores user accounts, movie information,
reviews, and personal movie records.

### File Storage

Uploaded avatars and movie posters are stored in
dedicated upload directories. Their corresponding
paths are referenced by database records.

### API Communication

The frontend communicates with the backend using
HTTP requests and JSON responses.

File uploads use multipart/form-data requests.

During development, Vite proxies API and upload
requests to the backend server.

---

## 7. Database Design

The database contains four related entities.

```mermaid
erDiagram
    USERS ||--o{ MOVIES : creates
    USERS ||--o{ REVIEWS : writes
    MOVIES ||--o{ REVIEWS : receives
    USERS ||--o{ USER_MOVIES : manages
    MOVIES ||--o{ USER_MOVIES : references

    USERS {
        integer id PK
        text username UK
        text email UK
        text password
        text role
        text avatar
    }

    MOVIES {
        integer id PK
        text title
        text director
        integer release_year
        text genre
        text description
        text poster_url
        integer user_id FK
    }

    REVIEWS {
        integer id PK
        integer rating
        text comment
        integer user_id FK
        integer movie_id FK
    }

    USER_MOVIES {
        integer id PK
        integer user_id FK
        integer movie_id FK
        text status
        datetime created_at
    }
```

The relationship diagram represents the intended
application relationships. Some foreign-key columns
are nullable in the current SQLite schema.

### Users

Stores account information, password hashes,
user roles, and avatar references.

### Movies

Stores movie titles, directors, release years,
genres, descriptions, poster URLs, and creator references.

### Reviews

Stores user-generated movie ratings and comments.

Each review references a user and a movie.

### User Movies

Represents the relationship between users and movies.

The status field distinguishes between:

- watchlist
- watched

This entity supports both personal watchlists
and watched movie collections.

### Data Integrity

The database implements:

- Primary keys and foreign keys.
- Unique usernames and email addresses.
- Unique user/movie combinations in personal lists.
- A unique index preventing duplicate reviews.
- Rating constraints between 1 and 5.
- Watchlist status constraints.
- Foreign key enforcement.
- A movie deletion trigger that removes related
  reviews and personal movie records.

Database definitions are located in
`backend/database.js`.

Database migration logic is located in
`backend/migrate.js`.

---

## 8. REST API Reference

All application API routes use the `/api` prefix.

### Authentication and Profile

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/register | Public |
| POST | /api/login | Public |
| POST | /api/logout | Public |
| GET | /api/me | Authenticated |
| PATCH | /api/profile | Owner |
| POST | /api/profile/avatar | Owner |
| DELETE | /api/profile/avatar | Owner |

### Movies

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/movies | Authenticated |
| POST | /api/movies | Admin |
| PATCH | /api/movies/:id | Admin |
| DELETE | /api/movies/:id | Admin |

The movie listing endpoint supports search and
genre query parameters.

### Reviews

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/movies/:id/reviews | Authenticated |
| POST | /api/movies/:id/reviews | Authenticated |
| PATCH | /api/reviews/:id | Owner |
| DELETE | /api/reviews/:id | Owner |

Review creation is restricted by the application's
watched-movie and duplicate-review rules.

### Personal Movie Lists

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/watchlist | Owner |
| POST | /api/watchlist | Owner |
| PATCH | /api/watchlist/:movieId | Owner |
| DELETE | /api/watchlist/:movieId | Owner |

### Poster Upload

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/uploads/poster | Admin |

The poster upload endpoint accepts a multipart file
using the field name `poster`.

Supported poster formats:

- JPEG
- PNG
- WebP

Maximum poster size: 5 MB.

The endpoint returns a stored poster URL that can
be associated with a movie record.

The API reference describes the intended access
policy. Final security verification is tracked
separately.

---


## 9. Installation and Setup

### Prerequisites

- Node.js (tested with v26.13.0).
- npm (tested with v11.20.0).
- Git.

### Quick Start

From the project root, run these four commands:

```bash
npm run setup
npm run configure
npm run seed
npm start
```

Open the application at http://localhost:3000.

These commands:

1. Install all dependencies using the committed lockfiles.
2. Generate a local environment file and a unique JWT secret.
3. Initialize the SQLite database and populate demo data.
4. Build the frontend and start the integrated Express server.

The configuration script preserves an existing `.env` file.

Run the seed command only when preparing a fresh
development or evaluation database.

For subsequent launches, simply run `npm start`.

### Development Mode

The frontend and backend can also run separately
using the `dev:frontend` and `dev:backend` npm scripts.

Development addresses:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

### Environment Variables

The environment template is located at `backend/.env.example`.

| Variable | Purpose |
| --- | --- |
| PORT | Backend listening port |
| CLIENT_URL | Allowed frontend origin |
| JWT_SECRET | JWT signing secret |
| DB_FILE | SQLite database location |
| NODE_ENV | Application environment |

The actual `.env` file must never be committed.

### Integrated Deployment

Express serves both the REST API and the built
React frontend through a single server.

After initial setup, the entire application can
be launched with one command: `npm start`.

The startup procedure has been tested using a fresh
local project copy without an existing environment
file, database, installed dependencies, or frontend build.

Public HTTPS deployment has not been verified.

---

## 10. Demo Accounts and Seed Data

The development seed script provides:

- Two administrator accounts.
- Two regular user accounts.
- Twenty movie records.
- Sample watchlist entries.
- Sample watched movie entries.
- Sample reviews.

### Development Demo Accounts

| Role | Email |
| --- | --- |
| Admin | admin1@example.com |
| Admin | admin2@example.com |
| User | demo1@example.com |
| User | demo2@example.com |

Development demo password:

`MovieDexDemo2026!`

These are demonstration credentials for the course
evaluation environment only.

They must not be reused for personal accounts or
unrestricted production administrator accounts.

The seed script is located at `backend/seed.js`.

Database initialization and demo data generation
are included in the Quick Start procedure.

Do not reseed an existing database without reviewing
the seed script and backing up existing data.

---

## 11. Testing and Quality Assurance

### Automated Backend Tests

The automated test suite includes:

- `backend/tests/movieCrud.test.js`
- `backend/tests/security.test.js`
- `backend/tests/securityEnvironment.js`

Run the tests from the project root:

```bash
npm test
```

The movie CRUD tests use an isolated copy of the
development database.

The security tests initialize a separate temporary
database with seeded evaluation data.

Temporary backend servers and databases are used
to avoid modifying the original development database.

The latest recorded automated test result was
50 passed and 0 failed on December 25, 2026.
The latest test run completed in 1591.58 ms.

### Automated Test Coverage

| Category | Passed |
| --- | ---: |
| Authentication and administrator access | 6 |
| Input validation | 9 |
| Movie CRUD operations | 8 |
| Related data and deletion integrity | 7 |
| Additional security tests | 20 |
| Total | 50 |

The additional security tests cover authentication,
role-based authorization, review ownership,
invalid image content, unsafe poster URLs,
invalid movie data, incorrect login credentials,
registration validation, avatar content validation,
JWT tampering and expiration, logout cookie removal,
and login rate limiting.

### Additional Poster API Testing

Twelve additional API checks were performed for:

- Unauthenticated upload rejection.
- Unauthorized user upload rejection.
- Administrator poster upload.
- Uploaded file retrieval.
- Missing file rejection.
- Unsupported file type rejection.
- Invalid image content rejection.
- Oversized file rejection.
- Unexpected upload field rejection.
- Movie creation with an uploaded poster.
- Movie update with an uploaded poster.
- Movie deletion.

All twelve checks passed on December 18, 2026.

These checks were executed separately and are not
included in the current automated test count.

### Frontend Integration Testing

On December 25, 2026, ten regular-user and ten
administrator browser checks passed before the
latest backend security changes.

Functional browser testing covered:

- Authentication and navigation.
- Movie discovery and filtering.
- Watchlist management.
- Collection management.
- Review creation, editing, and deletion.
- Profile and avatar management.
- Administrator movie CRUD operations.
- Poster upload and preview.
- File and URL validation.
- Error handling and duplicate request prevention.
- Catalog synchronization.
- Poster display.

### Frontend Production Build

Run the following from the project root:

```bash
npm run build
```

Latest build results recorded on December 25, 2026:

| Metric | Result |
| --- | --- |
| Vite version | 8.4.5 |
| Modules transformed | 66 |
| CSS bundle | 105.39 kB |
| JavaScript bundle | 315.43 kB |
| Build time | 178 ms |
| Build status | Passed |

### Dependency Security

All 22 direct dependencies are pinned to exact versions.

Dependency lockfiles are maintained for the root,
backend, and frontend packages.

The latest npm audit checks reported zero known
dependency vulnerabilities across all three packages.

The backend dependency adjustments were followed
by successful automated tests and frontend builds.

Login rate limiting uses express-rate-limit 8.7.6.

### Verification Status

On December 25, 2026, the current development
snapshot was tested in a fresh temporary project copy.

Verified results include:

- Automatic environment configuration.
- Preservation of an existing environment file.
- Fresh database initialization and seeding.
- All 40 automated tests passing in the earlier fresh copy.
- Successful frontend production build.
- Successful integrated backend server startup.

Subsequent security improvements were verified by
50 passing automated tests and a successful build.

Cross-platform compatibility, public HTTPS deployment,
and browser regression testing after the latest
security changes remain unverified.

Successful tests and dependency audits do not
establish that the application is free of
security vulnerabilities.

---

## 12. The 19/20 Challenge

MovieDex was developed with the course's
19/20 Challenge requirements in mind.

### Functional Requirements

| ID | Requirement | MovieDex Implementation |
| --- | --- | --- |
| F1 | User accounts | Registration, login, logout, sessions |
| F2 | At least two roles | User and administrator |
| F3 | Related database entities | Four relational entities |
| F4 | Full CRUD on two entities | Movies, reviews, personal lists |
| F5 | Private per-user data | Profile, watchlist, collection |
| F6 | User-generated content | Community reviews |
| F7 | Database-backed search | Movie search and genre filtering |
| F8 | File uploads | Avatars and movie posters |

All eight functional areas have been implemented.

Final security and eligibility checks must be
completed before submission.

### Additional Requirements

| Requirement | Current Evidence |
| --- | --- |
| At least six application views | Eight views |
| At least eight data endpoints | Twenty API routes overall |
| At least four authenticated data endpoints | Seventeen protected routes |
| At least three server-validated forms | Registration, login, profile, movies and reviews |
| Real database | SQLite |
| Custom backend | Express |
| Seed data | Four demo accounts and twenty movies |
| At least ten automated tests | Fifty passed |
| At least three access control tests | Authentication, role and ownership tests passed |
| Contributions from all team members | Git history confirms contributions |
| README.md | Quick Start and verification evidence |
| SECURITY.md | Prepared; final security review pending |
| Environment example | Prepared and tracked in Git |
| Dependency pinning | All 22 direct dependencies pinned |
| Secret management | Automatic JWT secret generation and ignored local environment file |
| One-command startup or public HTTPS URL | Integrated startup using npm start |

---

## 13. Project Structure

```text
MovieDex/
├── README.md
├── SECURITY.md
├── TESTING.md
├── REQUIREMENTS.md
├── package.json
├── package-lock.json
├── .gitignore
│
├── scripts/
│   └── configure.cjs
│
├── backend/
│   ├── .env.example
│   ├── package-lock.json
│   ├── database.js
│   ├── migrate.js
│   ├── seed.js
│   ├── server.js
│   ├── package.json
│   ├── routes/
│   │   ├── auth.js
│   │   ├── movies.js
│   │   ├── reviews.js
│   │   ├── uploads.js
│   │   └── watchlist.js
│   └── tests/
│       ├── movieCrud.test.js
│       ├── security.test.js
│       └── securityEnvironment.js
│
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── public/
    └── src/
        ├── App.jsx
        ├── api/
        ├── components/
        ├── data/
        ├── pages/
        └── utils/
```

Runtime database files, local environment files,
and newly uploaded images are intended to remain
outside version control.

---

## 14. Team

MovieDex is a collaborative university project.

- Yena Kim
- Filip Armasu
- Amaria

All three team members have contributed through Git.

The final contribution summary will be confirmed
by the team before submission.

---


## 15. Security Documentation

The application uses server-side authentication,
role-based authorization, ownership checks,
input validation, and file upload restrictions.

Security mechanisms, threat models, implementation
locations, and recorded verification results are
documented in `SECURITY.md`.

Additional security measures include:

- Automatic generation of a unique JWT signing secret.
- Preservation of existing environment configuration.
- Exact dependency version pinning.
- Committed dependency lockfiles.
- Isolated security testing environments.
- Registration input type validation and email normalization.
- Password length validation with a 72-byte bcrypt limit.
- Case-insensitive duplicate email detection.
- Avatar file signature validation before disk storage.
- IP-based login rate limiting: 10 failed attempts per
  15-minute window, returning HTTP 429 when exceeded.
- Automated rejection of tampered and expired JWTs.
- Automated verification of logout cookie removal.

The latest automated test suite passed all 50 tests.

The latest npm audit checks reported zero known
dependency vulnerabilities across the root,
backend, and frontend packages.

Testing evidence is available in `TESTING.md`.
Challenge requirements are mapped in `REQUIREMENTS.md`.

Final security review is required before entering
the 19/20 Challenge.

---


## Academic Project

Romanian-American University

Web Application Programming

MovieDex — Movie Discovery and Collection Management
