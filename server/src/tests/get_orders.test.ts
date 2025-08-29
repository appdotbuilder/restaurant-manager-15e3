import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, menuItemsTable, ordersTable, orderItemsTable } from '../db/schema';
import { getOrders } from '../handlers/get_orders';

describe('getOrders', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUser: any;
  let testRestaurant: any;
  let testTable: any;
  let testMenuItem1: any;
  let testMenuItem2: any;

  beforeEach(async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();
    testUser = userResult[0];

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: testUser.id,
      })
      .returning()
      .execute();
    testRestaurant = restaurantResult[0];

    // Create test table
    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: testRestaurant.id,
        qr_code: 'qr123',
      })
      .returning()
      .execute();
    testTable = tableResult[0];

    // Create test menu items
    const menuItemResult1 = await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurant.id,
        name: 'Burger',
        description: 'Delicious burger',
        price: '15.99',
        category: 'Main',
      })
      .returning()
      .execute();
    testMenuItem1 = menuItemResult1[0];

    const menuItemResult2 = await db.insert(menuItemsTable)
      .values({
        restaurant_id: testRestaurant.id,
        name: 'Fries',
        description: 'Crispy fries',
        price: '5.99',
        category: 'Side',
      })
      .returning()
      .execute();
    testMenuItem2 = menuItemResult2[0];
  });

  it('should return empty array when no orders exist', async () => {
    const result = await getOrders(testRestaurant.id);

    expect(result).toEqual([]);
  });

  it('should return orders with items for a restaurant', async () => {
    // Create test order
    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'John Doe',
        status: 'preparing',
        total_amount: '21.98',
      })
      .returning()
      .execute();
    const testOrder = orderResult[0];

    // Create order items
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: testOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: testOrder.id,
          menu_item_id: testMenuItem2.id,
          quantity: 1,
          price: '5.99',
        },
      ])
      .execute();

    const result = await getOrders(testRestaurant.id);

    expect(result).toHaveLength(1);
    
    const order = result[0];
    expect(order.id).toEqual(testOrder.id);
    expect(order.table_id).toEqual(testTable.id);
    expect(order.table_number).toEqual('T1');
    expect(order.customer_name).toEqual('John Doe');
    expect(order.status).toEqual('preparing');
    expect(typeof order.total_amount).toEqual('number');
    expect(order.total_amount).toEqual(21.98);
    expect(order.is_archived).toEqual(false);
    expect(order.created_at).toBeInstanceOf(Date);
    expect(order.updated_at).toBeInstanceOf(Date);

    // Verify order items
    expect(order.items).toHaveLength(2);
    
    const burgerItem = order.items.find(item => item.menu_item_name === 'Burger');
    expect(burgerItem).toBeDefined();
    expect(burgerItem!.menu_item_id).toEqual(testMenuItem1.id);
    expect(burgerItem!.quantity).toEqual(1);
    expect(typeof burgerItem!.price).toEqual('number');
    expect(burgerItem!.price).toEqual(15.99);

    const friesItem = order.items.find(item => item.menu_item_name === 'Fries');
    expect(friesItem).toBeDefined();
    expect(friesItem!.menu_item_id).toEqual(testMenuItem2.id);
    expect(friesItem!.quantity).toEqual(1);
    expect(typeof friesItem!.price).toEqual('number');
    expect(friesItem!.price).toEqual(5.99);
  });

  it('should exclude archived orders by default', async () => {
    // Create active order
    const activeOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Active Customer',
        status: 'preparing',
        total_amount: '15.99',
        is_archived: false,
      })
      .returning()
      .execute();
    const activeOrder = activeOrderResult[0];

    // Create archived order
    const archivedOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Archived Customer',
        status: 'served',
        total_amount: '25.99',
        is_archived: true,
      })
      .returning()
      .execute();
    const archivedOrder = archivedOrderResult[0];

    // Create order items for both
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: activeOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: archivedOrder.id,
          menu_item_id: testMenuItem2.id,
          quantity: 1,
          price: '25.99',
        },
      ])
      .execute();

    const result = await getOrders(testRestaurant.id);

    expect(result).toHaveLength(1);
    expect(result[0].customer_name).toEqual('Active Customer');
    expect(result[0].is_archived).toEqual(false);
  });

  it('should include archived orders when requested', async () => {
    // Create active order
    const activeOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Active Customer',
        status: 'preparing',
        total_amount: '15.99',
        is_archived: false,
      })
      .returning()
      .execute();
    const activeOrder = activeOrderResult[0];

    // Create archived order
    const archivedOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Archived Customer',
        status: 'served',
        total_amount: '25.99',
        is_archived: true,
      })
      .returning()
      .execute();
    const archivedOrder = archivedOrderResult[0];

    // Create order items for both
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: activeOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: archivedOrder.id,
          menu_item_id: testMenuItem2.id,
          quantity: 1,
          price: '25.99',
        },
      ])
      .execute();

    const result = await getOrders(testRestaurant.id, true);

    expect(result).toHaveLength(2);
    
    const activeOrderFromResult = result.find(order => order.customer_name === 'Active Customer');
    const archivedOrderFromResult = result.find(order => order.customer_name === 'Archived Customer');
    
    expect(activeOrderFromResult).toBeDefined();
    expect(activeOrderFromResult!.is_archived).toEqual(false);
    
    expect(archivedOrderFromResult).toBeDefined();
    expect(archivedOrderFromResult!.is_archived).toEqual(true);
  });

  it('should only return orders for the specified restaurant', async () => {
    // Create another restaurant
    const otherRestaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Other Restaurant',
        owner_id: testUser.id,
      })
      .returning()
      .execute();
    const otherRestaurant = otherRestaurantResult[0];

    // Create table for other restaurant
    const otherTableResult = await db.insert(tablesTable)
      .values({
        table_number: 'T2',
        restaurant_id: otherRestaurant.id,
        qr_code: 'qr456',
      })
      .returning()
      .execute();
    const otherTable = otherTableResult[0];

    // Create menu item for other restaurant
    const otherMenuItemResult = await db.insert(menuItemsTable)
      .values({
        restaurant_id: otherRestaurant.id,
        name: 'Pizza',
        price: '12.99',
        category: 'Main',
      })
      .returning()
      .execute();
    const otherMenuItem = otherMenuItemResult[0];

    // Create order for our test restaurant
    const ourOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Our Customer',
        status: 'preparing',
        total_amount: '15.99',
      })
      .returning()
      .execute();
    const ourOrder = ourOrderResult[0];

    // Create order for other restaurant
    const otherOrderResult = await db.insert(ordersTable)
      .values({
        table_id: otherTable.id,
        customer_name: 'Other Customer',
        status: 'preparing',
        total_amount: '12.99',
      })
      .returning()
      .execute();
    const otherOrder = otherOrderResult[0];

    // Create order items
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: ourOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: otherOrder.id,
          menu_item_id: otherMenuItem.id,
          quantity: 1,
          price: '12.99',
        },
      ])
      .execute();

    const result = await getOrders(testRestaurant.id);

    expect(result).toHaveLength(1);
    expect(result[0].customer_name).toEqual('Our Customer');
  });

  it('should handle multiple orders with different statuses', async () => {
    // Create orders with different statuses
    const preparingOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Preparing Customer',
        status: 'preparing',
        total_amount: '15.99',
      })
      .returning()
      .execute();
    const preparingOrder = preparingOrderResult[0];

    const servedOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Served Customer',
        status: 'served',
        total_amount: '25.99',
      })
      .returning()
      .execute();
    const servedOrder = servedOrderResult[0];

    const cancelledOrderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: 'Cancelled Customer',
        status: 'cancelled',
        total_amount: '10.99',
      })
      .returning()
      .execute();
    const cancelledOrder = cancelledOrderResult[0];

    // Create order items for all orders
    await db.insert(orderItemsTable)
      .values([
        {
          order_id: preparingOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '15.99',
        },
        {
          order_id: servedOrder.id,
          menu_item_id: testMenuItem2.id,
          quantity: 1,
          price: '25.99',
        },
        {
          order_id: cancelledOrder.id,
          menu_item_id: testMenuItem1.id,
          quantity: 1,
          price: '10.99',
        },
      ])
      .execute();

    const result = await getOrders(testRestaurant.id);

    expect(result).toHaveLength(3);
    
    const statuses = result.map(order => order.status).sort();
    expect(statuses).toEqual(['cancelled', 'preparing', 'served']);
  });

  it('should handle orders with no customer name', async () => {
    // Create order without customer name
    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: testTable.id,
        customer_name: null,
        status: 'preparing',
        total_amount: '15.99',
      })
      .returning()
      .execute();
    const testOrder = orderResult[0];

    // Create order item
    await db.insert(orderItemsTable)
      .values({
        order_id: testOrder.id,
        menu_item_id: testMenuItem1.id,
        quantity: 1,
        price: '15.99',
      })
      .execute();

    const result = await getOrders(testRestaurant.id);

    expect(result).toHaveLength(1);
    expect(result[0].customer_name).toBeNull();
  });
});