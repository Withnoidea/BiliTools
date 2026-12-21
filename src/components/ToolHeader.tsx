import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ToolIcon } from './ToolIcon'
import type { ToolMeta } from '../types'

export function ToolHeader({ tool }: { tool: ToolMeta }) {
  return (
    <div className="mb-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        返回工具箱
      </Link>
      <div className="mt-5 flex items-center gap-4">
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tool.accent} text-white shadow-card`}
        >
          <ToolIcon name={tool.icon} className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            {tool.name}
          </h1>
          <p className="mt-1 text-sm text-ink-500">{tool.description}</p>
        </div>
      </div>
    </div>
  )
}
