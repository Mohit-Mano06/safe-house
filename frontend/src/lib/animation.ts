export const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.body.classList.contains('still')
export function animate(
  el: Element | null,
  frames: Keyframe[],
  duration = 280,
  easing = 'cubic-bezier(.2,.75,.2,1)',
  delay = 0,
) {
  if (!el || reduced()) return
  return el.animate(frames, { duration, easing, delay, fill: 'backwards' })
}
export const fade = [
  { opacity: 0, transform: 'translateY(4px)' },
  { opacity: 1, transform: 'none' },
]
