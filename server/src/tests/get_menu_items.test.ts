import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, menuItemsTable } from '../db/schema';
import { getMenuItems } from '../handlers/get_menu_items';

describe('getMenuItems', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return menu items for a specific restaurant', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userId
      })
      .returning()
      .execute();
    const restaurantId = restaurantResult[0].id;

    // Create test menu items
    await db.insert(menuItemsTable)
      .values([
        {
          restaurant_id: restaurantId,
          name: 'Burger',
          description: 'Delicious burger',
          price: '12.99',
          category: 'Main Course',
          is_available: true
        },
        {
          restaurant_id: restaurantId,
          name: 'Fries',
          description: 'Crispy fries',
          price: '4.99',
          category: 'Sides',
          is_available: true
        },
        {
          restaurant_id: restaurantId,
          name: 'Unavailable Item',
          description: 'Not available',
          price: '9.99',
          category: 'Desserts',
          is_available: false
        }
      ])
      .execute();

    const result = await getMenuItems(restaurantId);

    // Should return all menu items for the restaurant
    expect(result).toHaveLength(3);
    
    // Verify first item
    const burger = result.find(item => item.name === 'Burger');
    expect(burger).toBeDefined();
    expect(burger!.name).toEqual('Burger');
    expect(burger!.description).toEqual('Delicious burger');
    expect(burger!.price).toEqual(12.99);
    expect(typeof burger!.price).toBe('number');
    expect(burger!.category).toEqual('Main Course');
    expect(burger!.is_available).toBe(true);
    expect(burger!.restaurant_id).toEqual(restaurantId);
    expect(burger!.id).toBeDefined();
    expect(burger!.created_at).toBeInstanceOf(Date);
    expect(burger!.updated_at).toBeInstanceOf(Date);

    // Verify second item
    const fries = result.find(item => item.name === 'Fries');
    expect(fries).toBeDefined();
    expect(fries!.price).toEqual(4.99);
    expect(typeof fries!.price).toBe('number');
    expect(fries!.category).toEqual('Sides');

    // Verify unavailable item is also returned
    const unavailableItem = result.find(item => item.name === 'Unavailable Item');
    expect(unavailableItem).toBeDefined();
    expect(unavailableItem!.is_available).toBe(false);
  });

  it('should return empty array for restaurant with no menu items', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test restaurant without menu items
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Empty Restaurant',
        owner_id: userId
      })
      .returning()
      .execute();
    const restaurantId = restaurantResult[0].id;

    const result = await getMenuItems(restaurantId);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return menu items for the specified restaurant', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create two test restaurants
    const restaurant1Result = await db.insert(restaurantsTable)
      .values({
        name: 'Restaurant 1',
        owner_id: userId
      })
      .returning()
      .execute();
    const restaurant1Id = restaurant1Result[0].id;

    const restaurant2Result = await db.insert(restaurantsTable)
      .values({
        name: 'Restaurant 2',
        owner_id: userId
      })
      .returning()
      .execute();
    const restaurant2Id = restaurant2Result[0].id;

    // Create menu items for both restaurants
    await db.insert(menuItemsTable)
      .values([
        {
          restaurant_id: restaurant1Id,
          name: 'Restaurant 1 Item',
          price: '10.00',
          category: 'Main Course',
          is_available: true
        },
        {
          restaurant_id: restaurant2Id,
          name: 'Restaurant 2 Item',
          price: '15.00',
          category: 'Main Course',
          is_available: true
        }
      ])
      .execute();

    const result = await getMenuItems(restaurant1Id);

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Restaurant 1 Item');
    expect(result[0].restaurant_id).toEqual(restaurant1Id);
  });

  it('should handle null descriptions correctly', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userId
      })
      .returning()
      .execute();
    const restaurantId = restaurantResult[0].id;

    // Create menu item with null description
    await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurantId,
        name: 'Item Without Description',
        description: null,
        price: '8.50',
        category: 'Appetizers',
        is_available: true
      })
      .execute();

    const result = await getMenuItems(restaurantId);

    expect(result).toHaveLength(1);
    expect(result[0].description).toBeNull();
    expect(result[0].name).toEqual('Item Without Description');
  });

  it('should return empty array for non-existent restaurant', async () => {
    const nonExistentRestaurantId = 99999;

    const result = await getMenuItems(nonExistentRestaurantId);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });
});