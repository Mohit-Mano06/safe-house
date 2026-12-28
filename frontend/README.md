# Safe House frontend

React and Firebase Auth integration for the existing Safe House repository. The landing page, authentication UI and sample project chooser are implemented. The actual tool interface and FastAPI project data integration remain separate work.

## Local development

Use the team's Node 22+ toolchain.

    npm ci
    npm test
    npm run typecheck
    npm run build
    npm run dev

Copy .env.example to .env.local and fill the Firebase Web app configuration. The Vite development server supports sign-in and the sample chooser. Registration email dispatch requires the Vercel serverless endpoint. Use the Vercel preview or Vercel CLI development environment with the server variables configured for registration.

## Firebase access

- Keep public account creation disabled in Firebase Authentication.
- Enable email/password and email-link sign-in. Authorize the exact preview hostname.
- An administrator pre-provisions approved users with their email address, no password, and emailVerified false. Do not mark users verified manually. The user completes the email link, then creates their own password.
- The four provisioned Firebase UIDs are listed in the preview membership policy. Update this list and the server-side approved email list together when approving or revoking members. Disable revoked accounts in Firebase.
- Vercel preview requires VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID, SAFEHOUSE_APPROVED_EMAILS (comma-separated) and SAFEHOUSE_ORIGIN (exact https origin).
- Never commit .env.local, passwords, private credentials or tokens. Only the Firebase Web app configuration is client-facing.

## Scope and security

A successful Firebase email-link sign-in proves inbox ownership. Its temporary browser-session authentication state can resume password creation after refreshing. An invalid or used link can be replaced. The registration API returns an account-neutral response and only dispatches links for server-approved addresses.

The protected preview is explicitly sample data. It checks Firebase email verification and the provisioned member UID before rendering. The serverless API independently authorizes a Firebase token via Google's Identity Toolkit account lookup and the server-side approved address list. This preview does not connect to the FastAPI project data, and client route protection alone must never authorize real data. The backend must enforce verified identity, current approval, project membership and roles on every protected operation.

## Verification

The preview at https://safehouse-auth-136b1.vercel.app was exercised with a real approved account: email delivery, verification, password creation, password sign-in, refresh persistence, logout, and rejection of signed-out direct /projects access. A disallowed registration created no account. Local Node tests cover membership, error handling, authorization lookup, and the sample chooser. The team CI checks dependencies, lint, TypeScript and builds after commit. Google popup and cross-device session behavior still require team checks.

Keep this pull request focused on the frontend and Firebase flow. The project picker currently uses in-memory demo data, and the tool interface is the next design phase.
