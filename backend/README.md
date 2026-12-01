# EduNexus Python FastAPI backend

This is a separate, deployable Python service, not a replacement for the working
TanStack frontend or its existing server functions. It uses the same Supabase
database and authentication. No new database, user migration, password system,
admin code, or signing-key rotation is needed.

## MongoDB Atlas preparation (not a database cutover)

The target is React + externally hosted Python FastAPI + MongoDB application
data + the existing Cloud authentication. The current ERP routes still use
Cloud data; optional MongoDB staging does not migrate or replace them.

### Start from scratch

1. Create an account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   and create a project and cluster. Select a free option if available and
   review any costs before provisioning.
2. Create a database user with read/write access only to the `edunexus` database.
   Do not give it organization administration or unrestricted database roles.
3. Allow the outbound IP addresses of your external Python host under Atlas
   Network Access; avoid opening access to all addresses.
4. In Atlas, choose Connect → Drivers → Python and obtain the connection string.
   Keep it private; never paste it into chat or commit it. Configure the completed
   value as `MONGODB_URI` in the external host's secure environment settings.
   Configure `MONGODB_DATABASE=edunexus` alongside it.
5. Deploy the Python service using the existing Docker instructions. It checks
   MongoDB connectivity at startup when a URI is set and fails with a generic
   configuration error if unreachable. Without a URI, existing Python Cloud
   routes still work and Mongo staging returns 503 instead of pretending to save.

MongoDB creates the database/collection on the first authorized staging write.
The official async PyMongo driver uses TLS and bounded connection timeouts.
Connection strings are never returned by health checks or printed by settings.

### Staged API

`GET /api/v1/mongo/me/details` and `PUT /api/v1/mongo/me/details` read/write only
the authenticated caller's MongoDB profile-details document. PUT takes
`{"data":{"city":"Pune"}}`. The unique `_id` is the verified Cloud user UUID,
never a supplied owner ID. Editable fields grant no privileges. Details are
limited to 128 KiB and Mongo operator keys are rejected. These staging endpoints
are intentionally not connected to the frontend and do not copy existing data.
Writes replace the details document's editable data and are last-write-wins.

### What must happen before full migration

MongoDB does not inherit the existing database's row-level policies, SQL
constraints or triggers. Before redirecting ERP calls, migrate profiles,
protected roles, roll-number uniqueness/locking, attendance snapshots and
version checks, derived student records, course plans, invitations and
division-scoped resource metadata with equivalent server-side authorization.
Retain Cloud Auth for sign-in and existing private file storage; database
migration does not imply replacing file storage. Verify owner/staff access,
cross-division denial and last-admin protection, compare imported records,
back up the old data and perform a controlled cutover. Do not remove the
current database or change its security policies during preparation.

No Atlas cluster or external service has been provisioned here. Mongo tests
use a simulated collection; real Atlas connectivity and migration remain
unverified until the external infrastructure is supplied.

## Included

- `GET /healthz`: process liveness (not a database health check).
- `GET /api/v1/me`: validates the signed-in user's bearer token with Cloud Auth,
  then reads only that user's profile using their token and the publishable key.
  Existing row-level access policies still apply.
- `/docs`: interactive FastAPI API documentation. Do not share screenshots of
  the authorization field or use real tokens in committed examples.
- Exact-origin CORS, request timeouts, non-cached account responses, generic
  authentication errors, automated tests, and a non-root Docker container.

## ERP endpoints

All endpoints below require the existing user's bearer token. Owner IDs come
from the validated identity, never submitted profile data. Staff access is
checked through protected database roles in addition to existing RLS.

| Endpoints | Operations |
| --- | --- |
| `/api/v1/me/roles` | Read own approved roles |
| `/api/v1/me/profile` | PATCH own name, department, program and optional division; no email/roll/role changes |
| `/api/v1/me/details` | GET / PUT own profile details |
| `/api/v1/student/attendance` | GET own raw lecture records; no student writes or duplicated percentage formula |
| `/api/v1/faculty/attendance` | GET / PUT owner workspace with version-checked saves and roster snapshots |
| `/api/v1/faculty/courses` | GET / POST courses; PUT / DELETE by course UUID |
| `/api/v1/faculty/plans` | GET / POST planned lectures; PUT / DELETE by plan UUID; Academics and Timesheet use the same rows |
| `/api/v1/resources` | GET materials allowed by existing role/division policies |
| `/api/v1/resources/{id}/download` | POST to generate a 60-second caller-authorized download |
| `/api/v1/faculty/resources` | POST raw file body with title, subject, filename, division and optional description as query parameters |
| `/api/v1/faculty/resources/{id}` | PUT resource metadata / DELETE own file and metadata |
| `/api/v1/staff/student-roll` | POST through the existing faculty/admin roll-change function |
| `/api/v1/admin/invitations` | GET / POST invitations; DELETE by invitation UUID |
| `/api/v1/admin/staff-role` | PUT through existing admin-authorized, last-admin-protected database function |

Lists accept `limit` (1–500) and `offset`. Read all pages when needed. Course and
plan PUT operations replace the editable fields in full; omitted fields take
their documented defaults. PATCH profile only changes provided fields.

No new tables, policies, auth settings or frontend files were changed. Existing
database constraints remain authoritative. New attendance sessions require a
subject and class, preserve their own roster snapshot and cannot overlap periods.
Older subject-less records remain readable. Slot labels are compared exactly,
matching the existing implementation; stable period identifiers are not introduced.

### Remaining integration boundaries

The live website still uses its existing backend calls; these Python endpoints
are not connected until the external host is available. Admin faculty sign-in
activity still uses the working current implementation.
Python does not pretend to expose privileged auth-admin reads without a key,
and this service never requests a service-role key or copies passwords.
Sign-up, sign-in, recovery and token refresh stay with existing Cloud Auth.
This is an expanded core API, not a completed replacement of every current call.
Automated ERP tests cover writes using simulated provider responses; real staff
writes still need an authorized staff-session integration check before cutover.

Python file uploads accept a raw binary request body (not multipart), with its
MIME type as `Content-Type`. Files must be non-empty and at most 50 MiB for bounded
service memory; the existing storage bucket can impose a lower limit. Ownership
and UUID paths are assigned by the service. Failed metadata creation attempts
storage cleanup, and deletion reports cleanup failures explicitly. These API
safety limits do not change existing frontend upload controls.

Attendance, Timesheet, Resources, invitations and administration continue to use
their existing implementation; none are routed through Python yet.

## Local development

Run from this directory, using Python 3.11 or later:

```sh
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
```

Set the existing **public** connection settings in the ignored `.env` file:

| Setting | Purpose |
| --- | --- |
| `SUPABASE_URL` | Externally reachable production Cloud API origin, not the viewer-authenticated preview proxy or a sandbox-local address |
| `SUPABASE_PUBLISHABLE_KEY` | Existing publishable API key; never a service-role or secret key |
| `ALLOWED_ORIGINS` | Comma-separated exact frontend origins, including the preview or published site you intend to use |

Do not create another project or try to obtain a service-role key. The Python
service does not require one. Hosting configuration can be completed with the
existing public connection settings when the external service is available.

```sh
set -a
. ./.env
set +a
.venv/bin/uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

Run tests separately:

```sh
.venv/bin/python -m pytest tests -q
```

Tests use simulated Cloud responses and never require a real password or token.

## External deployment (Render example)

1. Save this project to the connected Git repository.
2. In a Render account, create a Web Service from that repository.
3. Choose Docker and set **Root Directory** to `backend`; the Dockerfile is
   `Dockerfile` within that directory. Leave the Docker command override empty.
4. Set the three environment values above. Use HTTPS origins for the public app.
5. Set the health-check path to `/healthz` and deploy. The container uses Render's
   `PORT` automatically. Hosting may incur charges; free plans can sleep.
6. Confirm `/healthz` and `/docs` on the new HTTPS service address.
7. Supply the service address to connect the frontend. Until then, the existing
   website remains unchanged and working; Python is not part of its live flow.

When connecting the frontend, obtain the current access token from the existing
auth client for each request and send it only to the configured trusted Python
API as `Authorization: Bearer <current access token>`. Never put it in URLs, logs,
local configuration, or a second authentication store. Keep token refresh and
sign-out under the existing auth client. An expired token returns 401.

Future Python endpoints must be migrated and tested one module at a time.
Staff privileges must come from protected `user_roles` or existing authorized
database functions, not profile fields or editable account metadata. Reads and
writes must keep using the caller's token so database policies remain effective.