
# MovieDex — 19/20 Challenge Requirements

## 1. Project Overview

- Project: MovieDex
- University: Romanian-American University
- Course: Web Application Programming
- Application type: Full-stack movie discovery and collection management
- Previous reference implementation: `fdacb9a`
- Latest verification date: December 25, 2026
- Status: Final submission preparation

This document maps the course's 19/20 Challenge
requirements to the MovieDex implementation and
identifies the remaining eligibility checks.

## 2. Functional Requirements

### F1 — User Accounts

**Status: Implemented and functionally tested**

MovieDex supports user registration, login, logout,
password hashing and session persistence.

Implementation:

- `backend/routes/auth.js`
- `frontend/src/pages/LoginPage.jsx`
- `frontend/src/pages/SignUpPage.jsx`
- `frontend/src/App.jsx`

The additional security tests verify rejection of
incorrect login credentials and unauthenticated requests.

Automatic JWT secret generation has been implemented
through `scripts/configure.cjs`.

Registration now validates input types, normalizes email
addresses, detects duplicate emails and enforces the
72-byte bcrypt password limit.

Login rate limiting allows ten failed requests per IP
within a 15-minute window.

JWT tampering, token expiration, logout cookie removal
and login rate limiting passed automated tests.
Server-side JWT revocation remains unimplemented.

### F2 — At Least Two User Roles

**Status: Implemented and functionally tested**

The application provides regular user and
administrator roles.

Only administrators may create, update and delete
movies or upload movie posters.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/movies.js`
- `backend/routes/uploads.js`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/components/Navbar.jsx`

Six original automated movie access control tests
passed. Additional security tests verify rejection
of unauthenticated and unauthorized operations.

Two historical poster upload access control checks
also passed.

### F3 — At Least Three Related Database Entities

**Status: Implemented**

MovieDex contains four relational database entities:

- Users
- Movies
- Reviews
- User Movies

The database implements primary keys, foreign keys,
unique constraints and one-to-many relationships.

Implementation:

- `backend/database.js`
- `backend/migrate.js`

Fresh database initialization and automated
database integrity tests passed.

### F4 — Full CRUD on At Least Two Entities

**Status: Implemented and functionally tested**

| Entity | Create | Read | Update | Delete |
| --- | --- | --- | --- | --- |
| Movies | Yes | Yes | Yes | Yes |
| Reviews | Yes | Yes | Yes | Yes |
| Personal movie records | Yes | Yes | Yes | Yes |

Movie management is restricted to administrators.

Review and personal movie record management is
restricted to the corresponding owner.

Implementation:

- `backend/routes/movies.js`
- `backend/routes/reviews.js`
- `backend/routes/watchlist.js`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/CollectionPage.jsx`
- `frontend/src/pages/WatchlistPage.jsx`

Automated movie CRUD tests passed.

An additional ownership test verifies that a user
cannot modify another user's review and that the
original review remains unchanged.

Broader cross-account verification remains pending.

### F5 — Private Data Per User

**Status: Implemented**

Private user data includes account information,
personal watchlists and watched movie collections.

Backend operations use the authenticated user's
identity to determine access to personal records.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/watchlist.js`
- `frontend/src/pages/ProfilePage.jsx`
- `frontend/src/pages/WatchlistPage.jsx`
- `frontend/src/pages/CollectionPage.jsx`

Unauthenticated watchlist access is rejected,
as verified by the automated security tests.

### F6 — User-Generated Content

**Status: Implemented and functionally tested**

Users can publish ratings and reviews for watched
movies. Other authenticated users can read
community reviews.

Review owners can update and delete their own reviews.

Implementation:

- `backend/routes/movies.js`
- `backend/routes/reviews.js`
- `frontend/src/pages/CollectionPage.jsx`
- `frontend/src/pages/HomePage.jsx`

Review creation, editing, deletion and refresh
persistence were verified during frontend testing.

Cross-account review modification was rejected
during automated security testing.

Final stored XSS verification remains pending.

### F7 — Database-Backed Search or Filtering

**Status: Implemented and functionally tested**

The movie catalog supports title searches and
genre filtering through database queries.

Search and filter parameters are passed to SQLite
using parameterized queries.

Implementation:

- `backend/routes/movies.js`
- `frontend/src/api/movieApi.js`
- `frontend/src/pages/HomePage.jsx`
- `frontend/src/pages/AdminDashboard.jsx`

Final adversarial SQL injection testing remains pending.

### F8 — File Uploads

**Status: Implemented and functionally tested**

MovieDex supports two upload features.

| Feature | Maximum size | Permission |
| --- | --- | --- |
| Avatar upload | 2 MB | Account owner |
| Movie poster upload | 5 MB | Administrator |

Supported formats include JPEG, PNG and WebP.

Both avatar and poster uploads implement image
signature verification before disk storage and
use server-generated filenames.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/uploads.js`
- `frontend/src/api/profileApi.js`
- `frontend/src/api/movieApi.js`
- `frontend/src/components/PosterUpload.jsx`
- `frontend/src/components/ProfileEditPanel.jsx`
- `frontend/src/components/MovieEditorPanel.jsx`

Twelve historical poster API checks passed.

Additional automated security tests verify
rejection of unauthenticated poster uploads
and fake PNG content.

Avatar signature validation and valid PNG upload
and retrieval passed automated tests.

Full image decoding and uploaded-file lifecycle
management remain subject to further review.

## 3. Application Size Requirements

| Requirement | Minimum | MovieDex |
| --- | ---: | ---: |
| Distinct pages or views | 6 | 8 |
| Data API endpoints | 8 | More than 8 |
| Authenticated data endpoints | 4 | 17 |
| Server-validated forms | 3 | More than 3 |
| Related database entities | 3 | 4 |
| User roles | 2 | 2 |
| Entities supporting full CRUD | 2 | 3 |

The application exposes 20 API routes in total,
including authentication and profile operations.

## 4. Technical Requirements

| Requirement | Implementation | Status |
| --- | --- | --- |
| Client-server architecture | React and Express | Implemented |
| Real database | SQLite | Implemented |
| JSON API | REST API | Implemented |
| Custom authentication | bcrypt and JWT | Implemented |
| Server-side authorization | Role and ownership checks | Implemented |
| Server-side validation | Backend route validation | Implemented |
| Environment configuration | dotenv, environment template and configuration script | Verified locally |
| One-command startup or public HTTPS URL | Integrated startup using npm start | Local server startup verified |

The project does not depend on hosted
authentication services.

Express serves the built React frontend and
the REST API through a single server.

After initial setup, the entire application
can be launched using `npm start`.

Public HTTPS deployment has not been verified.

## 5. Seed Data Requirements

The development seed script provides:

- Two administrator accounts.
- Two regular user accounts.
- Twenty movie records.
- Personal watchlist records.
- Watched movie records.
- Sample community reviews.

Implementation: `backend/seed.js`

Fresh database initialization was tested in
an isolated temporary project copy.

The creation of four demo accounts and twenty
movies was confirmed.

All 40 automated tests passed using the earlier
freshly initialized database.

Evaluation credentials are documented in README.md.

Regular-user and administrator browser login checks
passed on December 25, 2026, before the latest
backend security changes.

Final fresh-copy record-count inspection and
post-security-change browser regression remain pending.

## 6. Quality Requirements

| Requirement | Evidence | Status |
| --- | --- | --- |
| Git version control | Git repository and commit history | Implemented |
| Contributions from all team members | Recorded Git contributions | Confirmed |
| README documentation | Updated README.md | Prepared |
| Setup in five commands or fewer | Four Quick Start commands | Implemented |
| Seeded test accounts | README.md and seed.js | Fresh account creation verified |
| Security documentation | Updated SECURITY.md | Prepared; final review pending |
| Environment example | backend/.env.example | Prepared |
| At least 10 automated tests | 50 passed | Verified |
| At least 3 access control tests | Authentication, role and ownership tests | Verified |
| Pinned dependencies | All 22 direct dependencies pinned | Completed |
| Dependency vulnerability review | Root, backend and frontend npm audits | Zero reported vulnerabilities |
| No committed secrets | Local environment ignored; historical JWT fallback and SESSION_SECRET template identified | Full review pending |
| Team understanding of security logic | Final team review | Pending |

### Quick Start

The initial setup procedure consists of four
commands executed from the project root:

```bash
npm run setup
npm run configure
npm run seed
npm start
```

The seed command is intended for a fresh
development or evaluation database.

The procedure was tested in a temporary local
copy of the current development working tree.

A new Git clone and cross-platform installation
have not been independently verified.

## 7. Testing Evidence

| Verification | Recorded result |
| --- | --- |
| Automated backend tests | 50 passed |
| Additional historical poster API checks | 12 passed |
| Combined recorded backend checks | 62 passed |
| Regular-user browser checks | 10 passed |
| Administrator browser checks | 10 passed |
| Previous frontend functional testing | Completed |
| Latest frontend production build | Successful, 178 ms |
| Dependency vulnerability audits | Zero reported vulnerabilities |
| Automatic environment configuration | Successful |
| Fresh database initialization | Successful |
| Integrated server startup | Successful |
| Final browser regression testing | Pending |
| Final adversarial security review | Pending |
| Public HTTPS deployment testing | Not verified |

The 62 recorded checks include 50 current
automated tests and 12 separately executed
historical poster API checks.

Running `npm test` executes 50 automated tests.
The latest run completed in 1591.58 ms with
zero failures, cancellations or skipped tests.

The 20 manual browser checks were completed before
the latest backend security changes and are counted
separately from automated and historical API checks.

Detailed testing information is available
in `TESTING.md`.

Security controls and remaining verification
tasks are documented in `SECURITY.md`.

## 8. Final Eligibility Checklist

- [x] F1: User account functionality implemented.
- [x] F2: Two user roles implemented.
- [x] F3: At least three related database entities.
- [x] F4: Full CRUD functionality on at least two entities.
- [x] F5: Private per-user data implemented.
- [x] F6: User-generated content implemented.
- [x] F7: Database-backed search and filtering.
- [x] F8: File uploads with type and size restrictions.
- [x] Minimum application size implemented.
- [x] Minimum automated test count achieved.
- [x] Minimum access control test count achieved.
- [x] Contributions from all team members recorded.
- [x] Fresh database initialization verified.
- [x] Automatic environment configuration verified.
- [x] Initial setup documented in four commands.
- [x] Direct dependency versions pinned.
- [x] Dependency vulnerability audits completed.
- [x] Integrated local server startup verified.
- [x] Latest automated regression tests passed.
- [x] Project documentation updated.
- [x] Regular-user and administrator browser checks passed before latest security changes.
- [ ] Final fresh-copy seed record-count inspection completed.
- [ ] Final README and SECURITY.md approved.
- [x] Preliminary repository history inspection completed.
- [ ] Complete secret exposure review and any required rotation completed.
- [ ] Fresh-copy HTTP response and post-security-change browser regression verified.
- [ ] Final adversarial security tests completed.
- [ ] Team security review completed.
- [ ] Final submission version committed and verified.

Checked functional items indicate implementation
progress and recorded verification results,
not independent security certification.

## 9. Challenge Readiness

MovieDex implements all eight required functional
areas and exceeds the documented minimum
application size.

The project now includes exact dependency version
pinning, automatic environment configuration,
integrated startup, updated documentation and
50 passing automated tests.

Final eligibility depends on the official
requirements review and completion of the
remaining security and submission checks.

The 19/20 Challenge result depends on the
official eligibility review and whether the
evaluation agents discover any valid exploits.

Successful functional tests and dependency
audits do not guarantee the absence of
security vulnerabilities.

This document must be reviewed against the
final submission version.
