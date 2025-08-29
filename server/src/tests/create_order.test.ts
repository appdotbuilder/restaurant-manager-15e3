import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, menuItemsTable, ordersTable, orderItemsTable } from '../db/schema';
import { type CreateOrderInput } from '../schema';
import { createOrder } from '../handlers/create_order';
import { eq } from 'drizzle-orm';

// Test data setup
const setupTestData = async () => {
  // Create user
  const userResult = await db.insert(usersTable)
    .values({
      name: 'Test Owner',
      email: 'owner@test.com'
    })
    .returning()
    .execute();

  const user = userResult[0];

  // Create restaurant
  const restaurantResult = await db.insert(restaurantsTable)
    .values({
      name: 'Test Restaurant',
      owner_id: user.id
    })
    .returning()
    .execute();

  const restaurant = restaurantResult[0];

  // Create table
  const tableResult = await db.insert(tablesTable)
    .values({
      table_number: 'T1',
      restaurant_id: restaurant.id,
      qr_code: 'qr_test_123',
      is_occupied: false
    })
    .returning()
    .execute();

  const table = tableResult[0];

  // Create menu items
  const menuItemsResult = await db.insert(menuItemsTable)
    .values([
      {
        restaurant_id: restaurant.id,
        name: 'Burger',
        description: 'Delicious burger',
        price: '15.99',
        category: 'Main Course',
        is_available: true
      },
      {
        restaurant_id: restaurant.id,
        name: 'Fries',
        description: 'Crispy fries',
        price: '5.50',
        category: 'Side',
        is_available: true
      },
      {
        restaurant_id: restaurant.id,
        name: 'Unavailable Item',
        description: 'Not available',
        price: '10.00',
        category: 'Main Course',
        is_available: false
      }
    ])
    .returning()
    .execute();

  return {
    user,
    restaurant,
    table,
    menuItems: menuItemsResult
  };
};

// Test input with single item
const createSingleItemInput = (tableId: number, menuItemId: number): CreateOrderInput => ({
  table_id: tableId,
  customer_name: 'John Doe',
  items: [
    {
      menu_item_id: menuItemId,
      quantity: 2
    }
  ]
});

// Test input with multiple items
const createMultipleItemsInput = (tableId: number, menuItem1Id: number, menuItem2Id: number): CreateOrderInput => ({
  table_id: tableId,
  customer_name: 'Jane Smith',
  items: [
    {
      menu_item_id: menuItem1Id,
      quantity: 1
    },
    {
      menu_item_id: menuItem2Id,
      quantity: 2
    }
  ]
});

describe('createOrder', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an order with single item', async () => {
    const { table, menuItems } = await setupTestData();
    const input = createSingleItemInput(table.id, menuItems[0].id);

    const result = await createOrder(input);

    // Validate order fields
    expect(result.id).toBeDefined();
    expect(result.table_id).toEqual(table.id);
    expect(result.customer_name).toEqual('John Doe');
    expect(result.status).toEqual('preparing');
    expect(result.total_amount).toEqual(31.98); // 15.99 * 2
    expect(typeof result.total_amount).toBe('number');
    expect(result.is_archived).toEqual(false);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create an order with multiple items', async () => {
    const { table, menuItems } = await setupTestData();
    const input = createMultipleItemsInput(table.id, menuItems[0].id, menuItems[1].id);

    const result = await createOrder(input);

    // Validate calculated total: (15.99 * 1) + (5.50 * 2) = 26.99
    expect(result.total_amount).toEqual(26.99);
    expect(result.table_id).toEqual(table.id);
    expect(result.customer_name).toEqual('Jane Smith');
    expect(result.status).toEqual('preparing');
  });

  it('should create an order without customer name', async () => {
    const { table, menuItems } = await setupTestData();
    const input: CreateOrderInput = {
      table_id: table.id,
      items: [
        {
          menu_item_id: menuItems[0].id,
          quantity: 1
        }
      ]
    };

    const result = await createOrder(input);

    expect(result.customer_name).toBeNull();
    expect(result.total_amount).toEqual(15.99);
  });

  it('should save order to database', async () => {
    const { table, menuItems } = await setupTestData();
    const input = createSingleItemInput(table.id, menuItems[0].id);

    const result = await createOrder(input);

    // Verify order exists in database
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, result.id))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].table_id).toEqual(table.id);
    expect(orders[0].customer_name).toEqual('John Doe');
    expect(parseFloat(orders[0].total_amount)).toEqual(31.98);
  });

  it('should create order items in database', async () => {
    const { table, menuItems } = await setupTestData();
    const input = createMultipleItemsInput(table.id, menuItems[0].id, menuItems[1].id);

    const result = await createOrder(input);

    // Verify order items exist
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, result.id))
      .execute();

    expect(orderItems).toHaveLength(2);
    
    // Check first item (Burger)
    const burgerItem = orderItems.find(item => item.menu_item_id === menuItems[0].id);
    expect(burgerItem).toBeDefined();
    expect(burgerItem!.quantity).toEqual(1);
    expect(parseFloat(burgerItem!.price)).toEqual(15.99);

    // Check second item (Fries)
    const friesItem = orderItems.find(item => item.menu_item_id === menuItems[1].id);
    expect(friesItem).toBeDefined();
    expect(friesItem!.quantity).toEqual(2);
    expect(parseFloat(friesItem!.price)).toEqual(5.50);
  });

  it('should set table as occupied', async () => {
    const { table, menuItems } = await setupTestData();
    const input = createSingleItemInput(table.id, menuItems[0].id);

    await createOrder(input);

    // Verify table is marked as occupied
    const updatedTable = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, table.id))
      .execute();

    expect(updatedTable[0].is_occupied).toBe(true);
  });

  it('should throw error for non-existent table', async () => {
    const { menuItems } = await setupTestData();
    const input = createSingleItemInput(99999, menuItems[0].id);

    await expect(createOrder(input)).rejects.toThrow(/table with id 99999 not found/i);
  });

  it('should throw error for non-existent menu item', async () => {
    const { table } = await setupTestData();
    const input = createSingleItemInput(table.id, 99999);

    await expect(createOrder(input)).rejects.toThrow(/menu items not found or unavailable: 99999/i);
  });

  it('should throw error for unavailable menu item', async () => {
    const { table, menuItems } = await setupTestData();
    const unavailableItem = menuItems[2]; // The unavailable item we created
    const input = createSingleItemInput(table.id, unavailableItem.id);

    await expect(createOrder(input)).rejects.toThrow(/menu items not found or unavailable/i);
  });

  it('should handle mixed available and unavailable items', async () => {
    const { table, menuItems } = await setupTestData();
    const input: CreateOrderInput = {
      table_id: table.id,
      customer_name: 'Test Customer',
      items: [
        {
          menu_item_id: menuItems[0].id, // Available
          quantity: 1
        },
        {
          menu_item_id: menuItems[2].id, // Unavailable
          quantity: 1
        }
      ]
    };

    await expect(createOrder(input)).rejects.toThrow(/menu items not found or unavailable/i);
  });

  it('should calculate total correctly with different quantities', async () => {
    const { table, menuItems } = await setupTestData();
    const input: CreateOrderInput = {
      table_id: table.id,
      customer_name: 'Test Customer',
      items: [
        {
          menu_item_id: menuItems[0].id, // Burger: 15.99
          quantity: 3
        },
        {
          menu_item_id: menuItems[1].id, // Fries: 5.50
          quantity: 2
        }
      ]
    };

    const result = await createOrder(input);

    // Total: (15.99 * 3) + (5.50 * 2) = 47.97 + 11.00 = 58.97
    expect(result.total_amount).toEqual(58.97);
  });
});