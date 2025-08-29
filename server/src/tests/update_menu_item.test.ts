import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, menuItemsTable } from '../db/schema';
import { type UpdateMenuItemInput } from '../schema';
import { updateMenuItem } from '../handlers/update_menu_item';
import { eq } from 'drizzle-orm';

describe('updateMenuItem', () => {
  let testUserId: number;
  let testRestaurantId: number;
  let testMenuItemId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: testUserId,
      })
      .returning()
      .execute();
    testRestaurantId = restaurantResult[0].id;

    // Create test menu item
    const menuItemResult = await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurantId,
        name: 'Original Pizza',
        description: 'Original description',
        price: '15.99',
        category: 'Main Course',
        is_available: true,
      })
      .returning()
      .execute();
    testMenuItemId = menuItemResult[0].id;
  });

  afterEach(resetDB);

  it('should update all menu item fields', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      name: 'Updated Pizza',
      description: 'Updated delicious pizza',
      price: 18.99,
      category: 'Updated Main Course',
      is_available: false,
    };

    const result = await updateMenuItem(input);

    expect(result.id).toEqual(testMenuItemId);
    expect(result.name).toEqual('Updated Pizza');
    expect(result.description).toEqual('Updated delicious pizza');
    expect(result.price).toEqual(18.99);
    expect(typeof result.price).toEqual('number');
    expect(result.category).toEqual('Updated Main Course');
    expect(result.is_available).toEqual(false);
    expect(result.restaurant_id).toEqual(testRestaurantId);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      name: 'Just Name Update',
      price: 22.50,
    };

    const result = await updateMenuItem(input);

    expect(result.name).toEqual('Just Name Update');
    expect(result.price).toEqual(22.50);
    expect(result.description).toEqual('Original description'); // Should remain unchanged
    expect(result.category).toEqual('Main Course'); // Should remain unchanged
    expect(result.is_available).toEqual(true); // Should remain unchanged
  });

  it('should handle null description update', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      description: null,
    };

    const result = await updateMenuItem(input);

    expect(result.description).toBeNull();
    expect(result.name).toEqual('Original Pizza'); // Should remain unchanged
  });

  it('should update availability status', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      is_available: false,
    };

    const result = await updateMenuItem(input);

    expect(result.is_available).toEqual(false);
    expect(result.name).toEqual('Original Pizza'); // Should remain unchanged
  });

  it('should persist changes to database', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      name: 'Database Test Pizza',
      price: 25.00,
    };

    await updateMenuItem(input);

    // Verify changes were saved to database
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, testMenuItemId))
      .execute();

    expect(menuItems).toHaveLength(1);
    expect(menuItems[0].name).toEqual('Database Test Pizza');
    expect(parseFloat(menuItems[0].price)).toEqual(25.00);
    expect(menuItems[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent menu item', async () => {
    const input: UpdateMenuItemInput = {
      id: 99999, // Non-existent ID
      name: 'Should Fail',
    };

    await expect(updateMenuItem(input)).rejects.toThrow(/Menu item with id 99999 not found/i);
  });

  it('should update updated_at timestamp', async () => {
    // Get original updated_at
    const originalMenuItem = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, testMenuItemId))
      .execute();
    
    const originalUpdatedAt = originalMenuItem[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      name: 'Timestamp Test',
    };

    const result = await updateMenuItem(input);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should handle price precision correctly', async () => {
    const input: UpdateMenuItemInput = {
      id: testMenuItemId,
      price: 12.345, // More than 2 decimal places - will be rounded to 2 decimal places by database
    };

    const result = await updateMenuItem(input);

    expect(typeof result.price).toEqual('number');
    expect(result.price).toEqual(12.35); // Database rounds to 2 decimal places

    // Verify in database (should be stored with 2 decimal places)
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, testMenuItemId))
      .execute();

    expect(parseFloat(menuItems[0].price)).toEqual(12.35);
  });
});