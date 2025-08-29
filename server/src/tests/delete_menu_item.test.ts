import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  usersTable, 
  restaurantsTable, 
  menuItemsTable, 
  tablesTable, 
  ordersTable, 
  orderItemsTable 
} from '../db/schema';
import { deleteMenuItem } from '../handlers/delete_menu_item';
import { eq } from 'drizzle-orm';

describe('deleteMenuItem', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete a menu item successfully', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning();

    const [restaurant] = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user.id
      })
      .returning();

    const [menuItem] = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurant.id,
        name: 'Test Dish',
        description: 'A delicious test dish',
        price: '19.99',
        category: 'Main Course',
        is_available: true
      })
      .returning();

    // Delete the menu item
    await deleteMenuItem(menuItem.id);

    // Verify the menu item has been deleted
    const remainingItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, menuItem.id))
      .execute();

    expect(remainingItems).toHaveLength(0);
  });

  it('should handle deletion of non-existent menu item gracefully', async () => {
    // Try to delete a menu item that doesn't exist
    const nonExistentId = 999999;
    
    // Should not throw an error
    await expect(deleteMenuItem(nonExistentId)).resolves.toBeUndefined();
  });

  it('should fail to delete menu item referenced in order items', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning();

    const [restaurant] = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user.id
      })
      .returning();

    const [table] = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: restaurant.id,
        qr_code: 'QR123'
      })
      .returning();

    const [menuItem] = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurant.id,
        name: 'Test Dish',
        description: 'A delicious test dish',
        price: '19.99',
        category: 'Main Course',
        is_available: true
      })
      .returning();

    const [order] = await db.insert(ordersTable)
      .values({
        table_id: table.id,
        customer_name: 'Test Customer',
        total_amount: '19.99'
      })
      .returning();

    // Create an order item that references the menu item
    await db.insert(orderItemsTable)
      .values({
        order_id: order.id,
        menu_item_id: menuItem.id,
        quantity: 1,
        price: '19.99'
      });

    // Attempt to delete the menu item should fail due to foreign key constraint
    await expect(deleteMenuItem(menuItem.id)).rejects.toThrow(/violates foreign key constraint/i);

    // Verify the menu item still exists
    const remainingItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, menuItem.id))
      .execute();

    expect(remainingItems).toHaveLength(1);
    expect(remainingItems[0].name).toEqual('Test Dish');
  });

  it('should delete multiple menu items independently', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning();

    const [restaurant] = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user.id
      })
      .returning();

    // Create multiple menu items
    const menuItems = await db.insert(menuItemsTable)
      .values([
        {
          restaurant_id: restaurant.id,
          name: 'First Dish',
          price: '15.99',
          category: 'Appetizer'
        },
        {
          restaurant_id: restaurant.id,
          name: 'Second Dish',
          price: '25.99',
          category: 'Main Course'
        },
        {
          restaurant_id: restaurant.id,
          name: 'Third Dish',
          price: '8.99',
          category: 'Dessert'
        }
      ])
      .returning();

    // Delete the first menu item
    await deleteMenuItem(menuItems[0].id);

    // Verify only the first item is deleted
    const allItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.restaurant_id, restaurant.id))
      .execute();

    expect(allItems).toHaveLength(2);
    expect(allItems.map(item => item.name)).toEqual(['Second Dish', 'Third Dish']);

    // Delete the second menu item
    await deleteMenuItem(menuItems[1].id);

    // Verify only the third item remains
    const remainingItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.restaurant_id, restaurant.id))
      .execute();

    expect(remainingItems).toHaveLength(1);
    expect(remainingItems[0].name).toEqual('Third Dish');
  });
});