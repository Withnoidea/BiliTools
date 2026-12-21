import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { UploadCloud, X, File as FileIcon } from 'lucide-react'
import { formatBytes } from '../lib/file'
import { BlobThumb } from './BlobThumb'

interface DropzoneProps {
  accept: string
  multiple?: boolean
  files: File[]
  onChange: (files: File[]) => void
  hint?: string
  /** 是否在文件列表中显示图片缩略图 */
  preview?: boolean
  /** 当前选中的文件索引（配合 onSelect 实现预览切换） */
  activeIndex?: number
  onSelect?: (index: number) => void
  /** 隐藏虚线上传区（保留隐藏 input，配合 ref.open() 使用） */
  hideDropArea?: boolean
}

export interface DropzoneHandle {
  open: () => void
}

export const Dropzone = forwardRef<DropzoneHandle, DropzoneProps>(function Dropzone(
  {
    accept,
    multiple = false,
    files,
    onChange,
    hint,
    preview = false,
    activeIndex,
    onSelect,
    hideDropArea = false,
  },
  ref,
) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useImperativeHandle(ref, () => ({
    open: () => inputRef.current?.click(),
  }))

  const addFiles = useCallback(
    (incoming: FileList | null) => {
      if (!incoming) return
      const list = Array.from(incoming)
      if (multiple) {
        onChange([...files, ...list])
      } else {
        onChange(list.slice(0, 1))
      }
    },
    [files, multiple, onChange],
  )

  const removeAt = (index: number) => {
    onChange(files.filter((_, i) => i !== index))
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {!hideDropArea && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            addFiles(e.dataTransfer.files)
          }}
          onClick={() => inputRef.current?.click()}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
            dragging
              ? 'border-brand-400 bg-brand-50'
              : 'border-slate-300 bg-white hover:border-brand-300 hover:bg-brand-50/40'
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 transition-transform group-hover:scale-110">
            <UploadCloud className="h-7 w-7" />
          </div>
          <p className="text-sm font-semibold text-ink-900">
            点击选择文件，或将文件拖到这里
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {hint ?? `支持 ${accept.replace(/,/g, ' / ')}`}
          </p>
        </div>
      )}

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              onClick={onSelect ? () => onSelect(index) : undefined}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all ${
                onSelect
                  ? 'cursor-pointer hover:border-brand-300'
                  : 'border-slate-200 bg-white'
              } ${
                activeIndex === index
                  ? 'border-brand-400 bg-brand-50/60'
                  : 'border-slate-200 bg-white'
              }`}
            >
              {preview ? (
                <BlobThumb
                  blob={file}
                  alt={file.name}
                  className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <FileIcon className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-900">{file.name}</p>
                <p className="text-xs text-ink-500">{formatBytes(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => removeAt(index)}
                className="rounded-lg p-1.5 text-ink-300 transition-colors hover:bg-slate-100 hover:text-ink-700"
                aria-label="移除文件"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
})
