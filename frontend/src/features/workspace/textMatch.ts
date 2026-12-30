// Keep search and filter text matching consistent, including full-width keys
// and composed/decomposed Unicode. Scope and ranking remain view-specific.
export const normalizeText=(value:string)=>value.normalize('NFKC').trim().toLowerCase()
export const searchTerms=(query:string)=>normalizeText(query).split(/\s+/).filter(Boolean)
export const matchesTerms=(terms:string[],...fields:(string|null|undefined)[])=>{
  if(!terms.length)return true
  const normalized=fields.map(field=>normalizeText(field??''))
  return terms.every(term=>normalized.some(field=>field.includes(term)))
}
