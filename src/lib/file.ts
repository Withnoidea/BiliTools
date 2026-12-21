/** 把字节数格式化为易读的大小 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`
}

/** 触发浏览器下载 Blob */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 读取文件为 Data URL */
export function readAsDataURL(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** 读取文件为 ArrayBuffer */
export function readAsArrayBuffer(file: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

/** 从文件名获取不带扩展名的名称 */
export function baseName(filename: string): string {
  return filename.replace(/\.[^.]+$/, '')
}

/** 获取文件扩展名（小写） */
export function extension(filename: string): string {
  const match = filename.match(/\.([^.]+)$/)
  return match ? match[1].toLowerCase() : ''
}

/** 把 canvas 转为 Blob */
export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('画布导出失败'))),
      type,
      quality,
    )
  })
}

/**
 * 将 canvas 编码为 JPEG，尽量控制在目标体积（KB）以内。
 * 保持像素尺寸不变，通过二分查找画质来逼近目标；
 * 若画质降到下限仍超限，返回最低画质结果（调用方可根据 blob.size 提示用户）。
 */
export async function canvasToBlobWithinSize(
  canvas: HTMLCanvasElement,
  targetKB: number,
): Promise<Blob> {
  const targetBytes = targetKB * 1024
  let blob = await canvasToBlob(canvas, 'image/jpeg', 1)
  if (blob.size <= targetBytes) return blob

  let low = 0.05
  let high = 1
  let best: Blob | null = null
  for (let i = 0; i < 9; i++) {
    const mid = (low + high) / 2
    blob = await canvasToBlob(canvas, 'image/jpeg', mid)
    if (blob.size <= targetBytes) {
      best = blob
      low = mid
    } else {
      high = mid
    }
  }
  if (best) return best
  return canvasToBlob(canvas, 'image/jpeg', 0.05)
}

/** 加载图片（HTMLImageElement） */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}
