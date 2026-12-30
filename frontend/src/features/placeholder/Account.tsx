import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api'
import { Problem } from './ui'

function Result({ title, load }: { title: string; load: () => Promise<unknown> }) {
  const result = useQuery({ queryKey: [title], queryFn: load })
  return (
    <>
      <h2>{title}</h2>
      <Problem error={result.error} />
      <pre>{result.isPending ? 'Loading…' : JSON.stringify(result.data, null, 2)}</pre>
    </>
  )
}

export function Account() {
  return (
    <>
      <h1>Account and API status</h1>
      <Result title="GET /auth/me" load={api.authMe} />
      <Result title="GET /users/me" load={api.usersMe} />
      <Result title="GET /health" load={api.health} />
      <Result title="GET /" load={api.root} />
    </>
  )
}
