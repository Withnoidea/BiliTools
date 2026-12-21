import { useState } from 'react'
import { jsPDF } from 'jspdf'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName, loadImage, readAsDataURL } from '../../lib/file'

interface Result {
  blob: Blob
  name: string
  label: string
}

type PageSize = 'a4' | 'letter' | 'fit'

export function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([])
  const [pageSize, setPageSize] = useState<PageSize>('fit')
  const [margin, setMargin] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const move = (index: number, direction: -1 | 1) => {
    const next = [...files]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setFiles(next)
  }

  const remove = (index: number) => setFiles(files.filter((_, i) => i !== index))

  const handleConvert = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      let pdf: jsPDF | null = null
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const dataUrl = await readAsDataURL(file)
        const img = await loadImage(dataUrl)

        let pageW: number
        let pageH: number
        if (pageSize === 'fit') {
          // 页面尺寸跟随图片比例
          const pxToMm = 25.4 / 96
          pageW = img.naturalWidth * pxToMm + margin * 2
          pageH = img.naturalHeight * pxToMm + margin * 2
          if (pdf === null) {
            pdf = new jsPDF({
              orientation: pageW >= pageH ? 'landscape' : 'portrait',
              unit: 'mm',
              format: [pageW, pageH],
            })
          } else {
            pdf.addPage([pageW, pageH])
          }
        } else {
          if (pdf === null) {
            pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: pageSize })
          } else {
            pdf.addPage()
          }
          const dims = pdf.internal.pageSize
          pageW = dims.getWidth()
          pageH = dims.getHeight()
        }

        const maxW = pageW - margin * 2
        const maxH = pageH - margin * 2
        const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight)
        const w = img.naturalWidth * ratio
        const h = img.naturalHeight * ratio
        const x = (pageW - w) / 2
        const y = (pageH - h) / 2
        const format = file.type === 'image/png' ? 'PNG' : file.type === 'image/webp' ? 'WEBP' : 'JPEG'
        pdf.addImage(dataUrl, format, x, y, w, h)
      }
      const blob = pdf!.output('blob')
      setResults([
        {
          blob,
          name: `${baseName(files[0].name)}-images.pdf`,
          label: `${files.length} 页`,
        },
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成 PDF 失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择图片并调整顺序</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp"
          multiple
          files={files}
          onChange={setFiles}
          hint="图片顺序即 PDF 页序，可上下调整"
        />

        {files.length > 1 && (
          <ul className="mt-4 space-y-2">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <span className="w-6 shrink-0 text-center text-xs font-semibold text-ink-500">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink-900">{file.name}</span>
                <button type="button" onClick={() => move(index, -1)} className="rounded p-1 text-ink-500 hover:bg-slate-100" aria-label="上移">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => move(index, 1)} className="rounded p-1 text-ink-500 hover:bg-slate-100" aria-label="下移">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => remove(index)} className="rounded p-1 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label="删除">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div>
            <span className="label">页面大小</span>
            <div className="flex gap-2">
              {([['fit', '适应图片'], ['a4', 'A4'], ['letter', 'Letter']] as [PageSize, string][]).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPageSize(value)}
                  className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold transition-all ${
                    pageSize === value
                      ? 'border-brand-400 bg-brand-50 text-brand-600'
                      : 'border-slate-200 text-ink-700 hover:border-brand-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="margin">边距：<span className="text-brand-600">{margin} mm</span></label>
            <input
              id="margin"
              type="range"
              min="0"
              max="20"
              step="1"
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>
        </div>

        <button className="btn-primary mt-6 w-full" disabled={files.length === 0 || loading} onClick={handleConvert}>
          生成 PDF
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">生成的 PDF 会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={() => { setFiles([]); setResults([]); setError('') }} loading={loading} />
        )}
      </div>
    </div>
  )
}
