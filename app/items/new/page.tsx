'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Package, Plus, X } from 'lucide-react'
import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { createItemSchema, CreateItemInput } from '@/lib/validations'
import { generateSKU } from '@/lib/utils'
import Link from 'next/link'

interface Inventory {
  id: string
  name: string
  color: string
}

interface Category {
  id: string
  name: string
  inventoryId: string
}

export default function NewItemPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [inventories, setInventories] = useState<Inventory[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState('')

  const preselectedInventoryId = searchParams.get('inventory')

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<CreateItemInput>({
    resolver: zodResolver(createItemSchema),
    defaultValues: {
      quantity: 0,
      minQuantity: 0,
      unit: 'pcs',
      tags: [],
      images: [],
      inventoryId: preselectedInventoryId || '',
    },
  })

  const selectedInventoryId = watch('inventoryId')

  useEffect(() => {
    const fetchInventories = async () => {
      try {
        const { getInventories } = await import('@/app/actions/inventories')
        const result = await getInventories()
        
        if (result.success && result.data) {
          const inventoryList = result.data.map(inv => ({
            id: inv.id,
            name: inv.name,
            color: inv.color || '#3B82F6',
          }))
          setInventories(inventoryList)
          
          // If no preselected inventory and we have inventories, select the first one
          if (!preselectedInventoryId && inventoryList.length > 0) {
            setValue('inventoryId', inventoryList[0].id)
          }
        }
      } catch (error) {
        console.error('Failed to fetch inventories:', error)
      }
    }

    fetchInventories()
  }, [preselectedInventoryId, setValue])

  useEffect(() => {
    const fetchCategories = async () => {
      if (!selectedInventoryId) {
        setCategories([])
        return
      }

      try {
        const { getCategoriesByInventory } = await import('@/app/actions/categories')
        const result = await getCategoriesByInventory(selectedInventoryId)
        
        if (result.success && result.data) {
          setCategories(result.data.map(cat => ({
            id: cat.id,
            name: cat.name,
            inventoryId: cat.inventoryId,
          })))
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
      }
    }

    fetchCategories()
  }, [selectedInventoryId])

  const onSubmit = async (data: CreateItemInput) => {
    setIsLoading(true)
    setError('')

    try {
      const formData = new FormData()
      
      // Basic fields
      formData.append('name', data.name)
      if (data.description) formData.append('description', data.description)
      if (data.sku) formData.append('sku', data.sku)
      if (data.barcode) formData.append('barcode', data.barcode)
      if (data.qrCode) formData.append('qrCode', data.qrCode)
      
      // Numbers
      formData.append('quantity', data.quantity.toString())
      if (data.minQuantity) formData.append('minQuantity', data.minQuantity.toString())
      if (data.maxQuantity) formData.append('maxQuantity', data.maxQuantity.toString())
      if (data.price) formData.append('price', data.price.toString())
      if (data.cost) formData.append('cost', data.cost.toString())
      
      // Other fields
      if (data.unit) formData.append('unit', data.unit)
      if (data.location) formData.append('location', data.location)
      if (data.notes) formData.append('notes', data.notes)
      
      // Arrays
      if (tags.length > 0) formData.append('tags', tags.join(','))
      if (data.images && data.images.length > 0) formData.append('images', data.images.join(','))
      
      // Dates
      if (data.expiryDate) formData.append('expiryDate', data.expiryDate.toISOString())
      if (data.purchaseDate) formData.append('purchaseDate', data.purchaseDate.toISOString())
      if (data.warrantyDate) formData.append('warrantyDate', data.warrantyDate.toISOString())
      
      // Relations
      formData.append('inventoryId', data.inventoryId)
      if (data.categoryId) formData.append('categoryId', data.categoryId)

      const { createItem } = await import('@/app/actions/items')
      const result = await createItem(formData)

      if (!result.success) {
        setError(result.message || 'Failed to create item')
        return
      }
      
      // Redirect to items page
      router.push('/items')
    } catch (error) {
      setError('Failed to create item. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const generateRandomSKU = () => {
    const sku = generateSKU('ITEM')
    setValue('sku', sku)
  }

  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      const updatedTags = [...tags, newTag.trim()]
      setTags(updatedTags)
      setValue('tags', updatedTags)
      setNewTag('')
    }
  }

  const removeTag = (tagToRemove: string) => {
    const updatedTags = tags.filter(tag => tag !== tagToRemove)
    setTags(updatedTags)
    setValue('tags', updatedTags)
  }

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTag()
    }
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/items">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Add New Item</h1>
            <p className="text-gray-600">Add a new item to your inventory</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Essential details about the item
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., MacBook Pro 16"
                    {...register('name')}
                    disabled={isLoading}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600">{errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="inventoryId">Inventory *</Label>
                  <select
                    id="inventoryId"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    {...register('inventoryId')}
                    disabled={isLoading}
                  >
                    <option value="">Select inventory</option>
                    {inventories.map((inventory) => (
                      <option key={inventory.id} value={inventory.id}>
                        {inventory.name}
                      </option>
                    ))}
                  </select>
                  {errors.inventoryId && (
                    <p className="text-sm text-red-600">{errors.inventoryId.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  rows={3}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Brief description of the item..."
                  {...register('description')}
                  disabled={isLoading}
                />
                {errors.description && (
                  <p className="text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sku">SKU</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateRandomSKU}
                      disabled={isLoading}
                    >
                      Generate
                    </Button>
                  </div>
                  <Input
                    id="sku"
                    placeholder="e.g., ITEM-ABC123"
                    {...register('sku')}
                    disabled={isLoading}
                  />
                  {errors.sku && (
                    <p className="text-sm text-red-600">{errors.sku.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categoryId">Category</Label>
                  <select
                    id="categoryId"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    {...register('categoryId')}
                    disabled={isLoading || !selectedInventoryId}
                  >
                    <option value="">No category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="text-sm text-red-600">{errors.categoryId.message}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inventory Details */}
          <Card>
            <CardHeader>
              <CardTitle>Inventory Details</CardTitle>
              <CardDescription>
                Quantity, pricing, and location information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="0"
                    {...register('quantity', { valueAsNumber: true })}
                    disabled={isLoading}
                  />
                  {errors.quantity && (
                    <p className="text-sm text-red-600">{errors.quantity.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minQuantity">Min Quantity</Label>
                  <Input
                    id="minQuantity"
                    type="number"
                    min="0"
                    {...register('minQuantity', { valueAsNumber: true })}
                    disabled={isLoading}
                  />
                  {errors.minQuantity && (
                    <p className="text-sm text-red-600">{errors.minQuantity.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Input
                    id="unit"
                    placeholder="e.g., pcs, kg, liters"
                    {...register('unit')}
                    disabled={isLoading}
                  />
                  {errors.unit && (
                    <p className="text-sm text-red-600">{errors.unit.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    {...register('price', { valueAsNumber: true })}
                    disabled={isLoading}
                  />
                  {errors.price && (
                    <p className="text-sm text-red-600">{errors.price.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Warehouse A-1, Shelf 3"
                    {...register('location')}
                    disabled={isLoading}
                  />
                  {errors.location && (
                    <p className="text-sm text-red-600">{errors.location.message}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle>Tags</CardTitle>
              <CardDescription>
                Add tags to help organize and search for this item
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Add a tag..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleTagKeyPress}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addTag}
                  disabled={isLoading || !newTag.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-red-600"
                        disabled={isLoading}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" asChild disabled={isLoading}>
              <Link href="/items">Cancel</Link>
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Creating...
                </>
              ) : (
                'Create Item'
              )}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
