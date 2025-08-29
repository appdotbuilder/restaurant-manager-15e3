import { db } from '../db';
import { ordersTable, orderItemsTable, tablesTable, menuItemsTable } from '../db/schema';
import { type CreateOrderInput, type Order } from '../schema';
import { eq, inArray, and } from 'drizzle-orm';

export const createOrder = async (input: CreateOrderInput): Promise<Order> => {
  try {
    // Validate that the table exists
    const table = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, input.table_id))
      .execute();

    if (table.length === 0) {
      throw new Error(`Table with ID ${input.table_id} not found`);
    }

    // Get all menu item IDs from the input
    const menuItemIds = input.items.map(item => item.menu_item_id);

    // Validate that all menu items exist and get their prices
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(
        and(
          inArray(menuItemsTable.id, menuItemIds),
          eq(menuItemsTable.is_available, true)
        )
      )
      .execute();

    if (menuItems.length !== menuItemIds.length) {
      const foundIds = menuItems.map(item => item.id);
      const missingIds = menuItemIds.filter(id => !foundIds.includes(id));
      throw new Error(`Menu items not found or unavailable: ${missingIds.join(', ')}`);
    }

    // Create a map for quick price lookup
    const menuItemPriceMap = new Map(
      menuItems.map(item => [item.id, parseFloat(item.price)])
    );

    // Calculate total amount
    const totalAmount = input.items.reduce((total, item) => {
      const itemPrice = menuItemPriceMap.get(item.menu_item_id)!;
      return total + (itemPrice * item.quantity);
    }, 0);

    // Start transaction: Create order
    const orderResult = await db.insert(ordersTable)
      .values({
        table_id: input.table_id,
        customer_name: input.customer_name || null,
        status: 'preparing',
        total_amount: totalAmount.toString(),
        is_archived: false
      })
      .returning()
      .execute();

    const order = orderResult[0];

    // Create order items
    const orderItemsData = input.items.map(item => ({
      order_id: order.id,
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
      price: menuItemPriceMap.get(item.menu_item_id)!.toString()
    }));

    await db.insert(orderItemsTable)
      .values(orderItemsData)
      .execute();

    // Set table as occupied
    await db.update(tablesTable)
      .set({ 
        is_occupied: true,
        updated_at: new Date()
      })
      .where(eq(tablesTable.id, input.table_id))
      .execute();

    // Return the order with numeric conversion
    return {
      ...order,
      total_amount: parseFloat(order.total_amount)
    };
  } catch (error) {
    console.error('Order creation failed:', error);
    throw error;
  }
};