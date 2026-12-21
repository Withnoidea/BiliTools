import { Download, CheckCircle2, RotateCcw } from 'lucide-react'
import { downloadBlob, formatBytes } from '../lib/file'

interface ResultCardProps {
  results: { blob: Blob; name: string; label?: string }[]
  onReset: () => void
  loading?: boolean
  loadingText?: string
}

export function ResultCard({ results, onReset, loading, loadingText }: ResultCardProps) {
  if (loading) {
    return (
      <div className="card flex flex-col items-center justify-center px-6 py-12">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
        <p className="mt-4 text-sm font-medium text-ink-700">{loadingText ?? '正在处理，请稍候…'}</p>
        <p className="mt-1 text-xs text-ink-500">文件只在本机处理，不会上传</p>
      </div>
    )
  }

  if (results.length === 0) return null

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-emerald-50/50 px-5 py-3.5">
        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        <span className="text-sm font-semibold text-emerald-700">
          处理完成 · 共 {results.length} 个文件
        </span>
      </div>
      <ul className="divide-y divide-slate-100">
        {results.map((result, index) => (
          <li key={`${result.name}-${index}`} className="flex items-center gap-3 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-900">{result.name}</p>
              <p className="text-xs text-ink-500">
                {result.label ? `${result.label} · ` : ''}
                {formatBytes(result.blob.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, result.name)}
              className="btn-primary !px-3.5 !py-2"
            >
              <Download className="h-4 w-4" />
              下载
            </button>
          </li>
        ))}
      </ul>
      <div className="border-t border-slate-100 px-5 py-3">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-brand-600"
        >
          <RotateCcw className="h-4 w-4" />
          重新处理
        </button>
      </div>
    </div>
  )
}
