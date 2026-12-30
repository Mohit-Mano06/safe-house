import {memo} from 'react'
import emblemUrl from '@/assets/logo.svg?inline'
const icons = [
  <img alt="" src={emblemUrl} />,
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="7.7" />
    <ellipse cx="12" cy="12" rx="12" ry="3.4" transform="rotate(-38 12 12)" />
  </svg>,
  <svg viewBox="0 0 24 24">
    <path d="M3 17 9 7h5L8 17zM11 17l6-10h5l-6 10z" />
  </svg>,
  <svg viewBox="0 0 24 24">
    <path d="M2 8q5-4 10 0t10 0M2 13q5-4 10 0t10 0M2 18q5-4 10 0t10 0" />
  </svg>,
]
export function Mark({ i }: { i: number }) {
  return <span className="emblem">{icons[i]}</span>
}
export const Weave=memo(function Weave({ i }: { i: number }) {
  return (
    <svg aria-hidden="true" className="weave" viewBox="0 0 300 180" preserveAspectRatio="none">
      {Array.from({ length: 34 }, (_, n) => {
        const t = n / 33
        const path = [
          'M-8 ' +
            (145 - t * 71) +
            ' C85 ' +
            (140 - t * 86) +
            ' 124 ' +
            (-74 + t * 270) +
            ' 328 ' +
            (78 - t * 110),
          'M4 ' +
            (103 - t * 78) +
            ' C155 ' +
            (137 - t * 155) +
            ' 84 ' +
            (-38 + t * 267) +
            ' 237 ' +
            (26 + t * 83) +
            ' S330 -5 360 50',
          'M-10 ' +
            (115 - t * 90) +
            ' C101 ' +
            (185 - t * 160) +
            ' 130 ' +
            (-75 + t * 214) +
            ' 193 ' +
            (37 + t * 30) +
            ' S283 ' +
            (165 - t * 224) +
            ' 335 ' +
            (10 + t * 76),
          'M-10 ' +
            (112 - t * 46) +
            ' Q73 ' +
            (30 + t * 180) +
            ' 137 ' +
            (83 - t * 68) +
            ' T308 ' +
            (105 - t * 156),
        ][i]
        return <path key={n} d={path} opacity={0.14 + 0.53 * Math.sin(t * Math.PI)} />
      })}
    </svg>
  )
})
