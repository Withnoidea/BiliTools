import { useState } from 'react'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName, canvasToBlob, loadImage, readAsDataURL } from '../../lib/file'

const FORMATS = [
  { value: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { value: 'image/png', label: 'PNG', ext: 'png' },
  { value: 'image/webp', label: 'WebP', ext: 'webp' },
  { value: 'image/bmp', label: 'BMP', ext: 'bmp' },
]

interface Result {
  blob: Blob
  name: string
  label: string
}

export function ImageFormat() {
  const [files, setFiles] = useState<File[]>([])
  const [target, setTarget] = useState('image/jpeg')
  const [quality, setQuality] = useState(0.92)
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const targetFormat = FORMATS.find((f) => f.value === target)!

  const handleConvert = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const out: Result[] = []
      for (const file of files) {
        const dataUrl = await readAsDataURL(file)
        const img = await loadImage(dataUrl)
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')!
        // JPG 无透明通道，先铺白底
        if (target === 'image/jpeg') {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        ctx.drawImage(img, 0, 0)
        const blob = await canvasToBlob(canvas, target, quality)
        out.push({
          blob,
          name: `${baseName(file.name)}.${targetFormat.ext}`,
          label: `转为 ${targetFormat.label}`,
        })
      }
      setResults(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择图片（支持多选）</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/bmp,image/gif"
          multiple
          files={files}
          onChange={setFiles}
          hint="支持 JPG / PNG / WebP / BMP / GIF（GIF 取首帧）"
        />

        <div className="mt-6">
          <span className="label">目标格式</span>
          <div className="grid grid-cols-4 gap-2">
            {FORMATS.map((format) => (
              <button
                key={format.value}
                type="button"
                onClick={() => setTarget(format.value)}
                className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition-all ${
                  target === format.value
                    ? 'border-brand-400 bg-brand-50 text-brand-600'
                    : 'border-slate-200 bg-white text-ink-700 hover:border-brand-300'
                }`}
              >
                {format.label}
              </button>
            ))}
          </div>
        </div>

        {(target === 'image/jpeg' || target === 'image/webp') && (
          <div className="mt-5">
            <label className="label" htmlFor="quality">
              图片质量：<span className="text-brand-600">{Math.round(quality * 100)}%</span>
            </label>
            <input
              id="quality"
              type="range"
              min="0.5"
              max="1"
              step="0.01"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>
        )}

        <button
          className="btn-primary mt-6 w-full"
          disabled={files.length === 0 || loading}
          onClick={handleConvert}
        >
          开始转换
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">转换结果会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={() => { setFiles([]); setResults([]); setError('') }} loading={loading} />
        )}
      </div>
    </div>
  )
}
