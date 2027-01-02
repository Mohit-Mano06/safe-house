# EAST-23 — Database-backed application approval

## Operator setup

Apply migrations before starting the API. Revision 20270102_0005 creates an independent singleton bootstrap marker. It does not add any email automatically.

1. On the intended database, review current accounts and approvals. Back up any existing shared database before migration.
2. Set `SAFEHOUSE_FIRST_APPROVED_EMAIL` in the backend's private environment to the agreed first approved address. This is a single address. Do not commit actual addresses or credentials.
3. From `backend/` run `alembic upgrade head`.
4. Only for the initial initialization of this database, run:

```powershell
python -m app.seed_approval --confirm-initial-install
```

With Docker Compose, after migration use `docker compose exec backend python -m app.seed_approval --confirm-initial-install`. The backend service receives the new seed variable via Compose. Remove the seed setting after successful initialization. API startup and normal protected requests never seed. Repeating the command is harmless: the durable singleton marker blocks all later attempts, including an empty registry after revocation. If the registry is already populated, the command closes bootstrap without adding another address. Failed validation rolls back the marker. Do not drop the marker on a deployed database or rerun initial installation after restoring an old backup.

An approved user can sign in with a verified password/Google Firebase identity. Approval is not a global admin role. Project creation currently grants its own Admin membership. No global administrator role or management UI is introduced by EAST-23. Confirm the inactive-account rule (SEC-07) and the bootstrap/migration design during team review before rollout.

## Temporary manual operations until Sprint 4

Authorized database operators only. Use a syntactically valid trimmed, lowercase address. PostgreSQL's existing lower-case check alone does not validate formatting.

```sql
INSERT INTO allowed_emails (email) VALUES ('name@example.com');
DELETE FROM allowed_emails WHERE email = 'name@example.com';
UPDATE users SET is_active = false, updated_at = now()
WHERE firebase_uid = 'uid-from-authorized-record';
```

Keep the frontend registration list (`SAFEHOUSE_APPROVED_EMAILS` in the frontend server environment) synchronized manually for now. The backend does not read that setting and does not fall back to it. Revoke approval by removing the registry row. Deactivation provides an independent guard for an existing profile. Reinstating access is a deliberate operator action. No global-admin grant is inferred.

## Request contract

The shared FastAPI dependency verifies signed Firebase token claims and revocation with the Admin SDK, then checks the normalized verified email and provider. It queries the current database on each protected request, using the same request-scoped session as the route. Existing inactive profiles and conflicting UID/email associations are denied, including a changed email until an operator reconciles the identity. No unapproved profile is created. A new UID cannot inherit a different UID's existing record. Read the current project role only in subsequent project-level authorization (EAST-24).

401 = missing, invalid, expired or revoked token. 403 = valid but unapproved, unverified, unsupported provider, inactive or conflicting identity. 503 = verifier or database approval lookup unavailable. No secret, token or database details are returned in approval errors. Firebase verification and approval are tested with mocked Firebase claims and a real database; real Firebase end-to-end testing remains separate.

## Rollout and rollback

Prepare and explicitly initialize the approval registry before serving traffic. Never migrate a shared environment without its owner's approval and a backup. Downgrading 0005 alone removes the bootstrap marker, while downgrading 0004 removes the registry itself. Do not use downgrade as ordinary rollback after approval initialization. Restore a consistent backup or use a reviewed forward fix. Keep the old frontend list until the registration flow is migrated. Project-level role changes are out of scope for EAST-23.
