import type { CSSProperties } from 'react'

const palette = ['95 233 194', '188 156 255', '255 170 104', '103 183 255']
export const people = ['#9cdacf', '#b9c8fc', '#e7b7cb', '#f1c792', '#a0cdf6']
export const tint = (i: number) =>
  ({ '--rgb': palette[i], '--accent': 'rgb(' + palette[i] + ')' }) as CSSProperties
