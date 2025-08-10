'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, Filter, Package, AlertTriangle, Calendar } from 'lucide-react'
import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useRequireAuth } from '@/hooks/use-auth'
import { formatCurrency, formatDate, isLowStock, isExpiringSoon } from '@/lib/utils'

interface Item {
  id: string
  name: string
  description: string | null
  sku: string | null
  quantity: number
  minQuantity: number | null
  unit: string
  price: number | null
  location: string | null
  tags: string[]
  expiryDate: string | null
  inventory: {
    name: string
    color: string
  }
  category: {
    name: string
  } | null
}

export default function ItemsPage() {
  const { user } = useRequireAuth()
  const [items, setItems] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'low_stock' | 'expiring'>('all')

  useEffect(() => {
    // Mock data - replace with actual API call
    const fetchItems = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setItems([
          {
            id: '1',
            name: 'MacBook Pro 16"',
            description: 'Apple MacBook Pro 16-inch with M2 Pro chip',
            sku: 'MBP-16-M2-001',
            quantity: 5,
            minQuantity: 2,
            unit: 'pcs',
            price: 2499.99,
            location: 'Warehouse A-1',
            tags: ['laptop', 'apple', 'computer'],
            expiryDate: null,
            inventory: {
              name: 'Main Warehouse',
              color: '#3B82F6',
            },
            category: {
              name: 'Electronics',
            },
          },
          {
            id: '2',
            name: 'Standing Desk',
            description: 'Adjustable height standing desk with electric motor',
            sku: 'DESK-STAND-001',
            quantity: 12,
            minQuantity: 3,
            unit: 'pcs',
            price: 599.99,
            location: 'Office Floor 2',
            tags: ['desk', 'furniture', 'adjustable'],
            expiryDate: null,
            inventory: {
              name: 'Office Supplies',
              color: '#10B981',
            },
            category: {
              name: 'Furniture',
            },
          },
          {
            id: '3',
            name: 'A4 Copy Paper',
            description: 'White A4 copy paper, 500 sheets per ream',
            sku: 'PAPER-A4-001',
            quantity: 8,
            minQuantity: 10,
            unit: 'reams',
            price: 8.99,
            location: 'Supply Closet',
            tags: ['paper', 'office', 'stationery'],
            expiryDate: null,
            inventory: {
              name: 'Office Supplies',
              color: '#10B981',
            },
            category: {
              name: 'Office Supplies',
            },
          },
          {
            id: '4',
            name: 'Milk (Organic)',
            description: 'Fresh organic milk, 1 gallon',
            sku: 'MILK-ORG-001',
            quantity: 15,
            minQuantity: 5,
            unit: 'gallons',
            price: 4.99,
            location: 'Refrigerator A',
            tags: ['dairy', 'organic', 'perishable'],
            expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
            inventory: {
              name: 'Kitchen Supplies',
              color: '#F59E0B',
            },
            category: {
              name: 'Food & Beverages',
            },
          },
        ])
      } catch (error) {
        console.error('Failed to fetch items:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchItems()
  }, [])

  const filteredItems = items.filter(item => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesSearch = 
        item.name.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query) ||
        item.tags.some(tag => tag.toLowerCase().includes(query))
      
      if (!matchesSearch) return false
    }

    // Type filter
    switch (filterType) {
      case 'low_stock':
        return isLowStock(item.quantity, item.minQuantity)
      case 'expiring':
        return isExpiringSoon(item.expiryDate ? new Date(item.expiryDate) : null)
      default:
        return true
    }
  })

  const getItemStatus = (item: Item) => {
    if (isLowStock(item.quantity, item.minQuantity)) {
      return { label: 'Low Stock', variant: 'warning' as const }
    }
    if (isExpiringSoon(item.expiryDate ? new Date(item.expiryDate) : null)) {
      return { label: 'Expiring Soon', variant: 'destructive' as const }
    }
    return { label: 'In Stock', variant: 'success' as const }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading items...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Items</h1>
            <p className="text-gray-600">Manage your inventory items</p>
          </div>
          <Button asChild>
            <Link href="/items/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Link>
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Filter buttons */}
              <div className="flex gap-2">
                <Button
                  variant={filterType === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterType('all')}
                >
                  All Items
                </Button>
                <Button
                  variant={filterType === 'low_stock' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterType('low_stock')}
                >
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Low Stock
                </Button>
                <Button
                  variant={filterType === 'expiring' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterType('expiring')}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Expiring
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const status = getItemStatus(item)
            return (
              <Card key={item.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription className="mt-1">
                        {item.description || 'No description'}
                      </CardDescription>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Inventory and Category */}
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.inventory.color }}
                        />
                        <span className="text-gray-600">{item.inventory.name}</span>
                      </div>
                      {item.category && (
                        <Badge variant="outline">{item.category.name}</Badge>
                      )}
                    </div>

                    {/* Quantity and Location */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Quantity</span>
                        <p className="font-medium">
                          {item.quantity} {item.unit}
                        </p>
                      </div>
                      {item.location && (
                        <div>
                          <span className="text-gray-600">Location</span>
                          <p className="font-medium">{item.location}</p>
                        </div>
                      )}
                    </div>

                    {/* Price and SKU */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      {item.price && (
                        <div>
                          <span className="text-gray-600">Price</span>
                          <p className="font-medium">{formatCurrency(item.price)}</p>
                        </div>
                      )}
                      {item.sku && (
                        <div>
                          <span className="text-gray-600">SKU</span>
                          <p className="font-medium text-xs">{item.sku}</p>
                        </div>
                      )}
                    </div>

                    {/* Expiry Date */}
                    {item.expiryDate && (
                      <div className="text-sm">
                        <span className="text-gray-600">Expires</span>
                        <p className="font-medium">{formatDate(item.expiryDate)}</p>
                      </div>
                    )}

                    {/* Tags */}
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {item.tags.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{item.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="pt-3 border-t">
                      <Button asChild variant="outline" className="w-full">
                        <Link href={`/items/${item.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Empty state */}
        {filteredItems.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery || filterType !== 'all' ? 'No items found' : 'No items yet'}
              </h3>
              <p className="text-gray-600 text-center mb-6">
                {searchQuery || filterType !== 'all'
                  ? 'Try adjusting your search or filters.'
                  : 'Get started by adding your first item to track inventory.'}
              </p>
              {!searchQuery && filterType === 'all' && (
                <Button asChild>
                  <Link href="/items/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Item
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
