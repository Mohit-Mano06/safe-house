# SafeHouse frontend

React frontend, Firebase Auth, project selection and sample workspace. The workspace
currently uses mock project and issue data; the FastAPI integration is pending.

## Local development

Use Node.js 22 or newer and npm. From the repository root:

```sh
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.
The Firebase web config is in .env.example except the API key. Copy the Web API key from Firebase Console > Project settings > Your apps into VITE_FIREBASE_API_KEY in .env.local.
No service account,
admin JSON, or OIDC token is required. Open http://localhost:5173 exactly.
Add localhost to Firebase Authentication > Settings > Authorized domains if needed.

The Vite development server proxies /api/access over HTTPS to
https://safehouse-team-preview.vercel.app. This is a real team Firebase environment,
so account creation, password resets and sign-ins affect actual team accounts.
Use only your own approved address. Never delete another member to test.
Email verification returns to the hosted login page; return to localhost afterwards
and sign in using your password. The proxy is for local development only.
Do not expose the dev server externally. The frontend does not bypass the hosted
server's Firebase token verification or email allowlist.

## Authentication

- Email signup: approved email, password, email verification, then sign-in.
- Google sign-in requires a verified approved email and an existing Firebase account
  while public account creation is disabled. Unused pre-created accounts can use Google;
  password-first signup requires the email not already exist.
- Existing passwords are never overwritten by signup. Use Forgot password.
- Account creation is handled on the production server through the existing
  restricted Vercel workload identity; developer PCs do not receive this privilege.
- The hosted server requires SAFEHOUSE_APPROVED_EMAILS and SAFEHOUSE_ORIGIN as
  server-only variables, in addition to the public Firebase configuration.
- Never commit .env.local, service-account files, private keys or tokens.

## Tests

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Smoke tests in Vercel builds also check the real Firebase read permission and
production account creation permission without creating users or sending emails.
For manual QA, test signup with your own approved unused email, verification, login,
Google sign-in, logout, refresh, incorrect password, and direct unauthenticated
navigation to /projects. Project and issue changes are in-memory sample data.

The backend API contract is in ../docs/api.md. The current stage includes the
workspace shell, board/list views and right-side panels; live data and full
end-to-end backend authorization still need integration.
