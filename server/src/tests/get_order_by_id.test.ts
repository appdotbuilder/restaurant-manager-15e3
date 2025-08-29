import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, menuItemsTable, ordersTable, orderItemsTable } from '../db/schema';
import { getOrderById } from '../handlers/get_order_by_id';

describe('getOrderById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return order with items when order exists', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id,
      })
      .returning()
      .execute();

    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: restaurantResult[0].id,
        qr_code: 'QR123',
        is_occupied: true,
      })
      .returning()
      .execute();

    const menuItem1Result = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurantResult[0].id,
        name: 'Burger',
        description: 'Delicious burger',
        price: '15.99',
        category: 'Main Course',
        is_available: true,
      })
      .returning()
      .execute();

    const menuItem2Result = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurantResult[0].id,
        name: 'Fries',
        description: 'Crispy fries',
        price: '5.50',
        category: 'Side',
        is_available: true,
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: tableResult[0].id,
        customer_name: 'John Doe',
        status: 'preparing',
        total_amount: '21.49',
        is_archived: false,
      })
      .returning()
      .execute();

    await db.insert(orderItemsTable)
      .values([
        {
          order_id: orderResult[0].id,
          menu_item_id: menuItem1Result[0].id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: orderResult[0].id,
          menu_item_id: menuItem2Result[0].id,
          quantity: 1,
          price: '5.50',
        },
      ])
      .execute();

    // Test the handler
    const result = await getOrderById(orderResult[0].id);

    // Verify the order details
    expect(result).not.toBeNull();
    expect(result!.id).toBe(orderResult[0].id);
    expect(result!.table_id).toBe(tableResult[0].id);
    expect(result!.table_number).toBe('T1');
    expect(result!.customer_name).toBe('John Doe');
    expect(result!.status).toBe('preparing');
    expect(result!.total_amount).toBe(21.49);
    expect(typeof result!.total_amount).toBe('number');
    expect(result!.is_archived).toBe(false);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);

    // Verify the order items
    expect(result!.items).toHaveLength(2);
    
    // Check first item (Burger)
    const burgerItem = result!.items.find(item => item.menu_item_name === 'Burger');
    expect(burgerItem).toBeDefined();
    expect(burgerItem!.menu_item_id).toBe(menuItem1Result[0].id);
    expect(burgerItem!.quantity).toBe(1);
    expect(burgerItem!.price).toBe(15.99);
    expect(typeof burgerItem!.price).toBe('number');

    // Check second item (Fries)
    const friesItem = result!.items.find(item => item.menu_item_name === 'Fries');
    expect(friesItem).toBeDefined();
    expect(friesItem!.menu_item_id).toBe(menuItem2Result[0].id);
    expect(friesItem!.quantity).toBe(1);
    expect(friesItem!.price).toBe(5.50);
    expect(typeof friesItem!.price).toBe('number');
  });

  it('should return null when order does not exist', async () => {
    const result = await getOrderById(999);
    expect(result).toBeNull();
  });

  it('should handle order with no items', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id,
      })
      .returning()
      .execute();

    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T2',
        restaurant_id: restaurantResult[0].id,
        qr_code: 'QR456',
        is_occupied: false,
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: tableResult[0].id,
        customer_name: null,
        status: 'cancelled',
        total_amount: '0.00',
        is_archived: true,
      })
      .returning()
      .execute();

    // Test the handler
    const result = await getOrderById(orderResult[0].id);

    // Verify the order details
    expect(result).not.toBeNull();
    expect(result!.id).toBe(orderResult[0].id);
    expect(result!.table_id).toBe(tableResult[0].id);
    expect(result!.table_number).toBe('T2');
    expect(result!.customer_name).toBeNull();
    expect(result!.status).toBe('cancelled');
    expect(result!.total_amount).toBe(0.00);
    expect(result!.is_archived).toBe(true);
    expect(result!.items).toHaveLength(0);
  });

  it('should handle order with multiple quantities of same item', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id,
      })
      .returning()
      .execute();

    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T3',
        restaurant_id: restaurantResult[0].id,
        qr_code: 'QR789',
        is_occupied: true,
      })
      .returning()
      .execute();

    const menuItemResult = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurantResult[0].id,
        name: 'Coffee',
        description: 'Hot coffee',
        price: '3.50',
        category: 'Beverage',
        is_available: true,
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: tableResult[0].id,
        customer_name: 'Jane Smith',
        status: 'served',
        total_amount: '10.50',
        is_archived: false,
      })
      .returning()
      .execute();

    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        menu_item_id: menuItemResult[0].id,
        quantity: 3,
        price: '3.50',
      })
      .execute();

    // Test the handler
    const result = await getOrderById(orderResult[0].id);

    // Verify the order details
    expect(result).not.toBeNull();
    expect(result!.id).toBe(orderResult[0].id);
    expect(result!.customer_name).toBe('Jane Smith');
    expect(result!.status).toBe('served');
    expect(result!.total_amount).toBe(10.50);
    expect(result!.items).toHaveLength(1);

    // Verify the item with multiple quantity
    const coffeeItem = result!.items[0];
    expect(coffeeItem.menu_item_name).toBe('Coffee');
    expect(coffeeItem.quantity).toBe(3);
    expect(coffeeItem.price).toBe(3.50);
  });
});