import { useState } from 'react'
import heic2any from 'heic2any'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName } from '../../lib/file'

interface Result {
  blob: Blob
  name: string
  label: string
}

export function HeicToJpg() {
  const [files, setFiles] = useState<File[]>([])
  const [quality, setQuality] = useState(0.9)
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleConvert = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const out: Result[] = []
      for (const file of files) {
        const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality })
        const blobs = Array.isArray(converted) ? converted : [converted]
        blobs.forEach((blob, index) => {
          out.push({
            blob,
            name: `${baseName(file.name)}${blobs.length > 1 ? `-${index + 1}` : ''}.jpg`,
            label: '转为 JPG',
          })
        })
      }
      setResults(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败，请确认文件是有效的 HEIC 格式')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择 HEIC 图片（支持多选）</h2>
        <Dropzone
          accept=".heic,.heif,image/heic,image/heif"
          multiple
          files={files}
          onChange={setFiles}
          hint="iPhone 照片通常为 .heic / .heif 格式"
        />
        <div className="mt-6">
          <label className="label" htmlFor="heic-quality">
            输出质量：<span className="text-brand-600">{Math.round(quality * 100)}%</span>
          </label>
          <input
            id="heic-quality"
            type="range"
            min="0.5"
            max="1"
            step="0.01"
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
        </div>
        <button className="btn-primary mt-6 w-full" disabled={files.length === 0 || loading} onClick={handleConvert}>
          转换为 JPG
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">转换后的 JPG 会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={() => { setFiles([]); setResults([]); setError('') }} loading={loading} />
        )}
      </div>
    </div>
  )
}
