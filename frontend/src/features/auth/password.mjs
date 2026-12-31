export function passwordStrength(value) {
  const rules = [Array.from(value).length >= 12, /\d/.test(value), /[^\p{L}\p{N}\s]/u.test(value)]
  const grade = value ? 1 + rules.filter(Boolean).length : 0
  return {
    rules,
    valid: grade === 4,
    percent: grade * 25,
    tone: ['light-dark(var(--l-41506c, #41506c), #bdc4d3)', 'light-dark(#b44a4d, #fb8989)', 'light-dark(#976700, #efbb68)', 'light-dark(var(--l-3f70bd, #3f70bd), #78adff)', 'light-dark(var(--l-008b56, #008b56), #4edea3)'][grade],
    label: ['—', 'Weak', 'Fair', 'Good', 'Strong'][grade],
  }
}
