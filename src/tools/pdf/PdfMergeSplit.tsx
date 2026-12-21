import { useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import { ArrowDown, ArrowUp, Trash2, Combine, Scissors } from 'lucide-react'
import { Dropzone } from '../../components/Dropzone'
import { ResultCard } from '../../components/ResultCard'
import { baseName, readAsArrayBuffer } from '../../lib/file'

type Mode = 'merge' | 'split'

interface Source {
  file: File
  pages: number
}

interface Result {
  blob: Blob
  name: string
  label: string
}

/** 把 pdf-lib 输出的 Uint8Array 转成独立 ArrayBuffer，兼容 Blob 构造 */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

export function PdfMergeSplit() {
  const [mode, setMode] = useState<Mode>('merge')
  const [files, setFiles] = useState<File[]>([])
  const [sources, setSources] = useState<Source[]>([])
  const [splitMode, setSplitMode] = useState<'each' | 'range'>('each')
  const [range, setRange] = useState('1-3')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const activeFile = files[0] ?? null
  const activeSource = sources.find((s) => s.file === activeFile)

  // 文件变化时读取每个 PDF 的页数
  const handleFilesChange = async (next: File[]) => {
    setFiles(next)
    setResults([])
    setError('')
    const list: Source[] = []
    try {
      for (const file of next) {
        const bytes = await readAsArrayBuffer(file)
        const pdf = await PDFDocument.load(bytes)
        list.push({ file, pages: pdf.getPageCount() })
      }
      setSources(list)
    } catch {
      setError('无法读取 PDF，请确认文件未损坏或未加密')
      setSources([])
    }
  }

  const move = (index: number, direction: -1 | 1) => {
    const next = [...files]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setFiles(next)
  }

  const remove = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
    setResults([])
  }

  const handleMerge = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const merged = await PDFDocument.create()
      for (const file of files) {
        const pdf = await PDFDocument.load(await readAsArrayBuffer(file))
        const copied = await merged.copyPages(pdf, pdf.getPageIndices())
        copied.forEach((page) => merged.addPage(page))
      }
      const blob = new Blob([toArrayBuffer(await merged.save())], { type: 'application/pdf' })
      setResults([
        {
          blob,
          name: `merged-${files.length}-files.pdf`,
          label: `${files.length} 个文件合并`,
        },
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : '合并失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleSplit = async () => {
    if (!activeFile) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const src = await PDFDocument.load(await readAsArrayBuffer(activeFile))
      const total = src.getPageCount()
      const out: Result[] = []

      const ranges: [number, number][] = []
      if (splitMode === 'each') {
        for (let i = 0; i < total; i++) ranges.push([i, i])
      } else {
        const parts = range.split(',')
        for (const part of parts) {
          const match = part.trim().match(/^(\d+)\s*-\s*(\d+)$/)
          const single = part.trim().match(/^(\d+)$/)
          if (match) {
            const start = Math.max(1, parseInt(match[1]))
            const end = Math.min(total, parseInt(match[2]))
            if (start <= end) ranges.push([start - 1, end - 1])
          } else if (single) {
            const p = parseInt(single[1])
            if (p >= 1 && p <= total) ranges.push([p - 1, p - 1])
          }
        }
      }

      if (ranges.length === 0) {
        setError('页码范围无效，请检查输入（如 1-3,5,7-9）')
        setLoading(false)
        return
      }

      for (const [start, end] of ranges) {
        const pdf = await PDFDocument.create()
        const copied = await pdf.copyPages(src, Array.from({ length: end - start + 1 }, (_, i) => start + i))
        copied.forEach((page) => pdf.addPage(page))
        const blob = new Blob([toArrayBuffer(await pdf.save())], { type: 'application/pdf' })
        out.push({
          blob,
          name: `${baseName(activeFile.name)}-p${start + 1}${end > start ? `-p${end + 1}` : ''}.pdf`,
          label: end > start ? `第 ${start + 1}–${end + 1} 页` : `第 ${start + 1} 页`,
        })
      }
      setResults(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : '拆分失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setFiles([])
    setSources([])
    setResults([])
    setError('')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-5 sm:p-6">
        {/* 模式切换 */}
        <div className="mb-6 flex gap-2">
          <button
            type="button"
            onClick={() => { setMode('merge'); setResults([]) }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
              mode === 'merge'
                ? 'border-brand-400 bg-brand-50 text-brand-600'
                : 'border-slate-200 text-ink-700 hover:border-brand-300'
            }`}
          >
            <Combine className="h-4 w-4" />
            合并 PDF
          </button>
          <button
            type="button"
            onClick={() => { setMode('split'); setResults([]) }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
              mode === 'split'
                ? 'border-brand-400 bg-brand-50 text-brand-600'
                : 'border-slate-200 text-ink-700 hover:border-brand-300'
            }`}
          >
            <Scissors className="h-4 w-4" />
            拆分 PDF
          </button>
        </div>

        <h2 className="mb-4 text-sm font-semibold text-ink-900">
          {mode === 'merge' ? '1. 选择要合并的 PDF（按顺序）' : '1. 选择要拆分的 PDF'}
        </h2>
        <Dropzone
          accept="application/pdf,.pdf"
          multiple={mode === 'merge'}
          files={files}
          onChange={handleFilesChange}
          hint={mode === 'merge' ? '可多选，下方列表可调整顺序' : '选择一个 PDF 文件'}
        />

        {/* 文件列表 */}
        {files.length > 0 && (
          <ul className="mt-4 space-y-2">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
              >
                {mode === 'merge' ? (
                  <>
                    <span className="w-6 shrink-0 text-center text-xs font-semibold text-ink-500">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink-900">{file.name}</p>
                      <p className="text-xs text-ink-500">
                        {sources.find((s) => s.file === file)?.pages ?? '…'} 页
                      </p>
                    </div>
                    <button type="button" onClick={() => move(index, -1)} className="rounded p-1 text-ink-500 hover:bg-slate-100" aria-label="上移">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => move(index, 1)} className="rounded p-1 text-ink-500 hover:bg-slate-100" aria-label="下移">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => remove(index)} className="rounded p-1 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label="删除">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink-900">{file.name}</p>
                      <p className="text-xs text-ink-500">共 {activeSource?.pages ?? '…'} 页</p>
                    </div>
                    <button type="button" onClick={() => remove(index)} className="rounded p-1 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label="删除">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* 拆分选项 */}
        {mode === 'split' && activeFile && (
          <div className="mt-6">
            <span className="label">拆分方式</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSplitMode('each')}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                  splitMode === 'each' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'
                }`}
              >
                每页单独拆分
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('range')}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                  splitMode === 'range' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'
                }`}
              >
                按页码范围
              </button>
            </div>
            {splitMode === 'range' && (
              <div className="mt-4">
                <label className="label" htmlFor="page-range">页码范围（逗号分隔，如 1-3,5,7-9）</label>
                <input
                  id="page-range"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="input"
                  placeholder="1-3,5,7-9"
                />
                <p className="mt-1 text-xs text-ink-500">共 {activeSource?.pages ?? '…'} 页，每段会生成一个 PDF</p>
              </div>
            )}
          </div>
        )}

        <button
          className="btn-primary mt-6 w-full"
          disabled={files.length === 0 || loading}
          onClick={mode === 'merge' ? handleMerge : handleSplit}
        >
          {mode === 'merge' ? '合并 PDF' : '拆分 PDF'}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      {/* 结果区 */}
      <div className="mt-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 下载结果</h2>
        {results.length === 0 && !loading ? (
          <div className="card flex min-h-[180px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">处理结果会显示在这里</p>
          </div>
        ) : (
          <ResultCard results={results} onReset={reset} loading={loading} />
        )}
      </div>
    </div>
  )
}
