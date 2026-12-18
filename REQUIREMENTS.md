# MovieDex — 19/20 Challenge Requirements

## 1. Project Overview

- Project: MovieDex
- University: Romanian-American University
- Course: Web Application Programming
- Application type: Full-stack movie discovery and collection management
- Reference implementation: `fdacb9a`
- Status: Final submission preparation

This document maps the course's 19/20 Challenge requirements to the MovieDex implementation and identifies the remaining eligibility checks.

## 2. Functional Requirements

### F1 — User Accounts

**Status: Implemented**

MovieDex supports user registration, login, logout, password hashing and session persistence.

Implementation:

- `backend/routes/auth.js`
- `frontend/src/pages/LoginPage.jsx`
- `frontend/src/pages/SignUpPage.jsx`
- `frontend/src/App.jsx`

Final authentication and session security verification remains pending.

### F2 — At Least Two User Roles

**Status: Implemented and functionally tested**

The application provides regular user and administrator roles.

Only administrators may create, update and delete movies or upload movie posters.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/movies.js`
- `backend/routes/uploads.js`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/components/Navbar.jsx`

Six automated movie access control tests and two additional poster access control checks passed.

### F3 — At Least Three Related Database Entities

**Status: Implemented**

MovieDex contains four relational database entities:

- Users
- Movies
- Reviews
- User Movies

The database implements primary keys, foreign keys, unique constraints and one-to-many relationships.

Implementation:

- `backend/database.js`
- `backend/migrate.js`

### F4 — Full CRUD on At Least Two Entities

**Status: Implemented and functionally tested**

| Entity | Create | Read | Update | Delete |
| --- | --- | --- | --- | --- |
| Movies | Yes | Yes | Yes | Yes |
| Reviews | Yes | Yes | Yes | Yes |
| Personal movie records | Yes | Yes | Yes | Yes |

Movie management is restricted to administrators. Review and personal movie record management is restricted to the corresponding owner.

Implementation:

- `backend/routes/movies.js`
- `backend/routes/reviews.js`
- `backend/routes/watchlist.js`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/CollectionPage.jsx`
- `frontend/src/pages/WatchlistPage.jsx`

Final cross-account ownership verification remains pending.

### F5 — Private Data Per User

**Status: Implemented**

Private user data includes account information, personal watchlists and watched movie collections.

Backend operations use the authenticated user's identity to determine access to personal records.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/watchlist.js`
- `frontend/src/pages/ProfilePage.jsx`
- `frontend/src/pages/WatchlistPage.jsx`
- `frontend/src/pages/CollectionPage.jsx`

### F6 — User-Generated Content

**Status: Implemented**

Users can publish ratings and reviews for watched movies. Other authenticated users can read community reviews.

Review owners can update and delete their own reviews.

Implementation:

- `backend/routes/movies.js`
- `backend/routes/reviews.js`
- `frontend/src/components/ReviewModal.jsx`
- `frontend/src/components/ReviewFolder.jsx`
- `frontend/src/pages/HomePage.jsx`

Final stored XSS verification remains pending.

### F7 — Database-Backed Search or Filtering

**Status: Implemented**

The movie catalog supports title searches and genre filtering through database queries.

Search and filter parameters are passed to SQLite using parameterized queries.

Implementation:

- `backend/routes/movies.js`
- `frontend/src/api/movieApi.js`
- `frontend/src/pages/HomePage.jsx`
- `frontend/src/pages/AdminDashboard.jsx`

### F8 — File Uploads

**Status: Implemented and functionally tested**

MovieDex supports two upload features.

| Feature | Maximum size | Permission |
| --- | --- | --- |
| Avatar upload | 2 MB | Account owner |
| Movie poster upload | 5 MB | Administrator |

Supported formats include JPEG, PNG and WebP.

Poster uploads additionally implement image signature verification and server-generated filenames.

Implementation:

- `backend/routes/auth.js`
- `backend/routes/uploads.js`
- `frontend/src/api/profileApi.js`
- `frontend/src/api/movieApi.js`
- `frontend/src/components/PosterUpload.jsx`
- `frontend/src/components/ProfileEditPanel.jsx`
- `frontend/src/components/MovieEditorPanel.jsx`

Twelve additional poster API checks passed. Final upload security verification remains pending.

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

The application exposes 20 API routes in total, including authentication and profile operations.

## 4. Technical Requirements

| Requirement | Implementation | Status |
| --- | --- | --- |
| Client-server architecture | React and Express | Implemented |
| Real database | SQLite | Implemented |
| JSON API | REST API | Implemented |
| Custom authentication | bcrypt and JWT | Implemented |
| Server-side authorization | Role and ownership checks | Implemented |
| Server-side validation | Backend route validation | Implemented |
| Environment configuration | dotenv and .env.example | Configured |
| One-command startup or public HTTPS URL | Final deployment | Pending |

The project does not depend on hosted authentication services.

## 5. Seed Data Requirements

The development seed script provides:

- Two administrator accounts.
- Two regular user accounts.
- Twenty movie records.
- Personal watchlist records.
- Watched movie records.
- Sample community reviews.

Implementation: `backend/seed.js`

Final deployed seed data and evaluation credentials must be verified before submission.

## 6. Quality Requirements

| Requirement | Evidence | Status |
| --- | --- | --- |
| Git version control | Git repository and commit history | Implemented |
| Contributions from all team members | Recorded Git contributions | Confirmed |
| README documentation | README.md | Draft prepared |
| Setup in five commands or fewer | Final startup instructions | Pending |
| Seeded test accounts | README.md and seed.js | Final verification pending |
| Security documentation | SECURITY.md | Draft prepared |
| Environment example | backend/.env.example | Prepared |
| At least 10 automated tests | 30 passed | Recorded |
| At least 3 access control tests | 6 passed | Recorded |
| Pinned dependencies | package.json files | Pending |
| No committed secrets | Repository security review | Pending |
| Team understanding of security logic | Final team review | Pending |

## 7. Testing Evidence

| Verification | Recorded result |
| --- | --- |
| Automated backend tests | 30 passed |
| Additional poster API checks | 12 passed |
| Combined recorded backend checks | 42 passed |
| Frontend functional testing | Completed |
| Frontend production build | Successful |
| Final security review | Pending |
| Production deployment testing | Pending |

Detailed testing information is available in `TESTING.md`.

Security controls and remaining verification tasks are documented in `SECURITY.md`.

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
- [ ] Final seed data and evaluation credentials verified.
- [ ] Final README and SECURITY.md approved.
- [ ] Dependency versions pinned.
- [ ] Repository checked for exposed secrets.
- [ ] Final security tests completed.
- [ ] One-command startup or public HTTPS deployment verified.
- [ ] Final regression tests passed.
- [ ] Team security review completed.

Checked functional items indicate implementation progress, not independent security certification.

## 9. Challenge Readiness

MovieDex implements all eight required functional areas and exceeds the minimum application size.

However, final eligibility depends on completing the remaining technical, security, documentation and deployment requirements.

The 19/20 Challenge result depends on the official eligibility review and whether the evaluation agents discover any valid exploits.

This document must be updated against the final submission version.
