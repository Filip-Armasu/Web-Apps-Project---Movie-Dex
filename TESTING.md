# MovieDex — Testing and Quality Assurance

## 1. Testing Overview

The MovieDex testing strategy combines automated backend tests, API integration tests, manual frontend testing, and production build verification.

**Verification date:** December 18, 2026

**Verified application commit:** `fdacb9a`

**Status:** Functional verification completed; final security and deployment verification pending.

## 2. Automated Backend Testing

Test framework: Node.js Test Runner.

Test file: `backend/tests/movieCrud.test.js`

Run from the backend directory:

```bash
npm test
```

The test suite creates an isolated copy of the development database and starts a temporary backend server. This prevents test operations from modifying the original development database.

### Test Results

| Category | Passed | Failed |
| --- | ---: | ---: |
| Authentication and authorization | 6 | 0 |
| Server-side input validation | 9 | 0 |
| Movie CRUD operations | 8 | 0 |
| Database and deletion integrity | 7 | 0 |
| Total | 30 | 0 |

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

## 3. Additional Poster Upload API Testing

The following checks were executed separately using an isolated testing environment.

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

These checks are not yet included in the committed automated test suite.

## 4. Frontend Functional Testing

Manual browser testing was performed throughout development.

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

## 5. Production Build Verification

Run from the project root:

```bash
npm run build --prefix frontend
```

Latest recorded result:

| Metric | Result |
| --- | --- |
| Build status | Successful |
| Modules transformed | 66 |
| Build duration | 160 ms |
| CSS bundle | 105.39 kB |
| JavaScript bundle | 320.44 kB |

These measurements describe the recorded local build and may vary between environments.

## 6. Final Security Test Plan

The following areas require final verification before submission.

| Security area | Required verification |
| --- | --- |
| Authentication | Invalid, expired and manipulated tokens |
| Session management | Cookie settings and logout behavior |
| Authorization | Administrator endpoint protection |
| Ownership | Cross-account data access and modification |
| SQL injection | Search parameters and request fields |
| XSS | Stored and reflected user-generated content |
| CSRF | Unauthorized cross-origin state changes |
| File uploads | Invalid content, unsafe paths and permissions |
| Secrets | Environment configuration and repository history |
| Dependencies | Version pinning and vulnerability review |
| Deployment | HTTPS, persistence and production configuration |

Final security results must be recorded after testing the submission version.

## 7. Verification Summary

| Verification type | Recorded result |
| --- | --- |
| Committed automated tests | 30 passed |
| Additional poster API checks | 12 passed |
| Combined recorded backend checks | 42 passed |
| Frontend functional testing | Completed |
| Frontend production build | Successful |
| Final security verification | Pending |
| Production deployment verification | Pending |

The combined result of 42 checks includes two separately executed test groups. Running `npm test` currently executes the 30 committed automated tests.

Successful functional verification does not guarantee the absence of security vulnerabilities.

This document will be updated after the final security review and deployment verification.
