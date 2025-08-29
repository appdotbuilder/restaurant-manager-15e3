import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, menuItemsTable } from '../db/schema';
import { type CreateMenuItemInput } from '../schema';
import { createMenuItem } from '../handlers/create_menu_item';
import { eq } from 'drizzle-orm';

// Test data setup
let testRestaurantId: number;
let testUserId: number;

const testInput: CreateMenuItemInput = {
  restaurant_id: 0, // Will be set in beforeEach
  name: 'Grilled Chicken',
  description: 'Juicy grilled chicken breast with herbs',
  price: 24.99,
  category: 'Main Course',
  is_available: true
};

describe('createMenuItem', () => {
  beforeEach(async () => {
    await createDB();
    
    // Create test user first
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
    testInput.restaurant_id = testRestaurantId;
  });

  afterEach(resetDB);

  it('should create a menu item with all fields', async () => {
    const result = await createMenuItem(testInput);

    // Basic field validation
    expect(result.name).toEqual('Grilled Chicken');
    expect(result.description).toEqual('Juicy grilled chicken breast with herbs');
    expect(result.price).toEqual(24.99);
    expect(typeof result.price).toBe('number');
    expect(result.category).toEqual('Main Course');
    expect(result.is_available).toEqual(true);
    expect(result.restaurant_id).toEqual(testRestaurantId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save menu item to database', async () => {
    const result = await createMenuItem(testInput);

    // Query using proper drizzle syntax
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, result.id))
      .execute();

    expect(menuItems).toHaveLength(1);
    expect(menuItems[0].name).toEqual('Grilled Chicken');
    expect(menuItems[0].description).toEqual('Juicy grilled chicken breast with herbs');
    expect(parseFloat(menuItems[0].price)).toEqual(24.99);
    expect(menuItems[0].category).toEqual('Main Course');
    expect(menuItems[0].is_available).toEqual(true);
    expect(menuItems[0].restaurant_id).toEqual(testRestaurantId);
    expect(menuItems[0].created_at).toBeInstanceOf(Date);
    expect(menuItems[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create menu item with null description', async () => {
    const inputWithoutDescription: CreateMenuItemInput = {
      restaurant_id: testRestaurantId,
      name: 'Simple Salad',
      price: 12.50,
      category: 'Appetizer'
    };

    const result = await createMenuItem(inputWithoutDescription);

    expect(result.name).toEqual('Simple Salad');
    expect(result.description).toBeNull();
    expect(result.price).toEqual(12.50);
    expect(result.category).toEqual('Appetizer');
    expect(result.is_available).toEqual(true); // Default value
  });

  it('should create menu item with explicit description null', async () => {
    const inputWithNullDescription: CreateMenuItemInput = {
      restaurant_id: testRestaurantId,
      name: 'Mystery Item',
      description: null,
      price: 15.00,
      category: 'Special'
    };

    const result = await createMenuItem(inputWithNullDescription);

    expect(result.name).toEqual('Mystery Item');
    expect(result.description).toBeNull();
    expect(result.price).toEqual(15.00);
    expect(result.category).toEqual('Special');
  });

  it('should handle default is_available value', async () => {
    const inputWithoutAvailability: CreateMenuItemInput = {
      restaurant_id: testRestaurantId,
      name: 'Default Availability Item',
      price: 18.75,
      category: 'Dessert'
    };

    const result = await createMenuItem(inputWithoutAvailability);

    expect(result.is_available).toEqual(true); // Default value should be true
  });

  it('should create menu item with explicit is_available false', async () => {
    const unavailableInput: CreateMenuItemInput = {
      restaurant_id: testRestaurantId,
      name: 'Out of Stock Item',
      description: 'Currently unavailable',
      price: 22.00,
      category: 'Main Course',
      is_available: false
    };

    const result = await createMenuItem(unavailableInput);

    expect(result.is_available).toEqual(false);
    expect(result.name).toEqual('Out of Stock Item');
  });

  it('should handle decimal prices correctly', async () => {
    const decimalPriceInput: CreateMenuItemInput = {
      restaurant_id: testRestaurantId,
      name: 'Precise Price Item',
      price: 9.99,
      category: 'Beverage'
    };

    const result = await createMenuItem(decimalPriceInput);

    expect(result.price).toEqual(9.99);
    expect(typeof result.price).toBe('number');

    // Verify in database
    const stored = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, result.id))
      .execute();

    expect(parseFloat(stored[0].price)).toEqual(9.99);
  });

  it('should throw error for non-existent restaurant', async () => {
    const invalidInput: CreateMenuItemInput = {
      restaurant_id: 99999, // Non-existent restaurant
      name: 'Invalid Restaurant Item',
      price: 15.00,
      category: 'Test'
    };

    await expect(createMenuItem(invalidInput)).rejects.toThrow(/violates foreign key constraint/i);
  });
});