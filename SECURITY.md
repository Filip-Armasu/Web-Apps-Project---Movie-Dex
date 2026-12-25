
# MovieDex — Security Documentation

**Course:** Web Application Programming

**Project:** MovieDex

**Last verification:** December 25, 2026

**Status:** 50 automated tests passed; final adversarial review pending.

## 1. Threat Model

MovieDex protects account credentials, authentication tokens,
private account information, personal movie collections,
review ownership, administrator privileges, uploaded files,
and database integrity.

Potential attackers include unauthenticated visitors and
authenticated users attempting to bypass access restrictions
through manipulated requests or direct API access.

The backend is the security boundary. Frontend restrictions
are not sufficient authorization controls.

## 2. Access Control Policy

| Resource | Authorized access |
|---|---|
| Account information and profile | Account owner |
| Watchlist and collection | Account owner |
| Community reviews | Authenticated users may read |
| Review modification | Review owner |
| Movie catalog | Authenticated users may read |
| Movie creation, editing and deletion | Administrators only |
| Avatar modification | Account owner |
| Poster upload | Administrators only |

Uploaded images are served as public-facing application assets.
Password hashes and signing secrets must not be exposed
through application responses.

## 3. Security Controls

| Threat | Implemented defense | Code location |
|---|---|---|
| Credential exposure | bcrypt password hashing with 10 salt rounds | `backend/routes/auth.js` |
| Invalid registration | Type validation, normalized email, duplicate detection and 72-byte password limit | `backend/routes/auth.js` |
| Session forgery | Signed JWTs with one-hour expiration and signature verification | `backend/routes/auth.js` |
| Session theft | HttpOnly, SameSite=Lax and production Secure cookies | `backend/routes/auth.js` |
| Brute-force login | IP-based rate limiting with HTTP 429 responses | `backend/routes/auth.js` |
| Privilege escalation | Server-side authentication and administrator checks | `backend/routes/auth.js`, `backend/routes/movies.js`, `backend/routes/uploads.js` |
| IDOR | Authenticated identity and ownership-based database operations | `backend/routes/watchlist.js`, `backend/routes/reviews.js`, `backend/routes/auth.js` |
| SQL injection | Parameterized SQLite queries | `backend/routes/` |
| XSS | React text rendering and poster URL validation | `frontend/src/`, `backend/routes/movies.js` |
| Invalid input | Server-side type, length, range and permitted-field validation | `backend/routes/` |
| CSRF | Partial protection through SameSite cookies | `backend/routes/auth.js` |
| Malicious uploads | Permission, size, MIME type and image signature checks | `backend/routes/auth.js`, `backend/routes/uploads.js` |
| Path traversal | Controlled directories and server-generated filenames | `backend/routes/auth.js`, `backend/routes/uploads.js`, `backend/server.js` |
| Data inconsistency | Unique constraints, foreign keys and deletion triggers | `backend/database.js`, `backend/migrate.js` |
| Secret exposure | Environment configuration and random secret generation | `.gitignore`, `backend/.env.example`, `scripts/configure.cjs` |
| Vulnerable dependencies | Exact versions, lockfiles and dependency audits | Package manifests and lockfiles |

Login rate limiting uses express-rate-limit 8.7.6.
It allows ten failed requests per IP address within
a 15-minute window. Successful requests are excluded
from the accumulated failure count.

The limiter uses in-memory storage and resets when
the server restarts.

## 4. File Upload Security

| Property | Avatar | Poster |
|---|---|---|
| Permission | Authenticated account owner | Administrator |
| Accepted formats | JPEG, PNG, WebP | JPEG, PNG, WebP |
| Maximum size | 2 MB | 5 MB |
| Image signature validation | Yes | Yes |
| Validation before disk storage | Yes | Yes |
| Server-generated filenames | Yes | Yes |

Image signatures are checked against the declared MIME type.
Poster URL validation rejects unsupported schemes and
malformed paths.

Signature checks do not constitute full image decoding.
Uploaded-file lifecycle management remains a limitation.

## 5. Secrets and Dependencies

The configuration script generates a JWT signing secret
using 32 cryptographically random bytes and preserves
existing environment files.

The backend requires JWT_SECRET without a hardcoded fallback.
Local environment files are ignored by Git.
The tracked environment example contains placeholders.

Repository history inspection identified an earlier JWT
fallback and a historical SESSION_SECRET template value.
The current JWT fallback has been removed. Historical values
and their operational use have not been fully verified.
Any previously used or exposed signing secrets must be rotated.

All 22 direct dependencies are pinned to exact versions.
Lockfiles are maintained for root, backend and frontend.

Dependency adjustments include a nodemon version change,
a tar override, and express-rate-limit 8.7.6.

The latest npm audits reported zero known vulnerabilities
across all three packages. Cross-platform compatibility
of the dependency override remains unverified.

## 6. Verification Results

Latest recorded results on December 25, 2026:

| Verification | Result |
|---|---|
| Movie CRUD and integrity tests | 30/30 passed |
| Security and access control tests | 20/20 passed |
| Total automated tests | 50/50 passed |
| Failed automated tests | 0 |
| Automated test duration | 1591.58 ms |
| Regular-user browser checks | 10/10 passed |
| Administrator browser checks | 10/10 passed |
| Frontend production build | Passed, 178 ms |
| Root, backend and frontend audits | 0 reported vulnerabilities |
| Environment configuration and fresh seeding | Passed in earlier fresh copy |
| Integrated local server startup | Passed before latest security changes |

The latest automated tests verify authentication,
administrator authorization, review ownership,
registration validation, disguised image rejection,
valid avatar storage, JWT tampering and expiration,
logout cookie removal, and login rate limiting.

Test implementation:

- `backend/tests/movieCrud.test.js`
- `backend/tests/security.test.js`
- `backend/tests/securityEnvironment.js`

Tests use isolated databases and temporary backend servers.

The browser checks were completed before the latest
backend security changes. Twelve separate poster API
checks also passed on December 18, 2026.

Additional evidence is documented in `TESTING.md`.

## 7. Remaining Risks and Security Review

- Logout clears the authentication cookie but does not
  revoke an already issued JWT before expiration.
- JWT role claims may remain valid after database role changes.
- IP-based rate limiting does not prevent all distributed
  attacks and does not persist across server restarts.
- Registration retains the existing six-character minimum
  password policy.
- Broader IDOR, SQL injection, XSS and CSRF attack testing
  remains necessary.
- Full image decoding, upload cleanup and storage lifecycle
  management remain unverified or unimplemented.
- Complete repository history and secret exposure review
  remains necessary.
- Browser regression and fresh installation after the
  latest security changes remain unverified.
- Public HTTPS deployment and production configuration
  have not been verified.

Passing automated tests and dependency audits does not
establish that the application is free of vulnerabilities.

Final adversarial findings and remediation results must
be reviewed before the 19/20 Challenge submission.
