import { useState } from 'react'
import jsQR from 'jsqr'
import { CheckCircle2, Copy } from 'lucide-react'
import { Dropzone } from '../../components/Dropzone'
import { loadImage, readAsDataURL } from '../../lib/file'

export function QrDecode() {
  const [files, setFiles] = useState<File[]>([])
  const [results, setResults] = useState<{ name: string; text: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<number | null>(null)

  const handleDecode = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const out: { name: string; text: string }[] = []
      for (const file of files) {
        const img = await loadImage(await readAsDataURL(file))
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, canvas.width, canvas.height)
        if (code) {
          out.push({ name: file.name, text: code.data })
        } else {
          out.push({ name: file.name, text: '' })
        }
      }
      setResults(out)
      if (out.every((r) => !r.text)) {
        setError('未识别到二维码，请确认图片清晰、二维码完整')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const copy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(index)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      setError('复制失败，请手动选择文本')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择二维码图片（支持多选）</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/bmp"
          multiple
          files={files}
          onChange={setFiles}
          hint="支持 JPG / PNG / WebP，确保二维码清晰完整"
        />
        <button className="btn-primary mt-6 w-full" disabled={files.length === 0 || loading} onClick={handleDecode}>
          解析二维码
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 识别结果</h2>
        {loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
            <p className="mt-4 text-sm text-ink-500">正在识别…</p>
          </div>
        ) : results.length === 0 ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">识别结果会显示在这里</p>
          </div>
        ) : (
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {results.map((result, index) => (
              <div key={`${result.name}-${index}`} className="p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-ink-500">{result.name}</span>
                  {result.text && (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 识别成功
                    </span>
                  )}
                </div>
                {result.text ? (
                  <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3">
                    <p className={`min-w-0 flex-1 break-all text-sm ${result.text.startsWith('http') ? 'text-brand-600 underline' : 'text-ink-900'}`}>
                      {result.text.startsWith('http') ? (
                        <a href={result.text} target="_blank" rel="noreferrer">{result.text}</a>
                      ) : (
                        result.text
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => copy(result.text, index)}
                      className="shrink-0 rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-brand-600"
                      aria-label="复制"
                    >
                      {copied === index ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-red-500">未识别到内容</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
