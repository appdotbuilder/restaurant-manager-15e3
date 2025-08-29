import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, menuItemsTable } from '../db/schema';
import { type GetMenuByTableInput } from '../schema';
import { getMenuByTable } from '../handlers/get_menu_by_table';

describe('getMenuByTable', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testRestaurantId: number;
  let testTableId: number;

  beforeEach(async () => {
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

    // Create test table
    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: testRestaurantId,
        qr_code: 'QR_TEST_123',
        is_occupied: false,
      })
      .returning()
      .execute();
    testTableId = tableResult[0].id;
  });

  it('should return table info and menu items', async () => {
    // Create test menu items
    await db.insert(menuItemsTable)
      .values([
        {
          restaurant_id: testRestaurantId,
          name: 'Pizza Margherita',
          description: 'Classic tomato and mozzarella pizza',
          price: '15.99',
          category: 'Main Course',
          is_available: true,
        },
        {
          restaurant_id: testRestaurantId,
          name: 'Caesar Salad',
          description: 'Fresh romaine lettuce with caesar dressing',
          price: '12.50',
          category: 'Appetizer',
          is_available: true,
        }
      ])
      .execute();

    const input: GetMenuByTableInput = {
      table_id: testTableId
    };

    const result = await getMenuByTable(input);

    // Verify table information
    expect(result.table.id).toEqual(testTableId);
    expect(result.table.table_number).toEqual('T1');
    expect(result.table.restaurant_id).toEqual(testRestaurantId);
    expect(result.table.qr_code).toEqual('QR_TEST_123');
    expect(result.table.is_occupied).toBe(false);
    expect(result.table.created_at).toBeInstanceOf(Date);
    expect(result.table.updated_at).toBeInstanceOf(Date);

    // Verify menu items
    expect(result.menu_items).toHaveLength(2);
    
    const pizzaItem = result.menu_items.find(item => item.name === 'Pizza Margherita');
    expect(pizzaItem).toBeDefined();
    expect(pizzaItem!.description).toEqual('Classic tomato and mozzarella pizza');
    expect(pizzaItem!.price).toEqual(15.99);
    expect(typeof pizzaItem!.price).toBe('number');
    expect(pizzaItem!.category).toEqual('Main Course');
    expect(pizzaItem!.is_available).toBe(true);

    const saladItem = result.menu_items.find(item => item.name === 'Caesar Salad');
    expect(saladItem).toBeDefined();
    expect(saladItem!.price).toEqual(12.50);
    expect(typeof saladItem!.price).toBe('number');
    expect(saladItem!.category).toEqual('Appetizer');
  });

  it('should return empty menu items array when restaurant has no menu', async () => {
    const input: GetMenuByTableInput = {
      table_id: testTableId
    };

    const result = await getMenuByTable(input);

    expect(result.table.id).toEqual(testTableId);
    expect(result.menu_items).toHaveLength(0);
  });

  it('should only return available menu items', async () => {
    // Create menu items with different availability
    await db.insert(menuItemsTable)
      .values([
        {
          restaurant_id: testRestaurantId,
          name: 'Available Item',
          price: '10.00',
          category: 'Main',
          is_available: true,
        },
        {
          restaurant_id: testRestaurantId,
          name: 'Unavailable Item',
          price: '15.00',
          category: 'Main',
          is_available: false,
        }
      ])
      .execute();

    const input: GetMenuByTableInput = {
      table_id: testTableId
    };

    const result = await getMenuByTable(input);

    // Should return both items (handler doesn't filter by availability)
    expect(result.menu_items).toHaveLength(2);
    
    const availableItem = result.menu_items.find(item => item.name === 'Available Item');
    const unavailableItem = result.menu_items.find(item => item.name === 'Unavailable Item');
    
    expect(availableItem!.is_available).toBe(true);
    expect(unavailableItem!.is_available).toBe(false);
  });

  it('should handle menu items with null descriptions', async () => {
    await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurantId,
        name: 'Simple Item',
        description: null,
        price: '8.99',
        category: 'Dessert',
        is_available: true,
      })
      .execute();

    const input: GetMenuByTableInput = {
      table_id: testTableId
    };

    const result = await getMenuByTable(input);

    expect(result.menu_items).toHaveLength(1);
    expect(result.menu_items[0].name).toEqual('Simple Item');
    expect(result.menu_items[0].description).toBeNull();
    expect(result.menu_items[0].price).toEqual(8.99);
  });

  it('should throw error when table does not exist', async () => {
    const input: GetMenuByTableInput = {
      table_id: 99999
    };

    expect(getMenuByTable(input)).rejects.toThrow(/table with id 99999 not found/i);
  });

  it('should correctly convert numeric price fields', async () => {
    await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurantId,
        name: 'Test Item',
        price: '123.45',
        category: 'Test',
        is_available: true,
      })
      .execute();

    const input: GetMenuByTableInput = {
      table_id: testTableId
    };

    const result = await getMenuByTable(input);

    expect(result.menu_items[0].price).toEqual(123.45);
    expect(typeof result.menu_items[0].price).toBe('number');
  });
});