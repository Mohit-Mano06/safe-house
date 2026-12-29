export function passwordStrength(value) {
  const rules = [Array.from(value).length >= 12, /\d/.test(value), /[^\p{L}\p{N}\s]/u.test(value)]
  const grade = value ? 1 + rules.filter(Boolean).length : 0
  return {
    rules,
    valid: grade === 4,
    percent: grade * 25,
    tone: ['#bdc4d3', '#fb8989', '#efbb68', '#78adff', '#4edea3'][grade],
    label: ['—', 'Weak', 'Fair', 'Good', 'Strong'][grade],
  }
}
