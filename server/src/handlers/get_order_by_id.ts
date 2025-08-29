import { db } from '../db';
import { ordersTable, orderItemsTable, menuItemsTable, tablesTable } from '../db/schema';
import { type OrderWithItems } from '../schema';
import { eq } from 'drizzle-orm';

export async function getOrderById(orderId: number): Promise<OrderWithItems | null> {
  try {
    // First, fetch the order with its table information
    const orderResults = await db.select({
      id: ordersTable.id,
      table_id: ordersTable.table_id,
      table_number: tablesTable.table_number,
      customer_name: ordersTable.customer_name,
      status: ordersTable.status,
      total_amount: ordersTable.total_amount,
      is_archived: ordersTable.is_archived,
      created_at: ordersTable.created_at,
      updated_at: ordersTable.updated_at,
    })
    .from(ordersTable)
    .innerJoin(tablesTable, eq(ordersTable.table_id, tablesTable.id))
    .where(eq(ordersTable.id, orderId))
    .execute();

    if (orderResults.length === 0) {
      return null;
    }

    const order = orderResults[0];

    // Fetch order items with menu item information
    const itemResults = await db.select({
      id: orderItemsTable.id,
      menu_item_id: orderItemsTable.menu_item_id,
      menu_item_name: menuItemsTable.name,
      quantity: orderItemsTable.quantity,
      price: orderItemsTable.price,
    })
    .from(orderItemsTable)
    .innerJoin(menuItemsTable, eq(orderItemsTable.menu_item_id, menuItemsTable.id))
    .where(eq(orderItemsTable.order_id, orderId))
    .execute();

    // Convert numeric fields and build the response
    return {
      id: order.id,
      table_id: order.table_id,
      table_number: order.table_number,
      customer_name: order.customer_name,
      status: order.status,
      total_amount: parseFloat(order.total_amount), // Convert numeric to number
      is_archived: order.is_archived,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: itemResults.map(item => ({
        id: item.id,
        menu_item_id: item.menu_item_id,
        menu_item_name: item.menu_item_name,
        quantity: item.quantity,
        price: parseFloat(item.price), // Convert numeric to number
      })),
    };
  } catch (error) {
    console.error('Get order by ID failed:', error);
    throw error;
  }
}