import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123456', 12)
  
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      password: hashedPassword,
    },
  })

  console.log('✅ Created demo user:', user.email)

  // Create demo inventories
  const warehouseInventory = await prisma.inventory.upsert({
    where: { id: 'warehouse-inventory' },
    update: {},
    create: {
      id: 'warehouse-inventory',
      name: 'Main Warehouse',
      description: 'Primary warehouse inventory for all products',
      color: '#3B82F6',
      icon: 'Warehouse',
      userId: user.id,
    },
  })

  const officeInventory = await prisma.inventory.upsert({
    where: { id: 'office-inventory' },
    update: {},
    create: {
      id: 'office-inventory',
      name: 'Office Supplies',
      description: 'Office equipment and supplies inventory',
      color: '#10B981',
      icon: 'Building',
      userId: user.id,
    },
  })

  console.log('✅ Created demo inventories')

  // Create demo categories
  const electronicsCategory = await prisma.category.upsert({
    where: { id: 'electronics-category' },
    update: {},
    create: {
      id: 'electronics-category',
      name: 'Electronics',
      description: 'Electronic devices and components',
      color: '#8B5CF6',
      icon: 'Zap',
      inventoryId: warehouseInventory.id,
    },
  })

  const furnitureCategory = await prisma.category.upsert({
    where: { id: 'furniture-category' },
    update: {},
    create: {
      id: 'furniture-category',
      name: 'Furniture',
      description: 'Office furniture and equipment',
      color: '#F59E0B',
      icon: 'Armchair',
      inventoryId: officeInventory.id,
    },
  })

  const suppliesCategory = await prisma.category.upsert({
    where: { id: 'supplies-category' },
    update: {},
    create: {
      id: 'supplies-category',
      name: 'Office Supplies',
      description: 'General office supplies and stationery',
      color: '#EF4444',
      icon: 'Package',
      inventoryId: officeInventory.id,
    },
  })

  console.log('✅ Created demo categories')

  // Create demo items
  const demoItems = [
    {
      id: 'laptop-001',
      name: 'MacBook Pro 16"',
      description: 'Apple MacBook Pro 16-inch with M2 Pro chip',
      sku: 'MBP-16-M2-001',
      quantity: 5,
      minQuantity: 2,
      unit: 'pcs',
      price: 2499.99,
      cost: 2000.00,
      location: 'Warehouse A-1',
      tags: ['laptop', 'apple', 'computer'],
      inventoryId: warehouseInventory.id,
      categoryId: electronicsCategory.id,
      userId: user.id,
    },
    {
      id: 'desk-001',
      name: 'Standing Desk',
      description: 'Adjustable height standing desk with electric motor',
      sku: 'DESK-STAND-001',
      quantity: 12,
      minQuantity: 3,
      unit: 'pcs',
      price: 599.99,
      cost: 400.00,
      location: 'Office Floor 2',
      tags: ['desk', 'furniture', 'adjustable'],
      inventoryId: officeInventory.id,
      categoryId: furnitureCategory.id,
      userId: user.id,
    },
    {
      id: 'paper-001',
      name: 'A4 Copy Paper',
      description: 'White A4 copy paper, 500 sheets per ream',
      sku: 'PAPER-A4-001',
      quantity: 50,
      minQuantity: 10,
      unit: 'reams',
      price: 8.99,
      cost: 6.00,
      location: 'Supply Closet',
      tags: ['paper', 'office', 'stationery'],
      inventoryId: officeInventory.id,
      categoryId: suppliesCategory.id,
      userId: user.id,
    },
    {
      id: 'monitor-001',
      name: '27" 4K Monitor',
      description: 'Dell 27-inch 4K UHD monitor with USB-C',
      sku: 'MON-27-4K-001',
      quantity: 8,
      minQuantity: 2,
      unit: 'pcs',
      price: 449.99,
      cost: 350.00,
      location: 'Warehouse B-2',
      tags: ['monitor', 'display', 'dell'],
      inventoryId: warehouseInventory.id,
      categoryId: electronicsCategory.id,
      userId: user.id,
    },
    {
      id: 'chair-001',
      name: 'Ergonomic Office Chair',
      description: 'Herman Miller Aeron ergonomic office chair',
      sku: 'CHAIR-AERON-001',
      quantity: 15,
      minQuantity: 5,
      unit: 'pcs',
      price: 1395.00,
      cost: 1000.00,
      location: 'Office Floor 1',
      tags: ['chair', 'ergonomic', 'herman-miller'],
      inventoryId: officeInventory.id,
      categoryId: furnitureCategory.id,
      userId: user.id,
    },
  ]

  for (const item of demoItems) {
    await prisma.item.upsert({
      where: { id: item.id },
      update: {},
      create: item,
    })
  }

  console.log('✅ Created demo items')

  // Create some demo alerts
  const lowStockAlert = await prisma.alert.create({
    data: {
      type: 'LOW_STOCK',
      title: 'Low Stock Alert',
      message: 'MacBook Pro 16" is running low on stock (5 remaining, minimum is 2)',
      userId: user.id,
      itemId: 'laptop-001',
    },
  })

  console.log('✅ Created demo alerts')

  console.log('🎉 Database seed completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
