'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  createInventorySchema,
  updateInventorySchema,
} from '@/lib/validations';
import type { ApiResponse, InventoryWithRelations } from '@/lib/types';

export async function createInventory(
  formData: FormData
): Promise<ApiResponse<InventoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to create an inventory',
      };
    }

    const data = {
      name: formData.get('name') as string,
      description: (formData.get('description') as string) || undefined,
      color: (formData.get('color') as string) || undefined,
      icon: (formData.get('icon') as string) || undefined,
    };

    const validatedFields = createInventorySchema.safeParse(data);
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message:
          validatedFields.error.errors[0]?.message || 'Validation failed',
      };
    }

    const inventory = await prisma.inventory.create({
      data: {
        ...validatedFields.data,
        userId: session.user.id,
      },
      include: {
        user: true,
        categories: true,
        items: true,
        _count: {
          select: {
            items: true,
            categories: true,
          },
        },
      },
    });

    revalidatePath('/inventories');

    return {
      success: true,
      data: inventory,
      message: 'Inventory created successfully',
    };
  } catch (error) {
    console.error('Create inventory error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to create inventory. Please try again.',
    };
  }
}

export async function getInventories(): Promise<
  ApiResponse<InventoryWithRelations[]>
> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view inventories',
      };
    }

    const inventories = await prisma.inventory.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        user: true,
        categories: true,
        items: true,
        _count: {
          select: {
            items: true,
            categories: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      success: true,
      data: inventories,
    };
  } catch (error) {
    console.error('Get inventories error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch inventories. Please try again.',
    };
  }
}

export async function getInventoryById(
  id: string
): Promise<ApiResponse<InventoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view this inventory',
      };
    }

    const inventory = await prisma.inventory.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        user: true,
        categories: {
          include: {
            _count: {
              select: {
                items: true,
              },
            },
          },
        },
        items: {
          include: {
            category: true,
          },
        },
        _count: {
          select: {
            items: true,
            categories: true,
          },
        },
      },
    });

    if (!inventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      };
    }

    return {
      success: true,
      data: inventory,
    };
  } catch (error) {
    console.error('Get inventory error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch inventory. Please try again.',
    };
  }
}

export async function updateInventory(
  id: string,
  formData: FormData
): Promise<ApiResponse<InventoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to update this inventory',
      };
    }

    const data = {
      name: (formData.get('name') as string) || undefined,
      description: (formData.get('description') as string) || undefined,
      color: (formData.get('color') as string) || undefined,
      icon: (formData.get('icon') as string) || undefined,
    };

    const validatedFields = updateInventorySchema.safeParse(data);
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message:
          validatedFields.error.errors[0]?.message || 'Validation failed',
      };
    }

    // Check if inventory exists and belongs to user
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingInventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      };
    }

    const inventory = await prisma.inventory.update({
      where: { id },
      data: validatedFields.data,
      include: {
        user: true,
        categories: true,
        items: true,
        _count: {
          select: {
            items: true,
            categories: true,
          },
        },
      },
    });

    revalidatePath('/inventories');
    revalidatePath(`/inventories/${id}`);

    return {
      success: true,
      data: inventory,
      message: 'Inventory updated successfully',
    };
  } catch (error) {
    console.error('Update inventory error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to update inventory. Please try again.',
    };
  }
}

export async function deleteInventory(id: string): Promise<ApiResponse> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to delete this inventory',
      };
    }

    // Check if inventory exists and belongs to user
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: {
            items: true,
          },
        },
      },
    });

    if (!existingInventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      };
    }

    if (existingInventory._count.items > 0) {
      return {
        success: false,
        error: 'Cannot delete',
        message:
          'Cannot delete inventory that contains items. Please move or delete all items first.',
      };
    }

    await prisma.inventory.delete({
      where: { id },
    });

    revalidatePath('/inventories');
    redirect('/inventories');
  } catch (error) {
    console.error('Delete inventory error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete inventory. Please try again.',
    };
  }
}
