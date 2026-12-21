import { useEffect, useRef, useState } from 'react'
import { createWorker, type Worker } from 'tesseract.js'
import { Copy, CheckCircle2, Download } from 'lucide-react'
import { Dropzone } from '../../components/Dropzone'
import { BlobThumb } from '../../components/BlobThumb'

const LANGUAGES = [
  { value: 'chi_sim+eng', label: '中文 + 英文' },
  { value: 'chi_sim', label: '简体中文' },
  { value: 'eng', label: 'English' },
  { value: 'jpn', label: '日本語' },
  { value: 'kor', label: '한국어' },
]

export function Ocr() {
  const [files, setFiles] = useState<File[]>([])
  const [lang, setLang] = useState('chi_sim+eng')
  const [text, setText] = useState('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const workerRef = useRef<Worker | null>(null)
  const currentLangRef = useRef('')
  const requestId = useRef(0)

  const activeFile = files[0] ?? null

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
    }
  }, [])

  const handleRecognize = async () => {
    if (!activeFile) return
    const myId = ++requestId.current
    setRunning(true)
    setError('')
    setText('')
    setProgress(0)
    setStatus('正在初始化识别引擎…')
    try {
      let worker = workerRef.current
      if (!worker) {
        worker = await createWorker(lang, 1, {
          logger: (m) => {
            if (m.status === 'recognizing text') setProgress(Math.round((m.progress ?? 0) * 100))
          },
        })
        workerRef.current = worker
        currentLangRef.current = lang
      } else if (currentLangRef.current !== lang) {
        // 语言变化时重新加载语言包
        setStatus('正在切换识别语言…')
        await worker.reinitialize(lang)
        currentLangRef.current = lang
      }
      setStatus('正在识别文字…')
      const { data } = await worker.recognize(activeFile)
      if (myId !== requestId.current) return
      setText(data.text.trim())
      setStatus('')
    } catch (err) {
      if (myId === requestId.current) {
        setError(err instanceof Error ? err.message : '识别失败，请重试或更换语言')
        setStatus('')
      }
    } finally {
      if (myId === requestId.current) setRunning(false)
    }
  }

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setError('复制失败，请手动选择文本')
    }
  }

  const downloadText = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ocr-result.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 选择图片（截图、照片均可）</h2>
        <Dropzone
          accept="image/jpeg,image/png,image/webp,image/bmp"
          files={files}
          onChange={(next) => { setFiles(next); setText('') }}
          hint="文字越清晰、背景越简单，识别越准确"
          preview
        />

        <div className="mt-6">
          <label className="label" htmlFor="ocr-lang">识别语言</label>
          <select
            id="ocr-lang"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="input"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-ink-500">首次识别需下载语言包，请稍候</p>
        </div>

        <button
          className="btn-primary mt-6 w-full"
          disabled={!activeFile || running}
          onClick={handleRecognize}
        >
          {running ? '识别中…' : '开始识别'}
        </button>

        {running && (
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-ink-500">{status} {progress > 0 ? `${progress}%` : ''}</p>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {activeFile && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="mb-2 text-xs font-semibold text-ink-700">识别图片</p>
            <BlobThumb blob={activeFile} alt="待识别图片" className="max-h-40 rounded-lg border border-slate-200 bg-white" />
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 识别结果</h2>
        {!text && !running ? (
          <div className="card flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm text-ink-500">识别出的文字会显示在这里</p>
          </div>
        ) : (
          <div className="card flex min-h-[320px] flex-col p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                {text && <><CheckCircle2 className="h-4 w-4" /> 识别完成</>}
              </span>
              {text && (
                <div className="flex gap-2">
                  <button type="button" onClick={copyText} className="btn-secondary !px-3 !py-1.5 !text-xs">
                    {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? '已复制' : '复制'}
                  </button>
                  <button type="button" onClick={downloadText} className="btn-secondary !px-3 !py-1.5 !text-xs">
                    <Download className="h-3.5 w-3.5" />
                    下载
                  </button>
                </div>
              )}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              readOnly={running}
              placeholder="识别结果…"
              className="min-h-[260px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-ink-900 outline-none focus:border-brand-400"
            />
          </div>
        )}
      </div>
    </div>
  )
}
