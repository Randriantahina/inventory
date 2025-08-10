'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  createItemSchema,
  updateItemSchema,
  itemFiltersSchema,
  paginationSchema,
} from '@/lib/validations';
import type {
  ApiResponse,
  ItemWithRelations,
  PaginatedResponse,
  ItemFiltersInput,
  PaginationInput,
} from '@/lib/types';

export async function createItem(
  formData: FormData
): Promise<ApiResponse<ItemWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to create an item',
      };
    }

    const data = {
      name: formData.get('name') as string,
      description: (formData.get('description') as string) || undefined,
      sku: (formData.get('sku') as string) || undefined,
      barcode: (formData.get('barcode') as string) || undefined,
      qrCode: (formData.get('qrCode') as string) || undefined,
      quantity: parseInt(formData.get('quantity') as string) || 0,
      minQuantity: formData.get('minQuantity')
        ? parseInt(formData.get('minQuantity') as string)
        : undefined,
      maxQuantity: formData.get('maxQuantity')
        ? parseInt(formData.get('maxQuantity') as string)
        : undefined,
      unit: (formData.get('unit') as string) || undefined,
      price: formData.get('price')
        ? parseFloat(formData.get('price') as string)
        : undefined,
      cost: formData.get('cost')
        ? parseFloat(formData.get('cost') as string)
        : undefined,
      location: (formData.get('location') as string) || undefined,
      notes: (formData.get('notes') as string) || undefined,
      tags: formData.get('tags')
        ? (formData.get('tags') as string).split(',').map((tag) => tag.trim())
        : [],
      images: formData.get('images')
        ? (formData.get('images') as string).split(',').map((img) => img.trim())
        : [],
      expiryDate: formData.get('expiryDate')
        ? new Date(formData.get('expiryDate') as string)
        : undefined,
      purchaseDate: formData.get('purchaseDate')
        ? new Date(formData.get('purchaseDate') as string)
        : undefined,
      warrantyDate: formData.get('warrantyDate')
        ? new Date(formData.get('warrantyDate') as string)
        : undefined,
      inventoryId: formData.get('inventoryId') as string,
      categoryId: (formData.get('categoryId') as string) || undefined,
    };

    const validatedFields = createItemSchema.safeParse(data);
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message:
          validatedFields.error.errors[0]?.message || 'Validation failed',
      };
    }

    // Check if inventory exists and belongs to user
    const inventory = await prisma.inventory.findFirst({
      where: {
        id: validatedFields.data.inventoryId,
        userId: session.user.id,
      },
    });

    if (!inventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      };
    }

    // Check if category exists and belongs to the same inventory
    if (validatedFields.data.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: validatedFields.data.categoryId,
          inventoryId: validatedFields.data.inventoryId,
        },
      });

      if (!category) {
        return {
          success: false,
          error: 'Invalid category',
          message: 'Category not found in this inventory',
        };
      }
    }

    const item = await prisma.item.create({
      data: {
        ...validatedFields.data,
        userId: session.user.id,
      },
      include: {
        user: true,
        inventory: true,
        category: true,
        customFields: true,
        movements: true,
        alerts: true,
      },
    });

    revalidatePath('/items');
    revalidatePath(`/inventories/${validatedFields.data.inventoryId}`);

    return {
      success: true,
      data: item,
      message: 'Item created successfully',
    };
  } catch (error) {
    console.error('Create item error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to create item. Please try again.',
    };
  }
}

export async function getItems(
  filters?: ItemFiltersInput,
  pagination?: PaginationInput
): Promise<ApiResponse<PaginatedResponse<ItemWithRelations>>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view items',
      };
    }

    const validatedFilters = itemFiltersSchema.safeParse(filters || {});
    const validatedPagination = paginationSchema.safeParse(pagination || {});

    if (!validatedFilters.success || !validatedPagination.success) {
      return {
        success: false,
        error: 'Invalid parameters',
        message: 'Invalid filter or pagination parameters',
      };
    }

    const { page, limit, sortBy, sortOrder } = validatedPagination.data;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      userId: session.user.id,
    };

    if (validatedFilters.data.search) {
      where.OR = [
        {
          name: { contains: validatedFilters.data.search, mode: 'insensitive' },
        },
        {
          description: {
            contains: validatedFilters.data.search,
            mode: 'insensitive',
          },
        },
        {
          sku: { contains: validatedFilters.data.search, mode: 'insensitive' },
        },
        { tags: { hasSome: [validatedFilters.data.search] } },
      ];
    }

    if (validatedFilters.data.inventoryId) {
      where.inventoryId = validatedFilters.data.inventoryId;
    }

    if (validatedFilters.data.categoryId) {
      where.categoryId = validatedFilters.data.categoryId;
    }

    if (validatedFilters.data.location) {
      where.location = {
        contains: validatedFilters.data.location,
        mode: 'insensitive',
      };
    }

    if (validatedFilters.data.tags && validatedFilters.data.tags.length > 0) {
      where.tags = { hasSome: validatedFilters.data.tags };
    }

    if (validatedFilters.data.minQuantity !== undefined) {
      where.quantity = {
        ...where.quantity,
        gte: validatedFilters.data.minQuantity,
      };
    }

    if (validatedFilters.data.maxQuantity !== undefined) {
      where.quantity = {
        ...where.quantity,
        lte: validatedFilters.data.maxQuantity,
      };
    }

    if (validatedFilters.data.minPrice !== undefined) {
      where.price = { ...where.price, gte: validatedFilters.data.minPrice };
    }

    if (validatedFilters.data.maxPrice !== undefined) {
      where.price = { ...where.price, lte: validatedFilters.data.maxPrice };
    }

    if (validatedFilters.data.lowStock) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { quantity: { lte: { minQuantity: true } } },
            {
              AND: [
                { minQuantity: { not: null } },
                { quantity: { lte: prisma.item.fields.minQuantity } },
              ],
            },
          ],
        },
      ];
    }

    if (validatedFilters.data.expiringSoon) {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      where.AND = [
        ...(where.AND || []),
        {
          expiryDate: {
            not: null,
            lte: thirtyDaysFromNow,
            gte: new Date(),
          },
        },
      ];
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy) {
      orderBy[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        include: {
          user: true,
          inventory: true,
          category: true,
          customFields: true,
          movements: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
          alerts: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.item.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      success: true,
      data: {
        data: items,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      },
    };
  } catch (error) {
    console.error('Get items error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch items. Please try again.',
    };
  }
}

export async function getItemById(
  id: string
): Promise<ApiResponse<ItemWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view this item',
      };
    }

    const item = await prisma.item.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        user: true,
        inventory: true,
        category: true,
        customFields: true,
        movements: {
          orderBy: { createdAt: 'desc' },
        },
        alerts: true,
      },
    });

    if (!item) {
      return {
        success: false,
        error: 'Not found',
        message: 'Item not found',
      };
    }

    return {
      success: true,
      data: item,
    };
  } catch (error) {
    console.error('Get item error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch item. Please try again.',
    };
  }
}

export async function updateItem(
  id: string,
  formData: FormData
): Promise<ApiResponse<ItemWithRelations>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to update this item',
      };
    }

    const data = {
      name: (formData.get('name') as string) || undefined,
      description: (formData.get('description') as string) || undefined,
      sku: (formData.get('sku') as string) || undefined,
      barcode: (formData.get('barcode') as string) || undefined,
      qrCode: (formData.get('qrCode') as string) || undefined,
      quantity: formData.get('quantity')
        ? parseInt(formData.get('quantity') as string)
        : undefined,
      minQuantity: formData.get('minQuantity')
        ? parseInt(formData.get('minQuantity') as string)
        : undefined,
      maxQuantity: formData.get('maxQuantity')
        ? parseInt(formData.get('maxQuantity') as string)
        : undefined,
      unit: (formData.get('unit') as string) || undefined,
      price: formData.get('price')
        ? parseFloat(formData.get('price') as string)
        : undefined,
      cost: formData.get('cost')
        ? parseFloat(formData.get('cost') as string)
        : undefined,
      location: (formData.get('location') as string) || undefined,
      notes: (formData.get('notes') as string) || undefined,
      tags: formData.get('tags')
        ? (formData.get('tags') as string).split(',').map((tag) => tag.trim())
        : undefined,
      images: formData.get('images')
        ? (formData.get('images') as string).split(',').map((img) => img.trim())
        : undefined,
      expiryDate: formData.get('expiryDate')
        ? new Date(formData.get('expiryDate') as string)
        : undefined,
      purchaseDate: formData.get('purchaseDate')
        ? new Date(formData.get('purchaseDate') as string)
        : undefined,
      warrantyDate: formData.get('warrantyDate')
        ? new Date(formData.get('warrantyDate') as string)
        : undefined,
      categoryId: (formData.get('categoryId') as string) || undefined,
    };

    const validatedFields = updateItemSchema.safeParse(data);
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message:
          validatedFields.error.errors[0]?.message || 'Validation failed',
      };
    }

    // Check if item exists and belongs to user
    const existingItem = await prisma.item.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingItem) {
      return {
        success: false,
        error: 'Not found',
        message: 'Item not found',
      };
    }

    // Check if category exists and belongs to the same inventory
    if (validatedFields.data.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: validatedFields.data.categoryId,
          inventoryId: existingItem.inventoryId,
        },
      });

      if (!category) {
        return {
          success: false,
          error: 'Invalid category',
          message: 'Category not found in this inventory',
        };
      }
    }

    const item = await prisma.item.update({
      where: { id },
      data: validatedFields.data,
      include: {
        user: true,
        inventory: true,
        category: true,
        customFields: true,
        movements: true,
        alerts: true,
      },
    });

    revalidatePath('/items');
    revalidatePath(`/items/${id}`);
    revalidatePath(`/inventories/${item.inventoryId}`);

    return {
      success: true,
      data: item,
      message: 'Item updated successfully',
    };
  } catch (error) {
    console.error('Update item error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to update item. Please try again.',
    };
  }
}

export async function deleteItem(id: string): Promise<ApiResponse> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to delete this item',
      };
    }

    // Check if item exists and belongs to user
    const existingItem = await prisma.item.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingItem) {
      return {
        success: false,
        error: 'Not found',
        message: 'Item not found',
      };
    }

    await prisma.item.delete({
      where: { id },
    });

    revalidatePath('/items');
    revalidatePath(`/inventories/${existingItem.inventoryId}`);

    return {
      success: true,
      message: 'Item deleted successfully',
    };
  } catch (error) {
    console.error('Delete item error:', error);
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete item. Please try again.',
    };
  }
}
