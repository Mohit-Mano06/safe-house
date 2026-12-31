import type { CSSProperties } from 'react'

const palette = ['95 233 194', '188 156 255', '255 170 104', '103 183 255']
export const people = ['light-dark(var(--l-27524c, #27524c), #9cdacf)', 'light-dark(var(--l-3c4b66, #3c4b66), #b9c8fc)', 'light-dark(var(--l-634251, #634251), #e7b7cb)', 'light-dark(var(--l-574227, #574227), #f1c792)', 'light-dark(var(--l-3e4d69, #3e4d69), #a0cdf6)']
export const tint = (i: number) =>
  ({ '--rgb': palette[i], '--accent': 'rgb(' + palette[i] + ')' }) as CSSProperties
