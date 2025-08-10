'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Package, 
  FolderOpen,
  MoreHorizontal,
  Settings
} from 'lucide-react'
import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRequireAuth } from '@/hooks/use-auth'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { InventoryWithRelations, CategoryWithRelations, ItemWithRelations } from '@/lib/types'

export default function InventoryDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useRequireAuth()
  const [inventory, setInventory] = useState<InventoryWithRelations | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const inventoryId = params.id as string

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const { getInventoryById } = await import('@/app/actions/inventories')
        const result = await getInventoryById(inventoryId)
        
        if (result.success && result.data) {
          setInventory(result.data)
        } else {
          setError(result.message || 'Failed to fetch inventory')
        }
      } catch (error) {
        console.error('Failed to fetch inventory:', error)
        setError('Failed to fetch inventory')
      } finally {
        setIsLoading(false)
      }
    }

    if (inventoryId) {
      fetchInventory()
    }
  }, [inventoryId])

  const handleDeleteInventory = async () => {
    if (!inventory || !confirm('Are you sure you want to delete this inventory? This action cannot be undone.')) {
      return
    }

    try {
      const { deleteInventory } = await import('@/app/actions/inventories')
      const result = await deleteInventory(inventory.id)
      
      if (result.success) {
        router.push('/inventories')
      } else {
        alert(result.message || 'Failed to delete inventory')
      }
    } catch (error) {
      console.error('Failed to delete inventory:', error)
      alert('Failed to delete inventory')
    }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading inventory...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  if (error || !inventory) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {error || 'Inventory not found'}
            </h3>
            <Button asChild>
              <Link href="/inventories">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Inventories
              </Link>
            </Button>
          </div>
        </div>
      </AppLayout>
    )
  }

  const totalValue = inventory.items.reduce((sum, item) => {
    const price = item.price ? Number(item.price) : 0
    return sum + (item.quantity * price)
  }, 0)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/inventories">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="flex items-center space-x-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: inventory.color || '#3B82F6' }}
              />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{inventory.name}</h1>
                <p className="text-gray-600">{inventory.description || 'No description'}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Button asChild>
              <Link href={`/items/new?inventory=${inventory.id}`}>
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/inventories/${inventory.id}/edit`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Inventory
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/inventories/${inventory.id}/categories/new`}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Category
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/inventories/${inventory.id}/settings`}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-red-600"
                  onClick={handleDeleteInventory}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Inventory
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inventory._count?.items || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inventory._count?.categories || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Created</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{formatDate(inventory.createdAt)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Categories */}
        {inventory.categories && inventory.categories.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
              <CardDescription>
                Organize your items into categories
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {inventory.categories.map((category) => (
                  <div
                    key={category.id}
                    className="p-4 border rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: category.color || '#6B7280' }}
                        />
                        <h3 className="font-medium">{category.name}</h3>
                      </div>
                      <Badge variant="secondary">
                        {category._count?.items || 0} items
                      </Badge>
                    </div>
                    {category.description && (
                      <p className="text-sm text-gray-600 mb-3">{category.description}</p>
                    )}
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link href={`/categories/${category.id}`}>
                        View Category
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Items */}
        {inventory.items && inventory.items.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Items</CardTitle>
                  <CardDescription>
                    Latest items in this inventory
                  </CardDescription>
                </div>
                <Button asChild variant="outline">
                  <Link href={`/items?inventory=${inventory.id}`}>
                    View All Items
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {inventory.items.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{item.name}</h4>
                      <p className="text-sm text-gray-600">
                        {item.quantity} {item.unit} • {item.location || 'No location'}
                      </p>
                    </div>
                    <div className="text-right">
                      {item.price && (
                        <p className="font-medium">{formatCurrency(Number(item.price))}</p>
                      )}
                      {item.category && (
                        <Badge variant="outline" className="text-xs">
                          {item.category.name}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty States */}
        {(!inventory.items || inventory.items.length === 0) && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No items yet
              </h3>
              <p className="text-gray-600 text-center mb-6">
                Start adding items to this inventory to track your stock.
              </p>
              <Button asChild>
                <Link href={`/items/new?inventory=${inventory.id}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Item
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
