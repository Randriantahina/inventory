'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Package, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/app-layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRequireAuth } from '@/hooks/use-auth';

interface Inventory {
  id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  itemCount: number;
  totalValue: number;
  createdAt: string;
}

export default function InventoriesPage() {
  const { user } = useRequireAuth();
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchInventories = async () => {
      try {
        const { getInventories } = await import('@/app/actions/inventories');
        const result = await getInventories();

        if (result.success && result.data) {
          // Transform the data to match our interface
          const transformedInventories = result.data.map((inv) => ({
            id: inv.id,
            name: inv.name,
            description: inv.description,
            color: inv.color || '#3B82F6',
            icon: inv.icon || 'Package',
            itemCount: inv._count?.items || 0,
            totalValue: inv.items.reduce((sum, item) => {
              const price = item.price ? Number(item.price) : 0;
              return sum + item.quantity * price;
            }, 0),
            createdAt: inv.createdAt.toISOString(),
          }));
          setInventories(transformedInventories);
        } else {
          console.error('Failed to fetch inventories:', result.message);
        }
      } catch (error) {
        console.error('Failed to fetch inventories:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInventories();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading inventories...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventories</h1>
            <p className="text-gray-600">Manage your inventory collections</p>
          </div>
          <Button asChild>
            <Link href="/inventories/new">
              <Plus className="mr-2 h-4 w-4" />
              Create Inventory
            </Link>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Inventories
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inventories.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {inventories.reduce((sum, inv) => sum + inv.itemCount, 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(
                  inventories.reduce((sum, inv) => sum + inv.totalValue, 0)
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Inventories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {inventories.map((inventory) => (
            <Card
              key={inventory.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: inventory.color }}
                  />
                  <CardTitle className="text-lg">{inventory.name}</CardTitle>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/inventories/${inventory.id}/edit`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4">
                  {inventory.description || 'No description'}
                </CardDescription>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Items</span>
                    <Badge variant="secondary">{inventory.itemCount}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Value</span>
                    <span className="text-sm font-medium">
                      {formatCurrency(inventory.totalValue)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Created</span>
                    <span className="text-sm text-gray-500">
                      {formatDate(inventory.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/inventories/${inventory.id}`}>
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty state */}
        {inventories.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No inventories yet
              </h3>
              <p className="text-gray-600 text-center mb-6">
                Get started by creating your first inventory to organize your
                items.
              </p>
              <Button asChild>
                <Link href="/inventories/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Inventory
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
