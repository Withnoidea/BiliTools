import { useState } from 'react'
import imageCompression from 'browser-image-compression'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName, extension } from '../../lib/file'

interface Result {
  blob: Blob
  name: string
  label: string
}

export function ImageCompress() {
  const [files, setFiles] = useState<File[]>([])
  const [maxSizeMB, setMaxSizeMB] = useState(1)
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCompress = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const out: Result[] = []
      for (const file of files) {
        const compressed = await imageCompression(file, {
          maxSizeMB,
          maxWidthOrHeight: 4096,
          useWebWorker: true,
          fileType: file.type || 'image/jpeg',
        })
        const ext = extension(file.name) === 'jpg' ? 'jpg' : extension(file.name) || 'png'
        out.push({
          blob: compressed,
          name: `${baseName(file.name)}-compressed.${ext}`,
          label: `压缩至 ${(compressed.size / 1024 / 1024).toFixed(2)} MB`,
        })
      }
      setResults(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : '压缩失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setFiles([])
    setResults([])
    setError('')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择图片（支持多选）</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp"
          multiple
          files={files}
          onChange={setFiles}
          hint="支持 JPG / PNG / WebP，可一次选择多张"
        />

        <div className="mt-6">
          <label className="label" htmlFor="max-size">
            目标最大体积：<span className="text-brand-600">{maxSizeMB} MB</span>
          </label>
          <input
            id="max-size"
            type="range"
            min="0.1"
            max="5"
            step="0.1"
            value={maxSizeMB}
            onChange={(e) => setMaxSizeMB(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <p className="mt-1 text-xs text-ink-500">体积越小画质压缩越明显，通常 1MB 已能满足大多数上传需求</p>
        </div>

        <button
          className="btn-primary mt-6 w-full"
          disabled={files.length === 0 || loading}
          onClick={handleCompress}
        >
          开始压缩
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">压缩结果会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={reset} loading={loading} />
        )}
      </div>
    </div>
  )
}
