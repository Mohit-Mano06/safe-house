import { useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PAGE } from '@/services/api'

export type Fields = Record<string, string | null>

export function Problem({ error }: { error: Error | null }) {
  return error && <p className="problem" role="alert">{error.message}</p>
}

/** Submits its named inputs as an object; blank inputs become null. */
export function ActionForm({ label, submit, clear, children }: {
  label: string; submit: (fields: Fields) => Promise<unknown>; clear?: boolean; children: ReactNode
}) {
  const client = useQueryClient()
  const save = useMutation({ mutationFn: submit, onSuccess: () => client.invalidateQueries() })
  return (
    <form onSubmit={e => {
      e.preventDefault()
      const form = e.currentTarget
      const fields = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value).trim() || null]))
      save.mutate(fields, { onSuccess: () => { if (clear) form.reset() } })
    }}>
      {children}
      <button disabled={save.isPending}>{save.isPending ? 'Saving…' : label}</button>
      <Problem error={save.error} />
      {save.isSuccess && <p role="status">Saved.</p>}
    </form>
  )
}

export function Select({ label, name, value, options }: {
  label: string; name: string; value?: string | null; options: readonly (string | readonly [string, string])[]
}) {
  // Keyed on the options so the saved value is selected once they have loaded.
  return (
    <label>{label}
      <select key={options.length} name={name} defaultValue={value ?? undefined}>
        {options.map(option => {
          const [id, text] = typeof option === 'string' ? [option, option] : option
          return <option key={id} value={id}>{text}</option>
        })}
      </select>
    </label>
  )
}

export function PagedList<T extends { id: string }>({ name, load, row }: {
  name: unknown[]; load: (offset: number) => Promise<T[]>; row: (item: T) => ReactNode
}) {
  const [offset, setOffset] = useState(0)
  const list = useQuery({ queryKey: [...name, offset], queryFn: () => load(offset) })
  return (
    <>
      <Problem error={list.error} />
      {list.isPending && <p role="status">Loading…</p>}
      {list.data?.length === 0 && <p>Nothing here yet.</p>}
      <ul>{list.data?.map(item => <li key={item.id}>{row(item)}</li>)}</ul>
      {(offset > 0 || list.data?.length === PAGE) && <p>
        <button type="button" disabled={!offset} onClick={() => setOffset(offset - PAGE)}>Previous</button>
        <button type="button" disabled={(list.data?.length ?? 0) < PAGE} onClick={() => setOffset(offset + PAGE)}>Next</button>
      </p>}
    </>
  )
}
