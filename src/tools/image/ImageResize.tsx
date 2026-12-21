import { useState } from 'react'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName, canvasToBlob, loadImage, readAsDataURL } from '../../lib/file'

interface Result {
  blob: Blob
  name: string
  label: string
}

const PRESETS = [
  { label: '原比例 50%', type: 'percent' as const, value: 50 },
  { label: '原比例 75%', type: 'percent' as const, value: 75 },
  { label: '微信头像 640', type: 'width' as const, value: 640 },
  { label: '通用 1080', type: 'width' as const, value: 1080 },
  { label: '头图 1920', type: 'width' as const, value: 1920 },
]

export function ImageResize() {
  const [files, setFiles] = useState<File[]>([])
  const [mode, setMode] = useState<'percent' | 'width'>('percent')
  const [percent, setPercent] = useState(50)
  const [width, setWidth] = useState(1080)
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    if (preset.type === 'percent') {
      setMode('percent')
      setPercent(preset.value)
    } else {
      setMode('width')
      setWidth(preset.value)
    }
  }

  const handleResize = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const out: Result[] = []
      for (const file of files) {
        const img = await loadImage(await readAsDataURL(file))
        const scale = mode === 'percent' ? percent / 100 : width / img.naturalWidth
        const targetW = Math.max(1, Math.round(img.naturalWidth * scale))
        const targetH = Math.max(1, Math.round(img.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')!
        ctx.imageSmoothingQuality = 'high'
        if (file.type === 'image/jpeg') {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, targetW, targetH)
        }
        ctx.drawImage(img, 0, 0, targetW, targetH)
        const blob = await canvasToBlob(canvas, file.type || 'image/png', 0.92)
        out.push({
          blob,
          name: `${baseName(file.name)}-resized.${file.type === 'image/png' ? 'png' : 'jpg'}`,
          label: `${targetW} × ${targetH}`,
        })
      }
      setResults(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : '调整失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const activePreset = PRESETS.find((p) =>
    p.type === mode && (p.type === 'percent' ? p.value === percent : p.value === width),
  )

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择图片（支持多选）</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp"
          multiple
          files={files}
          onChange={setFiles}
          hint="按比例缩放，保持原始纵横比"
        />

        <div className="mt-6">
          <span className="label">快捷预设</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                  activePreset?.label === preset.label
                    ? 'border-brand-400 bg-brand-50 text-brand-600'
                    : 'border-slate-200 text-ink-700 hover:border-brand-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <span className="label">自定义</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('percent')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${mode === 'percent' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'}`}
            >
              按百分比
            </button>
            <button
              type="button"
              onClick={() => setMode('width')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${mode === 'width' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'}`}
            >
              按宽度
            </button>
          </div>
          {mode === 'percent' ? (
            <div className="mt-4">
              <label className="label" htmlFor="resize-percent">缩放比例：<span className="text-brand-600">{percent}%</span></label>
              <input id="resize-percent" type="range" min="10" max="200" step="5" value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="w-full accent-brand-500" />
            </div>
          ) : (
            <div className="mt-4">
              <label className="label" htmlFor="resize-width">目标宽度（像素）</label>
              <input id="resize-width" type="number" min="1" max="10000" value={width} onChange={(e) => setWidth(Number(e.target.value))} className="input" />
            </div>
          )}
        </div>

        <button className="btn-primary mt-6 w-full" disabled={files.length === 0 || loading} onClick={handleResize}>
          调整尺寸
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">调整后的图片会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={() => { setFiles([]); setResults([]); setError('') }} loading={loading} />
        )}
      </div>
    </div>
  )
}
