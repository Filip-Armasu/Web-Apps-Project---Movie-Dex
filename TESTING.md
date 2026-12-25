
# MovieDex — Testing and Quality Assurance

## 1. Testing Overview

The MovieDex testing strategy combines automated backend
tests, API integration tests, manual frontend testing,
dependency security audits, fresh installation testing,
and production build verification.

**Latest verification date:** December 25, 2026

**Previous verified application commit:** `fdacb9a`

**Latest verified version:** Development working tree
tested on December 25, 2026.

**Status:** Automated regression tests and integrated
startup verification completed. Final adversarial
security review and browser regression testing pending.

## 2. Automated Backend Testing

Test framework: Node.js Test Runner.

Test implementation:

- `backend/tests/movieCrud.test.js`
- `backend/tests/security.test.js`
- `backend/tests/securityEnvironment.js`

Run from the project root after completing the
initial setup and database seeding:

```bash
npm test
```

The movie CRUD test suite creates an isolated copy
of the development database and starts a temporary
backend server on port 3001.

The security test suite initializes a separate
temporary database with evaluation seed data
and starts a backend server on port 3002.

Temporary databases and servers are cleaned up
after testing. This prevents test operations from
modifying the original development database.

### Test Results

| Category | Passed | Failed |
| --- | ---: | ---: |
| Authentication and authorization | 6 | 0 |
| Server-side input validation | 9 | 0 |
| Movie CRUD operations | 8 | 0 |
| Database and deletion integrity | 7 | 0 |
| Original security tests | 10 | 0 |
| Additional authentication and upload tests | 10 | 0 |
| Total | 50 | 0 |

### Group A — Authentication and Authorization

| ID | Test | Result |
| --- | --- | --- |
| A1 | Unauthenticated movie creation rejected | PASS |
| A2 | Unauthenticated movie update rejected | PASS |
| A3 | Unauthenticated movie deletion rejected | PASS |
| A4 | Regular user movie creation rejected | PASS |
| A5 | Regular user movie update rejected | PASS |
| A6 | Regular user movie deletion rejected | PASS |

### Group B — Input Validation

| ID | Test | Result |
| --- | --- | --- |
| B1 | Empty movie title rejected | PASS |
| B2 | Invalid title data type rejected | PASS |
| B3 | Excessively long title rejected | PASS |
| B4 | Invalid release year rejected | PASS |
| B5 | Incorrect release year data type rejected | PASS |
| B6 | Unauthorized request field rejected | PASS |
| B7 | Unsafe poster URL scheme rejected | PASS |
| B8 | Invalid movie ID rejected | PASS |
| B9 | Empty update request rejected | PASS |

### Group C — Movie CRUD

| ID | Test | Result |
| --- | --- | --- |
| C1 | Administrator creates a movie | PASS |
| C2 | Regular user reads the shared catalog | PASS |
| C3 | Administrator updates title and genre | PASS |
| C4 | Administrator updates poster URL | PASS |
| C5 | Unmodified movie fields remain unchanged | PASS |
| C6 | Updating a nonexistent movie returns 404 | PASS |
| C7 | Administrator deletes a movie | PASS |
| C8 | Repeated deletion returns 404 | PASS |

### Group D — Database Integrity

Seven automated checks cover:

- Creation of temporary movie records.
- Creation of related personal movie records.
- Creation of related reviews.
- Removal of dependent reviews.
- Removal of dependent personal movie records.
- Preservation of unrelated existing records.
- Database integrity, foreign keys and deletion triggers.

Result: 7 passed, 0 failed.

### Group E — Additional Security Tests

| ID | Test | Expected Result | Result |
| --- | --- | --- | --- |
| E1 | Unauthenticated movie creation | HTTP 401 | PASS |
| E2 | Unauthenticated poster upload | HTTP 401 | PASS |
| E3 | Unauthenticated watchlist access | HTTP 401 | PASS |
| E4 | Regular user movie creation | HTTP 403 | PASS |
| E5 | Regular user movie deletion | HTTP 403 | PASS |
| E6 | Modification of another user's review | HTTP 403 | PASS |
| E7 | Upload of fake PNG content | HTTP 400 | PASS |
| E8 | Unsafe JavaScript poster URL | HTTP 400 | PASS |
| E9 | Invalid movie title and release year | HTTP 400 | PASS |
| E10 | Incorrect login credentials | HTTP 401 | PASS |

The cross-account review test also verifies that
the original review remains unchanged after
the unauthorized modification attempt.

Result: 10 passed, 0 failed.

### Group F — Additional Authentication and Upload Security

| ID | Test | Expected Result | Result |
| --- | --- | --- | --- |
| F1 | Invalid registration data types | HTTP 400 | PASS |
| F2 | Password exceeding 72 bytes | HTTP 400 | PASS |
| F3 | Case-insensitive duplicate email | HTTP 409 | PASS |
| F4 | Registration with normalized email | HTTP 201 | PASS |
| F5 | Disguised avatar image | HTTP 400 | PASS |
| F6 | Valid PNG avatar upload and retrieval | HTTP 200 | PASS |
| F7 | Tampered JWT | HTTP 401 | PASS |
| F8 | Expired JWT | HTTP 401 | PASS |
| F9 | Logout cookie removal | HTTP 200 | PASS |
| F10 | Repeated failed login attempts | HTTP 429 | PASS |

Result: 10 passed, 0 failed.

The avatar test verifies that the trieved image
matches the uploaded bytes.

JWT expiration is tested using a temporary signing
secret generated exclusively for the isolated test server.

The logout test verifies cookie removal, not server-side
revocation of an already issued JWT.

The login rate-limit test verifies rejection of the
eleventh attempt after ten failed login requests.
It depends on the earlier invalid-login test.

### Latest Automated Test Runs

| Environment | Passed | Failed | Duration |
| --- | ---: | ---: | ---: |
| Development project after dependency updates | 40 | 0 | 880.97 ms |
| Fresh temporary project copy | 40 | 0 | 914.35 ms |
| Latest security regression | 50 | 0 | 1591.58 ms |

All recorded runs completed on December 25, 2026.

The latest run passed 50 tests with zero failures,
cancellations, skipped tests or TODO tests.

## 3. Additional Poster Upload API Testing

The following checks were executed separately
using an isolated testing environment on
December 18, 2026.

| ID | Test | Result |
| --- | --- | --- |
| P1 | Unauthenticated upload rejected | PASS |
| P2 | Regular user upload rejected | PASS |
| P3 | Administrator JPEG upload accepted | PASS |
| P4 | Uploaded image retrieved successfully | PASS |
| P5 | Missing file rejected | PASS |
| P6 | Unsupported file type rejected | PASS |
| P7 | Invalid image signature rejected | PASS |
| P8 | File exceeding 5 MB rejected | PASS |
| P9 | Unexpected multipart field rejected | PASS |
| P10 | Movie created using uploaded poster | PASS |
| P11 | Movie updated using uploaded poster | PASS |
| P12 | Movie deletion completed successfully | PASS |

Result: 12 passed, 0 failed.

These historical checks were executed separately
and are not included in the current automated
test count of 50.

## 4. Frontend Functional Testing

Manual browser testing was performed throughout
development before the latest dependency updates.

| Module | Verified functionality |
| --- | --- |
| Authentication | Registration, login, logout and navigation |
| Discover | Catalog display, search, filtering and movie details |
| Watchlist | Add, remove and mark movies as watched |
| Collection | Display and manage watched movies |
| Reviews | Create, edit, delete and refresh persistence |
| Profile | Account information and profile management |
| Avatar | Upload, preview and restore default avatar |
| Admin Dashboard | Movie creation, editing and deletion |
| Poster Upload | File selection, drag and drop, preview and upload |
| Validation | Invalid inputs and unsupported files |
| Synchronization | Catalog updates reflected in personal movie views |
| Poster Display | Consistent movie poster presentation |

### Review Management

Manual checks included:

- Creating a review.
- Updating an existing review.
- Deleting a review.
- Preserving review data after refreshing.
- Separating review management between user accounts.

### Administrator Movie Management

Manual checks included:

- Creating movies using the movie editor.
- Editing movie information.
- Deleting movies with confirmation.
- Preventing duplicate submissions.
- Displaying validation errors.
- Updating the shared catalog after changes.

### Poster Upload Integration

Manual checks included:

- Selecting an image file.
- Dragging and dropping an image.
- Displaying a local image preview.
- Removing a selected file.
- Disabling URL input while a file is selected.
- Rejecting unsupported or oversized files.
- Preserving an existing poster when editing other fields.
- Replacing an existing poster.
- Displaying uploaded posters after refreshing.
- Confirming before discarding unsaved changes.

On December 25, 2026, ten regular-user and ten
administrator browser checks passed using the
integrated application at localhost:3000.

These checks preceded the latest backend security
changes. Browser regression after those changes
remains pending.

## 5. Production Build Verification

Run from the project root:

```bash
npm run build
```

### Build Results

| Metric | December 18 | December 25 |
| --- | --- | --- |
| Build status | Successful | Successful |
| Vite version | 8.3.5 | 8.4.5 |
| Modules transformed | 66 | 66 |
| Build duration | 160 ms | 178 ms |
| CSS bundle | 105.39 kB | 105.39 kB |
| JavaScript bundle | 320.44 kB | 315.43 kB |

The fresh temporary project copy also completed
a successful frontend build in 403 ms.

These measurements describe recorded local builds
and may vary between environments.

## 6. Fresh Installation Verification

A temporary project copy was prepared on
December 25, 2026, without an existing environment
file, database, installed dependencies, frontend
build, or uploaded files.

Test environment:

- macOS.
- Node.js v26.13.0.
- npm v11.20.0.

The following setup procedure was used:

```bash
npm run setup
npm run configure
npm run seed
npm start
```

### Installation and Startup Results

| Verification | Result |
| --- | --- |
| Environment file absent before setup | PASS |
| Database absent before setup | PASS |
| Automatic JWT secret generation | PASS |
| Owner-only environment file permissions | PASS |
| Existing environment file preservation | PASS |
| Fresh SQLite database initialization | PASS |
| Two administrator accounts created | PASS |
| Two regular user accounts created | PASS |
| Twenty movie records created | PASS |
| Automated backend tests | 40 passed |
| Frontend production build | PASS |
| Integrated Express server startup | PASS |

The integrated server reported successful startup
at http://localhost:3000 and confirmed the SQLite
connection and movie deletion trigger initialization.

The original development project and database
were not used for fresh database initialization.

The full installation log, independent HTTP
response check, and final database record-count
verification were not captured in the latest
recorded evidence.

Testing used a temporary copy of the current
working tree rather than a new Git clone.

## 7. Dependency Security Verification

All 22 direct dependencies are pinned to exact
versions. Lockfiles are maintained for the root,
backend and frontend packages.

The backend dependency review included a nodemon
version adjustment, a tar dependency override,
and express-rate-limit 8.7.6.

### npm Audit Results

| Package | Reported Vulnerabilities |
| --- | ---: |
| Root | 0 |
| Backend | 0 |
| Frontend | 0 |

All 50 automated tests passed after the latest
dependency and security updates. The frontend
production build also completed successfully.

The tar override has been tested in the current
local environment. Compatibility with other
operating systems and native build configurations
has not been verified.

Dependency audit results reflect known reported
vulnerabilities at the time of verification.

## 8. Final Security Test Plan

JWT tampering, JWT expiration, logout cookie removal,
registration validation, avatar signature validation,
and login rate limiting passed automated testing.

Remaining verification:

| Security area | Required verification |
| --- | --- |
| Session management | JWT revocation and stale role claims |
| Authentication | Broader credential abuse and distributed attacks |
| Authorization | Broader administrator endpoint protection |
| Ownership | Broader cross-account access and modification |
| SQL injection | Search parameters and request fields |
| XSS | Stored and reflected user-generated content |
| CSRF | Unauthorized cross-origin state changes |
| File uploads | Full image decoding and file lifecycle |
| Secrets | Historical secret exposure and rotation review |
| Dependencies | Cross-platform compatibility |
| Deployment | HTTPS and production configuration |
| Browser regression | Testing after latest security changes |
| Fresh installation | Reproduction from the final repository version |

Repository history inspection identified a historical
JWT fallback and SESSION_SECRET template value.
Their operational use has not been fully verified.

Final adversarial findings must be reviewed before
the 19/20 Challenge submission.

## 9. Verification Summary

| Verification type | Recorded result |
| --- | --- |
| Automated backend tests | 50 passed |
| Additional historical poster API checks | 12 passed |
| Combined recorded backend checks | 62 passed |
| Regular-user browser checks | 10 passed |
| Administrator browser checks | 10 passed |
| Previous frontend functional testing | Completed |
| Latest frontend production build | Successful |
| Dependency vulnerability audits | 0 reported vulnerabilities |
| Environment configuration | Successful |
| Fresh database initialization | Successful |
| Integrated server startup | Successful |
| Final browser regression testing | Pending |
| Final adversarial security verification | Pending |
| Public HTTPS deployment verification | Not verified |

The combined result of 62 checks includes 50
automated tests and 12 separately executed
historical poster API checks.

Running `npm test` executes the current
50 automated tests, not all 62 recorded backend checks.

Successful functional tests and dependency audits
do not guarantee the absence of security
vulnerabilities.

This document will be updated after the final
security review.
