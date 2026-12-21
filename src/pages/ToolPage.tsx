import { Suspense } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { getTool } from '../tools'
import { toolComponents } from '../tools/registry'
import { ToolHeader } from '../components/ToolHeader'

export function ToolPage() {
  const { id } = useParams<{ id: string }>()
  const tool = id ? getTool(id) : undefined
  const Component = id ? toolComponents[id] : undefined

  if (!tool || !Component) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <ToolHeader tool={tool} />
      <Suspense
        fallback={
          <div className="card flex min-h-[320px] flex-col items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
            <p className="mt-4 text-sm text-ink-500">工具加载中…</p>
          </div>
        }
      >
        <Component />
      </Suspense>
    </div>
  )
}
