export type ToolCategory = 'image' | 'photo' | 'pdf' | 'qrcode' | 'stamp'

export interface ToolMeta {
  id: string
  name: string
  description: string
  category: ToolCategory
  icon: string
  accent: string
  tags: string[]
  badge?: string
}

export interface CategoryMeta {
  id: ToolCategory | 'all'
  name: string
  description: string
}
