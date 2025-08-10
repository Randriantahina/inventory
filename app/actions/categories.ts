'use server'

import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createCategorySchema, updateCategorySchema } from '@/lib/validations'
import type { ApiResponse, CategoryWithRelations } from '@/lib/types'

export async function createCategory(formData: FormData): Promise<ApiResponse<CategoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to create a category',
      }
    }

    const data = {
      name: formData.get('name') as string,
      description: formData.get('description') as string || undefined,
      color: formData.get('color') as string || undefined,
      icon: formData.get('icon') as string || undefined,
      parentId: formData.get('parentId') as string || undefined,
      inventoryId: formData.get('inventoryId') as string,
    }

    const validatedFields = createCategorySchema.safeParse(data)
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message: validatedFields.error.errors[0]?.message || 'Validation failed',
      }
    }

    // Check if inventory exists and belongs to user
    const inventory = await prisma.inventory.findFirst({
      where: {
        id: validatedFields.data.inventoryId,
        userId: session.user.id,
      },
    })

    if (!inventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      }
    }

    // Check if parent category exists and belongs to the same inventory
    if (validatedFields.data.parentId) {
      const parentCategory = await prisma.category.findFirst({
        where: {
          id: validatedFields.data.parentId,
          inventoryId: validatedFields.data.inventoryId,
        },
      })

      if (!parentCategory) {
        return {
          success: false,
          error: 'Invalid parent',
          message: 'Parent category not found in this inventory',
        }
      }
    }

    const category = await prisma.category.create({
      data: validatedFields.data,
      include: {
        inventory: true,
        parent: true,
        children: true,
        items: true,
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
    })

    revalidatePath('/inventories')
    revalidatePath(`/inventories/${validatedFields.data.inventoryId}`)

    return {
      success: true,
      data: category,
      message: 'Category created successfully',
    }
  } catch (error) {
    console.error('Create category error:', error)
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to create category. Please try again.',
    }
  }
}

export async function getCategoriesByInventory(inventoryId: string): Promise<ApiResponse<CategoryWithRelations[]>> {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view categories',
      }
    }

    // Check if inventory exists and belongs to user
    const inventory = await prisma.inventory.findFirst({
      where: {
        id: inventoryId,
        userId: session.user.id,
      },
    })

    if (!inventory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Inventory not found',
      }
    }

    const categories = await prisma.category.findMany({
      where: {
        inventoryId,
      },
      include: {
        inventory: true,
        parent: true,
        children: {
          include: {
            _count: {
              select: {
                items: true,
                children: true,
              },
            },
          },
        },
        items: true,
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return {
      success: true,
      data: categories,
    }
  } catch (error) {
    console.error('Get categories error:', error)
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch categories. Please try again.',
    }
  }
}

export async function getCategoryById(id: string): Promise<ApiResponse<CategoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to view this category',
      }
    }

    const category = await prisma.category.findFirst({
      where: {
        id,
        inventory: {
          userId: session.user.id,
        },
      },
      include: {
        inventory: true,
        parent: true,
        children: {
          include: {
            _count: {
              select: {
                items: true,
                children: true,
              },
            },
          },
        },
        items: {
          include: {
            inventory: true,
          },
        },
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
    })

    if (!category) {
      return {
        success: false,
        error: 'Not found',
        message: 'Category not found',
      }
    }

    return {
      success: true,
      data: category,
    }
  } catch (error) {
    console.error('Get category error:', error)
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch category. Please try again.',
    }
  }
}

export async function updateCategory(
  id: string,
  formData: FormData
): Promise<ApiResponse<CategoryWithRelations>> {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to update this category',
      }
    }

    const data = {
      name: formData.get('name') as string || undefined,
      description: formData.get('description') as string || undefined,
      color: formData.get('color') as string || undefined,
      icon: formData.get('icon') as string || undefined,
      parentId: formData.get('parentId') as string || undefined,
    }

    const validatedFields = updateCategorySchema.safeParse(data)
    if (!validatedFields.success) {
      return {
        success: false,
        error: 'Invalid input',
        message: validatedFields.error.errors[0]?.message || 'Validation failed',
      }
    }

    // Check if category exists and belongs to user
    const existingCategory = await prisma.category.findFirst({
      where: {
        id,
        inventory: {
          userId: session.user.id,
        },
      },
    })

    if (!existingCategory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Category not found',
      }
    }

    // Check if parent category exists and belongs to the same inventory
    if (validatedFields.data.parentId) {
      const parentCategory = await prisma.category.findFirst({
        where: {
          id: validatedFields.data.parentId,
          inventoryId: existingCategory.inventoryId,
        },
      })

      if (!parentCategory) {
        return {
          success: false,
          error: 'Invalid parent',
          message: 'Parent category not found in this inventory',
        }
      }

      // Prevent circular references
      if (validatedFields.data.parentId === id) {
        return {
          success: false,
          error: 'Invalid parent',
          message: 'A category cannot be its own parent',
        }
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: validatedFields.data,
      include: {
        inventory: true,
        parent: true,
        children: true,
        items: true,
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
    })

    revalidatePath('/inventories')
    revalidatePath(`/inventories/${category.inventoryId}`)
    revalidatePath(`/categories/${id}`)

    return {
      success: true,
      data: category,
      message: 'Category updated successfully',
    }
  } catch (error) {
    console.error('Update category error:', error)
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to update category. Please try again.',
    }
  }
}

export async function deleteCategory(id: string): Promise<ApiResponse> {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized',
        message: 'You must be logged in to delete this category',
      }
    }

    // Check if category exists and belongs to user
    const existingCategory = await prisma.category.findFirst({
      where: {
        id,
        inventory: {
          userId: session.user.id,
        },
      },
      include: {
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
    })

    if (!existingCategory) {
      return {
        success: false,
        error: 'Not found',
        message: 'Category not found',
      }
    }

    if (existingCategory._count.items > 0) {
      return {
        success: false,
        error: 'Cannot delete',
        message: 'Cannot delete category that contains items. Please move or delete all items first.',
      }
    }

    if (existingCategory._count.children > 0) {
      return {
        success: false,
        error: 'Cannot delete',
        message: 'Cannot delete category that has subcategories. Please delete subcategories first.',
      }
    }

    await prisma.category.delete({
      where: { id },
    })

    revalidatePath('/inventories')
    revalidatePath(`/inventories/${existingCategory.inventoryId}`)

    return {
      success: true,
      message: 'Category deleted successfully',
    }
  } catch (error) {
    console.error('Delete category error:', error)
    return {
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete category. Please try again.',
    }
  }
}
