import { z } from 'zod'

// User validation schemas
export const signUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

// Inventory validation schemas
export const createInventorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
  icon: z.string().max(50, 'Icon name must be less than 50 characters').optional(),
})

export const updateInventorySchema = createInventorySchema.partial()

// Category validation schemas
export const createCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
  icon: z.string().max(50, 'Icon name must be less than 50 characters').optional(),
  parentId: z.string().cuid().optional(),
  inventoryId: z.string().cuid('Invalid inventory ID'),
})

export const updateCategorySchema = createCategorySchema.partial().omit({ inventoryId: true })

// Item validation schemas
export const createItemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name must be less than 200 characters'),
  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),
  sku: z.string().max(100, 'SKU must be less than 100 characters').optional(),
  barcode: z.string().max(100, 'Barcode must be less than 100 characters').optional(),
  qrCode: z.string().max(100, 'QR code must be less than 100 characters').optional(),
  quantity: z.number().int().min(0, 'Quantity must be non-negative'),
  minQuantity: z.number().int().min(0, 'Minimum quantity must be non-negative').optional(),
  maxQuantity: z.number().int().min(0, 'Maximum quantity must be non-negative').optional(),
  unit: z.string().max(20, 'Unit must be less than 20 characters').optional(),
  price: z.number().min(0, 'Price must be non-negative').optional(),
  cost: z.number().min(0, 'Cost must be non-negative').optional(),
  location: z.string().max(200, 'Location must be less than 200 characters').optional(),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').optional(),
  tags: z.array(z.string().max(50, 'Tag must be less than 50 characters')).default([]),
  images: z.array(z.string().url('Invalid image URL')).default([]),
  expiryDate: z.date().optional(),
  purchaseDate: z.date().optional(),
  warrantyDate: z.date().optional(),
  inventoryId: z.string().cuid('Invalid inventory ID'),
  categoryId: z.string().cuid().optional(),
  customFields: z.array(z.object({
    key: z.string().min(1, 'Field key is required').max(100, 'Field key must be less than 100 characters'),
    value: z.string().max(500, 'Field value must be less than 500 characters'),
    type: z.enum(['text', 'number', 'date', 'boolean']).default('text'),
  })).default([]),
})

export const updateItemSchema = createItemSchema.partial().omit({ inventoryId: true })

// Item movement validation schemas
export const createItemMovementSchema = z.object({
  itemId: z.string().cuid('Invalid item ID'),
  type: z.enum(['IN', 'OUT', 'TRANSFER', 'ADJUSTMENT', 'DAMAGED', 'EXPIRED']),
  quantity: z.number().int().min(1, 'Quantity must be positive'),
  fromLocation: z.string().max(200, 'From location must be less than 200 characters').optional(),
  toLocation: z.string().max(200, 'To location must be less than 200 characters').optional(),
  reason: z.string().max(200, 'Reason must be less than 200 characters').optional(),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
})

// Alert validation schemas
export const createAlertSchema = z.object({
  type: z.enum(['LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRY_WARNING', 'EXPIRY_ALERT', 'CUSTOM']),
  title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters'),
  message: z.string().min(1, 'Message is required').max(500, 'Message must be less than 500 characters'),
  itemId: z.string().cuid().optional(),
})

// Search and filter validation schemas
export const itemFiltersSchema = z.object({
  search: z.string().max(200, 'Search term must be less than 200 characters').optional(),
  inventoryId: z.string().cuid().optional(),
  categoryId: z.string().cuid().optional(),
  tags: z.array(z.string()).optional(),
  lowStock: z.boolean().optional(),
  expiringSoon: z.boolean().optional(),
  location: z.string().max(200, 'Location must be less than 200 characters').optional(),
  minQuantity: z.number().int().min(0).optional(),
  maxQuantity: z.number().int().min(0).optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
})

export const paginationSchema = z.object({
  page: z.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.number().int().min(1, 'Limit must be at least 1').max(100, 'Limit must be at most 100').default(20),
  sortBy: z.string().max(50, 'Sort field must be less than 50 characters').optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// Export type inference
export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
export type CreateInventoryInput = z.infer<typeof createInventorySchema>
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>
export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
export type CreateItemInput = z.infer<typeof createItemSchema>
export type UpdateItemInput = z.infer<typeof updateItemSchema>
export type CreateItemMovementInput = z.infer<typeof createItemMovementSchema>
export type CreateAlertInput = z.infer<typeof createAlertSchema>
export type ItemFiltersInput = z.infer<typeof itemFiltersSchema>
export type PaginationInput = z.infer<typeof paginationSchema>
