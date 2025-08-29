import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, ordersTable, menuItemsTable, orderItemsTable } from '../db/schema';
import { deleteTable } from '../handlers/delete_table';
import { eq } from 'drizzle-orm';

describe('deleteTable', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testRestaurantId: number;
  let testTableId: number;
  let testMenuItemId: number;

  beforeEach(async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: testUserId
      })
      .returning()
      .execute();
    testRestaurantId = restaurantResult[0].id;

    // Create test table
    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: testRestaurantId,
        qr_code: 'QR123',
        is_occupied: false
      })
      .returning()
      .execute();
    testTableId = tableResult[0].id;

    // Create test menu item (needed for orders)
    const menuItemResult = await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurantId,
        name: 'Test Item',
        price: '9.99',
        category: 'Test Category',
        is_available: true
      })
      .returning()
      .execute();
    testMenuItemId = menuItemResult[0].id;
  });

  it('should delete a table successfully when no active orders exist', async () => {
    // Verify table exists before deletion
    const beforeDeletion = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(beforeDeletion).toHaveLength(1);

    // Delete the table
    await deleteTable(testTableId);

    // Verify table is deleted
    const afterDeletion = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(afterDeletion).toHaveLength(0);
  });

  it('should throw error when table has archived orders', async () => {
    // Create an archived order
    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Test Customer',
        status: 'served',
        total_amount: '19.99',
        is_archived: true
      })
      .returning()
      .execute();

    // Add order item
    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        menu_item_id: testMenuItemId,
        quantity: 2,
        price: '9.99'
      })
      .execute();

    // Delete should fail due to order history
    await expect(deleteTable(testTableId)).rejects.toThrow(/Cannot delete table.*1 order.*in history/i);

    // Verify table still exists
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(tables).toHaveLength(1);
  });

  it('should throw error when table has active orders', async () => {
    // Create an active (non-archived) order
    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Test Customer',
        status: 'preparing',
        total_amount: '19.99',
        is_archived: false
      })
      .returning()
      .execute();

    // Add order item
    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        menu_item_id: testMenuItemId,
        quantity: 2,
        price: '9.99'
      })
      .execute();

    // Delete should fail
    await expect(deleteTable(testTableId)).rejects.toThrow(/Cannot delete table.*active order/i);

    // Verify table still exists
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(tables).toHaveLength(1);
  });

  it('should throw error when table has multiple active orders', async () => {
    // Create multiple active orders
    const order1Result = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Customer 1',
        status: 'preparing',
        total_amount: '19.99',
        is_archived: false
      })
      .returning()
      .execute();

    const order2Result = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Customer 2',
        status: 'served',
        total_amount: '29.99',
        is_archived: false
      })
      .returning()
      .execute();

    // Add order items
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: order1Result[0].id,
          menu_item_id: testMenuItemId,
          quantity: 2,
          price: '9.99'
        },
        {
          order_id: order2Result[0].id,
          menu_item_id: testMenuItemId,
          quantity: 3,
          price: '9.99'
        }
      ])
      .execute();

    // Delete should fail with count of active orders
    await expect(deleteTable(testTableId)).rejects.toThrow(/Cannot delete table.*2 active order/i);

    // Verify table still exists
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(tables).toHaveLength(1);
  });

  it('should throw error when table does not exist', async () => {
    const nonExistentTableId = 99999;

    await expect(deleteTable(nonExistentTableId)).rejects.toThrow(/Table with id.*not found/i);
  });

  it('should handle mixed archived and active orders correctly', async () => {
    // Create one archived order
    const archivedOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Archived Customer',
        status: 'served',
        total_amount: '15.99',
        is_archived: true
      })
      .returning()
      .execute();

    // Create one active order
    const activeOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTableId,
        customer_name: 'Active Customer',
        status: 'preparing',
        total_amount: '25.99',
        is_archived: false
      })
      .returning()
      .execute();

    // Add order items
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: archivedOrderResult[0].id,
          menu_item_id: testMenuItemId,
          quantity: 1,
          price: '9.99'
        },
        {
          order_id: activeOrderResult[0].id,
          menu_item_id: testMenuItemId,
          quantity: 2,
          price: '9.99'
        }
      ])
      .execute();

    // Delete should fail because of the active order (should mention active orders specifically)
    await expect(deleteTable(testTableId)).rejects.toThrow(/Cannot delete table.*1 active order/i);

    // Verify table still exists
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, testTableId))
      .execute();
    expect(tables).toHaveLength(1);
  });
});