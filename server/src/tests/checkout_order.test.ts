import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  usersTable, 
  restaurantsTable, 
  tablesTable, 
  menuItemsTable, 
  ordersTable, 
  orderItemsTable 
} from '../db/schema';
import { type CheckoutOrderInput } from '../schema';
import { checkoutOrder } from '../handlers/checkout_order';
import { eq } from 'drizzle-orm';

describe('checkoutOrder', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let userId: number;
  let restaurantId: number;
  let tableId: number;
  let menuItemId: number;
  let orderId: number;

  // Set up test data before each test
  beforeEach(async () => {
    // Create user
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();
    userId = user[0].id;

    // Create restaurant
    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userId
      })
      .returning()
      .execute();
    restaurantId = restaurant[0].id;

    // Create table (occupied)
    const table = await db.insert(tablesTable)
      .values({
        table_number: 'T001',
        restaurant_id: restaurantId,
        qr_code: 'QR_T001',
        is_occupied: true
      })
      .returning()
      .execute();
    tableId = table[0].id;

    // Create menu item
    const menuItem = await db.insert(menuItemsTable)
      .values({
        restaurant_id: restaurantId,
        name: 'Test Dish',
        description: 'A test dish',
        price: '15.99',
        category: 'Main Course',
        is_available: true
      })
      .returning()
      .execute();
    menuItemId = menuItem[0].id;

    // Create order (not archived)
    const order = await db.insert(ordersTable)
      .values({
        table_id: tableId,
        customer_name: 'John Doe',
        status: 'served',
        total_amount: '31.98',
        is_archived: false
      })
      .returning()
      .execute();
    orderId = order[0].id;

    // Create order items
    await db.insert(orderItemsTable)
      .values({
        order_id: orderId,
        menu_item_id: menuItemId,
        quantity: 2,
        price: '15.99'
      })
      .execute();
  });

  it('should successfully checkout an order', async () => {
    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: tableId
    };

    const result = await checkoutOrder(input);

    // Verify the returned order
    expect(result.id).toEqual(orderId);
    expect(result.table_id).toEqual(tableId);
    expect(result.customer_name).toEqual('John Doe');
    expect(result.status).toEqual('served');
    expect(result.total_amount).toEqual(31.98);
    expect(typeof result.total_amount).toEqual('number');
    expect(result.is_archived).toBe(true);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should mark order as archived in database', async () => {
    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: tableId
    };

    await checkoutOrder(input);

    // Verify order is archived in database
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].is_archived).toBe(true);
    expect(orders[0].updated_at).toBeInstanceOf(Date);
  });

  it('should set table as not occupied', async () => {
    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: tableId
    };

    await checkoutOrder(input);

    // Verify table is not occupied in database
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, tableId))
      .execute();

    expect(tables).toHaveLength(1);
    expect(tables[0].is_occupied).toBe(false);
    expect(tables[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when order does not exist', async () => {
    const input: CheckoutOrderInput = {
      order_id: 99999, // Non-existent order
      table_id: tableId
    };

    await expect(checkoutOrder(input)).rejects.toThrow(/Order with id 99999 not found/i);
  });

  it('should throw error when table does not exist', async () => {
    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: 99999 // Non-existent table
    };

    await expect(checkoutOrder(input)).rejects.toThrow(/Table with id 99999 not found/i);
  });

  it('should throw error when order does not belong to the specified table', async () => {
    // Create another table
    const anotherTable = await db.insert(tablesTable)
      .values({
        table_number: 'T002',
        restaurant_id: restaurantId,
        qr_code: 'QR_T002',
        is_occupied: false
      })
      .returning()
      .execute();

    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: anotherTable[0].id // Wrong table ID
    };

    await expect(checkoutOrder(input)).rejects.toThrow(
      new RegExp(`Order ${orderId} does not belong to table ${anotherTable[0].id}`, 'i')
    );
  });

  it('should handle checkout of already archived order', async () => {
    // First checkout
    const input: CheckoutOrderInput = {
      order_id: orderId,
      table_id: tableId
    };

    await checkoutOrder(input);

    // Second checkout of the same order
    const result = await checkoutOrder(input);

    expect(result.is_archived).toBe(true);
    expect(result.total_amount).toEqual(31.98);
    expect(typeof result.total_amount).toEqual('number');
  });

  it('should handle order with null customer name', async () => {
    // Create order with null customer name
    const orderWithoutCustomer = await db.insert(ordersTable)
      .values({
        table_id: tableId,
        customer_name: null,
        status: 'served',
        total_amount: '25.50',
        is_archived: false
      })
      .returning()
      .execute();

    const input: CheckoutOrderInput = {
      order_id: orderWithoutCustomer[0].id,
      table_id: tableId
    };

    const result = await checkoutOrder(input);

    expect(result.customer_name).toBeNull();
    expect(result.is_archived).toBe(true);
    expect(result.total_amount).toEqual(25.50);
    expect(typeof result.total_amount).toEqual('number');
  });
});