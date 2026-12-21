import type { CategoryMeta, ToolMeta } from './types'

/**
 * 工具元数据。这里只描述"有哪些工具"，具体组件在 tools/registry.ts 中映射。
 * 新增工具时：在此添加一条，并在 registry 中注册对应组件即可。
 */
export const tools: ToolMeta[] = [
  {
    id: 'image-compress',
    name: '图片压缩',
    description: '无损/有损压缩 JPG、PNG、WebP，显著减小体积，可用于考试报名与上传限制。',
    category: 'image',
    icon: 'Minimize2',
    accent: 'from-rose-400 to-pink-500',
    tags: ['JPG', 'PNG', 'WebP', '高频'],
    badge: '热门',
  },
  {
    id: 'image-format',
    name: '图片格式转换',
    description: '在 JPG、PNG、WebP、BMP、GIF 之间自由互转，满足不同平台的格式要求。',
    category: 'image',
    icon: 'FileImage',
    accent: 'from-sky-400 to-blue-500',
    tags: ['格式互转', '批量'],
  },
  {
    id: 'image-to-pdf',
    name: '图片转 PDF',
    description: '多张图片按顺序合成一个 PDF，支持自定义页面大小与边距，适合打印与材料提交。',
    category: 'pdf',
    icon: 'Images',
    accent: 'from-violet-400 to-purple-500',
    tags: ['PDF', '多图合成'],
    badge: '热门',
  },
  {
    id: 'heic-to-jpg',
    name: 'HEIC 转 JPG',
    description: '把 iPhone 拍摄的 HEIC 照片转换为通用的 JPG，解决 Windows/网页打不开的问题。',
    category: 'image',
    icon: 'Smartphone',
    accent: 'from-amber-400 to-orange-500',
    tags: ['HEIC', 'iPhone'],
  },
  {
    id: 'image-resize',
    name: '图片裁剪 / 尺寸调整',
    description: '按比例或指定像素缩放图片，支持常用尺寸预设，轻松适配头像与头图。',
    category: 'image',
    icon: 'Crop',
    accent: 'from-emerald-400 to-teal-500',
    tags: ['缩放', '裁剪', '尺寸'],
  },
  {
    id: 'id-photo',
    name: '证件照制作',
    description: '一寸/二寸等标准尺寸，自由更换蓝/白/红背景，一键生成合规证件照。',
    category: 'photo',
    icon: 'IdCard',
    accent: 'from-cyan-400 to-sky-500',
    tags: ['一寸', '二寸', '换背景'],
    badge: '精选',
  },
  {
    id: 'pdf-merge-split',
    name: 'PDF 合并 / 拆分',
    description: '多个 PDF 按顺序合并为一个，或按页/按范围拆分，交材料、整理合同必备。',
    category: 'pdf',
    icon: 'Combine',
    accent: 'from-red-400 to-rose-500',
    tags: ['合并', '拆分', '无水印'],
    badge: '热门',
  },
  {
    id: 'pdf-compress',
    name: 'PDF 压缩',
    description: '降低 PDF 体积，解决邮件附件、网站上传的大小限制，支持多档压缩强度。',
    category: 'pdf',
    icon: 'Minimize2',
    accent: 'from-orange-400 to-red-500',
    tags: ['压缩', '减小体积'],
  },
  {
    id: 'ocr',
    name: '图片转文字 OCR',
    description: '识别截图、照片中的文字，支持中英日韩多语言，抄题、提取资料、识别证件信息。',
    category: 'image',
    icon: 'ScanText',
    accent: 'from-teal-400 to-cyan-500',
    tags: ['文字识别', '截图', '多语言'],
    badge: '热门',
  },
  {
    id: 'qr-generate',
    name: '二维码生成',
    description: '把文字或链接生成二维码，可自定义颜色并下载高清图片。',
    category: 'qrcode',
    icon: 'QrCode',
    accent: 'from-indigo-400 to-violet-500',
    tags: ['生成', '链接', '文本'],
  },
  {
    id: 'qr-decode',
    name: '二维码解析',
    description: '上传二维码图片，快速识别其中的文字或链接内容。',
    category: 'qrcode',
    icon: 'ScanLine',
    accent: 'from-fuchsia-400 to-pink-500',
    tags: ['识别', '解析'],
  },
]

export const categories: CategoryMeta[] = [
  { id: 'all', name: '全部工具', description: '所有可用工具' },
  { id: 'image', name: '图片处理', description: '压缩、格式转换、裁剪与尺寸调整' },
  { id: 'photo', name: '证件照', description: '标准尺寸与换背景' },
  { id: 'pdf', name: 'PDF 工具', description: '图片与 PDF 互转' },
  { id: 'qrcode', name: '二维码', description: '生成与解析二维码' },
]

export const getTool = (id: string) => tools.find((tool) => tool.id === id)
