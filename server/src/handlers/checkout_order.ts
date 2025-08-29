import { db } from '../db';
import { ordersTable, tablesTable } from '../db/schema';
import { type CheckoutOrderInput, type Order } from '../schema';
import { eq, and } from 'drizzle-orm';

export const checkoutOrder = async (input: CheckoutOrderInput): Promise<Order> => {
  try {
    // Start a transaction to ensure both operations complete successfully
    const result = await db.transaction(async (tx) => {
      // 1. Mark the order as archived
      const updatedOrder = await tx.update(ordersTable)
        .set({
          is_archived: true,
          updated_at: new Date()
        })
        .where(eq(ordersTable.id, input.order_id))
        .returning()
        .execute();

      if (updatedOrder.length === 0) {
        throw new Error(`Order with id ${input.order_id} not found`);
      }

      // 2. Set the table as not occupied
      const updatedTable = await tx.update(tablesTable)
        .set({
          is_occupied: false,
          updated_at: new Date()
        })
        .where(eq(tablesTable.id, input.table_id))
        .returning()
        .execute();

      if (updatedTable.length === 0) {
        throw new Error(`Table with id ${input.table_id} not found`);
      }

      // Verify that the order belongs to the specified table
      if (updatedOrder[0].table_id !== input.table_id) {
        throw new Error(`Order ${input.order_id} does not belong to table ${input.table_id}`);
      }

      return updatedOrder[0];
    });

    // Convert numeric fields back to numbers before returning
    return {
      ...result,
      total_amount: parseFloat(result.total_amount)
    };
  } catch (error) {
    console.error('Order checkout failed:', error);
    throw error;
  }
};