import { useSyncExternalStore } from 'react'
export type Route = '/' | '/login' | '/register' | '/projects'
const event = 'safehouse:route'
export function navigate(to: Route, replace = false) {
  if (location.pathname === to && !location.hash) return
  if (replace) history.replaceState(null, '', to)
  else history.pushState(null, '', to)
  dispatchEvent(new Event(event))
}
function subscribe(fn: () => void) {
  const update = () => dispatchEvent(new Event(event))
  addEventListener('popstate', update)
  addEventListener(event, fn)
  return () => {
    removeEventListener('popstate', update)
    removeEventListener(event, fn)
  }
}
export const useRoute = () => useSyncExternalStore(subscribe, () => location.pathname)
