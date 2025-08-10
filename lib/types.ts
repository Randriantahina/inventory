import { User, Inventory, Category, Item, Alert, ItemMovement } from '@prisma/client'

// Extended types with relations
export type UserWithRelations = User & {
  inventories: Inventory[]
  items: Item[]
  alerts: Alert[]
}

export type InventoryWithRelations = Inventory & {
  user: User
  categories: Category[]
  items: Item[]
  _count?: {
    items: number
    categories: number
  }
}

export type CategoryWithRelations = Category & {
  inventory: Inventory
  parent?: Category
  children: Category[]
  items: Item[]
  _count?: {
    items: number
    children: number
  }
}

export type ItemWithRelations = Item & {
  user: User
  inventory: Inventory
  category?: Category
  movements: ItemMovement[]
  alerts: Alert[]
  customFields: Array<{
    id: string
    key: string
    value: string
    type: string
  }>
}

export type AlertWithRelations = Alert & {
  user: User
  item?: Item
}

// Form types
export interface CreateInventoryData {
  name: string
  description?: string
  color?: string
  icon?: string
}

export interface CreateCategoryData {
  name: string
  description?: string
  color?: string
  icon?: string
  parentId?: string
  inventoryId: string
}

export interface CreateItemData {
  name: string
  description?: string
  sku?: string
  barcode?: string
  qrCode?: string
  quantity: number
  minQuantity?: number
  maxQuantity?: number
  unit?: string
  price?: number
  cost?: number
  location?: string
  notes?: string
  tags: string[]
  images: string[]
  expiryDate?: Date
  purchaseDate?: Date
  warrantyDate?: Date
  inventoryId: string
  categoryId?: string
  customFields?: Array<{
    key: string
    value: string
    type: string
  }>
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Dashboard stats
export interface DashboardStats {
  totalItems: number
  totalInventories: number
  lowStockItems: number
  expiringSoonItems: number
  totalValue: number
  recentMovements: ItemMovement[]
  topCategories: Array<{
    category: Category
    itemCount: number
  }>
}

// Search and filter types
export interface ItemFilters {
  search?: string
  inventoryId?: string
  categoryId?: string
  tags?: string[]
  lowStock?: boolean
  expiringSoon?: boolean
  location?: string
  minQuantity?: number
  maxQuantity?: number
  minPrice?: number
  maxPrice?: number
}

export interface PaginationParams {
  page: number
  limit: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}
