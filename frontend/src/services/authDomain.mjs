// Only the stable, explicitly authorized SafeHouse host has the transparent
// Firebase Hosting reverse proxy. Local and preview hosts keep their configured
// authDomain; never infer a trusted callback from an arbitrary hostname.
const productionOrigin = 'https://safehouse-team-preview.vercel.app'

export function workspaceAuthDomain(configuredDomain, origin) {
  return origin === productionOrigin ? 'safehouse-team-preview.vercel.app' : configuredDomain
}
