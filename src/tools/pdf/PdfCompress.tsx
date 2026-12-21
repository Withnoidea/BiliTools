import { useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { jsPDF } from 'jspdf'
import { Download } from 'lucide-react'
import { Dropzone } from '../../components/Dropzone'
import { baseName, formatBytes, readAsArrayBuffer } from '../../lib/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface CompressResult {
  blob: Blob
  name: string
  label: string
}

/** 画质档位 → JPEG 质量与渲染缩放 */
const LEVELS = [
  { label: '轻度（高画质）', quality: 0.85, scale: 2 },
  { label: '中度（推荐）', quality: 0.7, scale: 1.5 },
  { label: '强力（小体积）', quality: 0.5, scale: 1.2 },
]

export function PdfCompress() {
  const [files, setFiles] = useState<File[]>([])
  const [level, setLevel] = useState(1)
  const [result, setResult] = useState<CompressResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')

  const activeFile = files[0] ?? null
  const config = LEVELS[level]

  const handleCompress = async () => {
    if (!activeFile) return
    setLoading(true)
    setError('')
    setResult(null)
    setProgress('正在加载 PDF…')
    try {
      const bytes = await readAsArrayBuffer(activeFile)
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(bytes) }).promise
      const total = pdf.numPages
      const out = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
      out.deletePage(1) // 移除默认空白页，改用每页实际尺寸

      for (let i = 1; i <= total; i++) {
        setProgress(`正在压缩第 ${i} / ${total} 页…`)
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: config.scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport }).promise

        const imgData = canvas.toDataURL('image/jpeg', config.quality)
        out.addPage([viewport.width, viewport.height])
        out.addImage(imgData, 'JPEG', 0, 0, viewport.width, viewport.height)
      }

      const blob = out.output('blob')
      const ratio = Math.round((1 - blob.size / activeFile.size) * 100)
      setResult({
        blob,
        name: `${baseName(activeFile.name)}-compressed.pdf`,
        label: `${formatBytes(activeFile.size)} → ${formatBytes(blob.size)}${ratio > 0 ? `（减小 ${ratio}%）` : ''}`,
      })
      setProgress('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '压缩失败，请重试')
      setProgress('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择要压缩的 PDF</h2>
        <Dropzone
          accept="application/pdf,.pdf"
          files={files}
          onChange={(next) => { setFiles(next); setResult(null); setError('') }}
          hint="选择一个 PDF；压缩后会转为图片型 PDF，文字将不可再编辑"
        />

        <div className="mt-6">
          <span className="label">压缩强度</span>
          <div className="grid grid-cols-3 gap-2">
            {LEVELS.map((l, index) => (
              <button
                key={l.label}
                type="button"
                onClick={() => setLevel(index)}
                className={`rounded-xl border px-2 py-3 text-center text-xs font-semibold transition-all ${
                  level === index
                    ? 'border-brand-400 bg-brand-50 text-brand-600'
                    : 'border-slate-200 text-ink-700 hover:border-brand-300'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-500">
            强度越大体积越小，但画质下降越明显。适合扫描件、图片型 PDF。
          </p>
        </div>

        <button
          className="btn-primary mt-6 w-full"
          disabled={!activeFile || loading}
          onClick={handleCompress}
        >
          {loading ? '压缩中…' : '压缩 PDF'}
        </button>

        {loading && (
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-brand-500" />
            </div>
            <p className="mt-1.5 text-xs text-ink-500">{progress}</p>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div className="mt-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {!result ? (
          <div className="card flex min-h-[160px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">压缩结果会显示在这里</p>
          </div>
        ) : (
          <div className="card flex items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-900">{result.name}</p>
              <p className="mt-1 text-xs text-ink-500">{result.label}</p>
            </div>
            <button
              className="btn-primary shrink-0"
              onClick={() => {
                const url = URL.createObjectURL(result.blob)
                const link = document.createElement('a')
                link.href = url
                link.download = result.name
                link.click()
                URL.revokeObjectURL(url)
              }}
            >
              <Download className="h-4 w-4" />
              下载
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
