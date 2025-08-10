'use client'

import { useEffect, useState } from 'react'
import { 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  Calendar,
  Plus,
  BarChart3
} from 'lucide-react'
import { AppLayout } from '@/components/layout/app-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useRequireAuth } from '@/hooks/use-auth'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'
import Link from 'next/link'

interface DashboardStats {
  totalItems: number
  totalInventories: number
  lowStockItems: number
  expiringSoonItems: number
  totalValue: number
}

interface RecentActivity {
  id: string
  type: 'item_added' | 'item_updated' | 'low_stock' | 'expired'
  title: string
  description: string
  timestamp: string
}

export default function DashboardPage() {
  const { user } = useRequireAuth()
  const [stats, setStats] = useState<DashboardStats>({
    totalItems: 0,
    totalInventories: 0,
    lowStockItems: 0,
    expiringSoonItems: 0,
    totalValue: 0,
  })
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate API call - replace with actual API calls later
    const fetchDashboardData = async () => {
      try {
        // Mock data for now
        setStats({
          totalItems: 127,
          totalInventories: 3,
          lowStockItems: 8,
          expiringSoonItems: 3,
          totalValue: 45678.90,
        })

        setRecentActivity([
          {
            id: '1',
            type: 'item_added',
            title: 'New item added',
            description: 'MacBook Pro 16" added to Main Warehouse',
            timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
          },
          {
            id: '2',
            type: 'low_stock',
            title: 'Low stock alert',
            description: 'A4 Copy Paper is running low (10 remaining)',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
          },
          {
            id: '3',
            type: 'item_updated',
            title: 'Item updated',
            description: 'Standing Desk quantity updated',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), // 4 hours ago
          },
        ])
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'item_added':
        return <Plus className="h-4 w-4 text-green-600" />
      case 'item_updated':
        return <Package className="h-4 w-4 text-blue-600" />
      case 'low_stock':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'expired':
        return <Calendar className="h-4 w-4 text-red-600" />
      default:
        return <Package className="h-4 w-4 text-gray-600" />
    }
  }

  const getActivityBadgeVariant = (type: RecentActivity['type']) => {
    switch (type) {
      case 'item_added':
        return 'success'
      case 'item_updated':
        return 'default'
      case 'low_stock':
        return 'warning'
      case 'expired':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading dashboard...</p>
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
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.name || 'User'}!</p>
          </div>
          <div className="flex space-x-3">
            <Button asChild>
              <Link href="/items/new">
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/reports">
                <BarChart3 className="mr-2 h-4 w-4" />
                View Reports
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalItems}</div>
              <p className="text-xs text-muted-foreground">
                Across {stats.totalInventories} inventories
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
              <p className="text-xs text-muted-foreground">
                +2.5% from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.lowStockItems}</div>
              <p className="text-xs text-muted-foreground">
                Require attention
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
              <Calendar className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.expiringSoonItems}</div>
              <p className="text-xs text-muted-foreground">
                Within 30 days
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest updates and changes to your inventory
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-1">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.title}
                        </p>
                        <Badge variant={getActivityBadgeVariant(activity.type) as any}>
                          {activity.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{activity.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatRelativeTime(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Button asChild variant="outline" className="h-20 flex-col">
                  <Link href="/items/new">
                    <Plus className="h-6 w-6 mb-2" />
                    Add Item
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-20 flex-col">
                  <Link href="/inventories/new">
                    <Package className="h-6 w-6 mb-2" />
                    New Inventory
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-20 flex-col">
                  <Link href="/items?filter=low_stock">
                    <AlertTriangle className="h-6 w-6 mb-2" />
                    Low Stock
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-20 flex-col">
                  <Link href="/reports">
                    <BarChart3 className="h-6 w-6 mb-2" />
                    Reports
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
