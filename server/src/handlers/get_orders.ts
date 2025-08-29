import { db } from '../db';
import { ordersTable, orderItemsTable, menuItemsTable, tablesTable } from '../db/schema';
import { type OrderWithItems } from '../schema';
import { eq, and, SQL, inArray } from 'drizzle-orm';

export async function getOrders(restaurantId: number, includeArchived: boolean = false): Promise<OrderWithItems[]> {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];
    
    // Filter by restaurant (through table)
    conditions.push(eq(tablesTable.restaurant_id, restaurantId));
    
    // Filter archived orders if not requested
    if (!includeArchived) {
      conditions.push(eq(ordersTable.is_archived, false));
    }

    // Build and execute the query
    const ordersResult = await db.select({
      // Order fields
      id: ordersTable.id,
      table_id: ordersTable.table_id,
      customer_name: ordersTable.customer_name,
      status: ordersTable.status,
      total_amount: ordersTable.total_amount,
      is_archived: ordersTable.is_archived,
      created_at: ordersTable.created_at,
      updated_at: ordersTable.updated_at,
      // Table number for the response
      table_number: tablesTable.table_number,
    })
    .from(ordersTable)
    .innerJoin(tablesTable, eq(ordersTable.table_id, tablesTable.id))
    .where(and(...conditions))
    .execute();

    // If no orders found, return empty array
    if (ordersResult.length === 0) {
      return [];
    }

    // Get order IDs for fetching items
    const orderIds = ordersResult.map(order => order.id);

    // Fetch order items with menu item details
    const orderItemsResult = await db.select({
      id: orderItemsTable.id,
      order_id: orderItemsTable.order_id,
      menu_item_id: orderItemsTable.menu_item_id,
      quantity: orderItemsTable.quantity,
      price: orderItemsTable.price,
      menu_item_name: menuItemsTable.name,
    })
    .from(orderItemsTable)
    .innerJoin(menuItemsTable, eq(orderItemsTable.menu_item_id, menuItemsTable.id))
    .where(orderIds.length === 1 
      ? eq(orderItemsTable.order_id, orderIds[0])
      : inArray(orderItemsTable.order_id, orderIds)
    )
    .execute();

    // Group order items by order_id
    const itemsByOrderId = new Map<number, typeof orderItemsResult>();
    orderItemsResult.forEach(item => {
      if (!itemsByOrderId.has(item.order_id)) {
        itemsByOrderId.set(item.order_id, []);
      }
      itemsByOrderId.get(item.order_id)!.push(item);
    });

    // Combine orders with their items
    const result: OrderWithItems[] = ordersResult.map(order => ({
      id: order.id,
      table_id: order.table_id,
      table_number: order.table_number,
      customer_name: order.customer_name,
      status: order.status,
      total_amount: parseFloat(order.total_amount), // Convert numeric to number
      is_archived: order.is_archived,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: (itemsByOrderId.get(order.id) || []).map(item => ({
        id: item.id,
        menu_item_id: item.menu_item_id,
        menu_item_name: item.menu_item_name,
        quantity: item.quantity,
        price: parseFloat(item.price), // Convert numeric to number
      })),
    }));

    return result;
  } catch (error) {
    console.error('Failed to get orders:', error);
    throw error;
  }
}