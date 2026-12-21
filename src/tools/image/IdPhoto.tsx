import { useEffect, useRef, useState } from 'react'
import { HelpCircle, X, Download, RefreshCw } from 'lucide-react'
import { Dropzone, type DropzoneHandle } from '../../components/Dropzone'
import { BlobThumb } from '../../components/BlobThumb'
import {
  baseName,
  canvasToBlob,
  canvasToBlobWithinSize,
  downloadBlob,
  formatBytes,
  loadImage,
  readAsDataURL,
} from '../../lib/file'

interface Result {
  blob: Blob
  name: string
  label: string
}

// 标准证件照尺寸（像素，按 300dpi 计算）
const SIZES = [
  {
    label: '一寸', w: 295, h: 413, note: '25×35mm',
    usage: '简历、社保卡、驾驶证；英语四六级、计算机等级考试、教师资格证等报名常用。',
  },
  {
    label: '小一寸', w: 260, h: 378, note: '22×32mm',
    usage: '部分考试报名（自考、成人高考等）、港澳通行证及部分单位证件。',
  },
  {
    label: '二寸', w: 413, h: 579, note: '35×49mm',
    usage: '护照、毕业证书、职业资格证书；公务员考试、研究生考试报名常用。',
  },
  {
    label: '小二寸', w: 390, h: 567, note: '33×48mm',
    usage: '多数国家签证申请、职称考试、执业医师/药师等资格考试报名。',
  },
  {
    label: '护照', w: 354, h: 472, note: '30×40mm',
    usage: '部分国家签证与护照申请的标准照规格。',
  },
]

const BACKGROUNDS = [
  { label: '白底', value: '#ffffff' },
  { label: '蓝底', value: '#4386d0' },
  { label: '红底', value: '#d82f2f' },
]

type BgMode = 'keep' | 'replace'

/**
 * 背景替换（简化版泛洪填充）：
 * 从四条边统计主色作为背景色，将图片中与背景色相近的连通区域替换为目标色。
 * 适用于纯色背景的证件照；复杂背景建议配合抠图工具。
 */
function replaceBackground(canvas: HTMLCanvasElement, targetColor: string, tolerance: number) {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const imageData = ctx.getImageData(0, 0, w, h)
  const data = imageData.data

  const hexToRgb = (hex: string): [number, number, number] => {
    const n = parseInt(hex.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const [tr, tg, tb] = hexToRgb(targetColor)

  // 从四条边采样并量化统计"主色"作为背景色：
  // 相比取平均，主色不会被贴边的人像（头发/肩膀）拉偏，白底/蓝底照片更稳。
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>()
  const sampleEdge = (x: number, y: number) => {
    const i = (y * w + x) * 4
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const key = `${r >> 4},${g >> 4},${b >> 4}`
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.r += r; bucket.g += g; bucket.b += b; bucket.count++
    } else {
      buckets.set(key, { r, g, b, count: 1 })
    }
  }
  for (let x = 0; x < w; x++) { sampleEdge(x, 0); sampleEdge(x, h - 1) }
  for (let y = 0; y < h; y++) { sampleEdge(0, y); sampleEdge(w - 1, y) }
  let dominant = { r: 0, g: 0, b: 0, count: 0 }
  for (const bucket of buckets.values()) {
    if (bucket.count > dominant.count) dominant = bucket
  }
  const sr = dominant.r / dominant.count
  const sg = dominant.g / dominant.count
  const sb = dominant.b / dominant.count

  const isBg = (r: number, g: number, b: number) =>
    Math.abs(r - sr) < tolerance && Math.abs(g - sg) < tolerance && Math.abs(b - sb) < tolerance

  // 从四边开始的 BFS 泛洪，只替换与背景连通且颜色相近的像素
  const visited = new Uint8Array(w * h)
  const queue: number[] = []
  const pushEdge = (x: number, y: number) => {
    const idx = y * w + x
    if (visited[idx]) return
    const i = idx * 4
    if (isBg(data[i], data[i + 1], data[i + 2])) {
      visited[idx] = 1
      queue.push(idx)
    }
  }
  for (let x = 0; x < w; x++) { pushEdge(x, 0); pushEdge(x, h - 1) }
  for (let y = 0; y < h; y++) { pushEdge(0, y); pushEdge(w - 1, y) }

  while (queue.length) {
    const idx = queue.pop()!
    const x = idx % w
    const y = Math.floor(idx / w)
    const i = idx * 4
    data[i] = tr; data[i + 1] = tg; data[i + 2] = tb; data[i + 3] = 255
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ]
    for (const n of neighbors) {
      if (n < 0 || visited[n]) continue
      const ni = n * 4
      if (isBg(data[ni], data[ni + 1], data[ni + 2])) {
        visited[n] = 1
        queue.push(n)
      }
    }
  }
  ctx.putImageData(imageData, 0, 0)
}

export function IdPhoto() {
  const [files, setFiles] = useState<File[]>([])
  const [sizeIndex, setSizeIndex] = useState(0)
  const [bgMode, setBgMode] = useState<BgMode>('replace')
  const [bgColor, setBgColor] = useState('#4386d0')
  const [tolerance, setTolerance] = useState(45)
  const [limitSize, setLimitSize] = useState(false)
  const [targetKB, setTargetKB] = useState(50)
  const [showSizeHelp, setShowSizeHelp] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestId = useRef(0)
  const dropzoneRef = useRef<DropzoneHandle>(null)

  const size = SIZES[sizeIndex]
  const activeFile = files[activeIndex] ?? null

  // 参数或选中文件变化 → 实时重新生成预览（防抖 + 竞态处理）
  useEffect(() => {
    if (!activeFile) {
      setResult(null)
      setError('')
      return
    }
    const myId = ++requestId.current
    setLoading(true)
    setError('')
    const timer = setTimeout(async () => {
      try {
        const img = await loadImage(await readAsDataURL(activeFile))
        const canvas = document.createElement('canvas')
        canvas.width = size.w
        canvas.height = size.h
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = bgMode === 'replace' ? bgColor : '#ffffff'
        ctx.fillRect(0, 0, size.w, size.h)

        // 以短边铺满，居中裁剪（cover）
        const scale = Math.max(size.w / img.naturalWidth, size.h / img.naturalHeight)
        const drawW = img.naturalWidth * scale
        const drawH = img.naturalHeight * scale
        ctx.drawImage(img, (size.w - drawW) / 2, (size.h - drawH) / 2, drawW, drawH)

        if (bgMode === 'replace') {
          replaceBackground(canvas, bgColor, tolerance)
        }

        const blob = limitSize
          ? await canvasToBlobWithinSize(canvas, targetKB)
          : await canvasToBlob(canvas, 'image/jpeg', 0.95)
        if (myId !== requestId.current) return
        const actualKB = blob.size / 1024
        const exceeds = limitSize && actualKB > targetKB
        setResult({
          blob,
          name: `${baseName(activeFile.name)}-${size.label}-${bgMode === 'replace' ? '换底' : '原底'}.jpg`,
          label: `${size.label} ${size.w}×${size.h} · ${formatBytes(blob.size)}${exceeds ? '（已到画质下限，仍超限）' : ''}`,
        })
      } catch (err) {
        if (myId === requestId.current) {
          setError(err instanceof Error ? err.message : '生成失败，请重试')
        }
      } finally {
        if (myId === requestId.current) setLoading(false)
      }
    }, 120)
    return () => clearTimeout(timer)
  }, [activeFile, size.w, size.h, size.label, bgMode, bgColor, tolerance, limitSize, targetKB])

  const handleDownload = () => {
    if (result) downloadBlob(result.blob, result.name)
  }

  const handleFilesChange = (next: File[]) => {
    setFiles(next)
    if (activeIndex >= next.length) setActiveIndex(0)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">
          {activeFile ? '1. 照片预览与调整' : '1. 选择照片（建议纯色背景正面照）'}
        </h2>
        <Dropzone
          ref={dropzoneRef}
          accept="image/jpeg,image/png,image/webp"
          multiple
          preview
          hideDropArea={!!activeFile}
          files={files}
          onChange={handleFilesChange}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
          hint="建议背景为纯色、光线均匀，效果更佳"
        />

        {/* 上传后，原上传区位置直接显示成品预览，参数变化实时更新 */}
        {activeFile && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                {loading && <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-200 border-t-brand-500" />}
                实时预览
              </span>
              <button
                type="button"
                onClick={() => dropzoneRef.current?.open()}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                更换照片
              </button>
            </div>
            <div className="flex min-h-[240px] items-center justify-center">
              {result ? (
                <BlobThumb
                  blob={result.blob}
                  alt="证件照实时预览"
                  className={`max-h-[300px] rounded-lg border border-slate-200 bg-white shadow-sm ${loading ? 'opacity-60' : ''}`}
                />
              ) : (
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
              )}
            </div>
            {result && <p className="mt-3 text-center text-xs text-ink-500">{result.label}</p>}
          </div>
        )}

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="label !mb-0">证件照尺寸</span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSizeHelp((v) => !v)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-600"
                aria-label="查看尺寸用途说明"
              >
                <HelpCircle className="h-4 w-4" />
                尺寸说明
              </button>
              {showSizeHelp && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowSizeHelp(false)} />
                  <div className="absolute right-0 top-9 z-20 w-[20rem] max-w-[85vw] rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-ink-900">各尺寸常见用途</p>
                      <button
                        type="button"
                        onClick={() => setShowSizeHelp(false)}
                        className="rounded-lg p-1 text-ink-300 hover:bg-slate-100 hover:text-ink-700"
                        aria-label="关闭"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <ul className="space-y-2.5">
                      {SIZES.map((s) => (
                        <li key={s.label} className="text-xs leading-relaxed">
                          <span className="font-semibold text-ink-900">{s.label}</span>
                          <span className="ml-1 text-ink-300">{s.note}</span>
                          <p className="mt-0.5 text-ink-500">{s.usage}</p>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-ink-300">
                      仅供参考，请以报名网站的规格要求为准
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {SIZES.map((s, index) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSizeIndex(index)}
                className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                  sizeIndex === index
                    ? 'border-brand-400 bg-brand-50 text-brand-600'
                    : 'border-slate-200 text-ink-700 hover:border-brand-300'
                }`}
              >
                <span className="block text-sm font-semibold">{s.label}</span>
                <span className="block text-[10px] text-ink-500">{s.note}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <span className="label">背景处理</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setBgMode('keep')}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${bgMode === 'keep' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'}`}
            >
              保留原背景
            </button>
            <button
              type="button"
              onClick={() => setBgMode('replace')}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${bgMode === 'replace' ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'}`}
            >
              更换背景色
            </button>
          </div>
          {bgMode === 'replace' && (
            <div className="mt-4 space-y-4">
              <div>
                <span className="label">目标背景色</span>
                <div className="flex gap-2">
                  {BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.value}
                      type="button"
                      onClick={() => setBgColor(bg.value)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                        bgColor === bg.value ? 'border-brand-400 bg-brand-50 text-brand-600' : 'border-slate-200 text-ink-700'
                      }`}
                    >
                      <span className="h-4 w-4 rounded border border-black/10" style={{ background: bg.value }} />
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label" htmlFor="tolerance">颜色容差：<span className="text-brand-600">{tolerance}</span></label>
                <input id="tolerance" type="range" min="15" max="90" step="5" value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-brand-500" />
                <p className="mt-1 text-xs text-ink-500">换底不干净可调大，误伤人物边缘可调小</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between">
            <span className="label !mb-0">照片文件大小</span>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-500">
              <input
                type="checkbox"
                checked={limitSize}
                onChange={(e) => setLimitSize(e.target.checked)}
                className="h-4 w-4 accent-brand-500"
              />
              修改大小
            </label>
          </div>
          {limitSize ? (
            <div className="mt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-ink-500">目标大小</span>
                <span className="text-sm font-bold text-brand-600">{targetKB} KB</span>
              </div>
              <input
                type="range"
                min="5"
                max="500"
                step="5"
                value={targetKB}
                onChange={(e) => setTargetKB(Number(e.target.value))}
                className="w-full accent-brand-500"
                aria-label="目标文件大小"
              />
              <div className="mt-1 flex justify-between text-[10px] text-ink-300">
                <span>5 KB</span>
                <span>500 KB</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[20, 50, 100, 200].map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => setTargetKB(kb)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                      targetKB === kb
                        ? 'border-brand-400 bg-brand-50 text-brand-600'
                        : 'border-slate-200 text-ink-700 hover:border-brand-300'
                    }`}
                  >
                    {kb}KB
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-ink-500">
                拖动滑块调整目标体积，生成时会自动降低画质以满足要求
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-ink-500">
              默认输出较高质量 JPG；若上传受限，可勾选修改大小
            </p>
          )}
        </div>

        <button className="btn-primary mt-6 w-full" disabled={!result} onClick={handleDownload}>
          <Download className="h-4 w-4" />
          下载证件照
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {files.length > 1 && (
          <p className="mt-2 text-center text-xs text-ink-500">
            当前下载第 {activeIndex + 1} 张（共 {files.length} 张），点击上方列表切换
          </p>
        )}
      </div>
    </div>
  )
}
