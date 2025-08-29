import { db } from '../db';
import { tablesTable, ordersTable } from '../db/schema';
import { eq, and } from 'drizzle-orm';

export async function deleteTable(tableId: number): Promise<void> {
  try {
    // First check if table exists
    const existingTable = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, tableId))
      .execute();

    if (existingTable.length === 0) {
      throw new Error(`Table with id ${tableId} not found`);
    }

    // Check if table has any active (non-archived) orders
    const activeOrders = await db.select()
      .from(ordersTable)
      .where(and(
        eq(ordersTable.table_id, tableId),
        eq(ordersTable.is_archived, false)
      ))
      .execute();

    if (activeOrders.length > 0) {
      throw new Error(`Cannot delete table ${tableId}: table has ${activeOrders.length} active order(s)`);
    }

    // Check if table has any orders at all (including archived ones)
    const allOrders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.table_id, tableId))
      .execute();

    if (allOrders.length > 0) {
      throw new Error(`Cannot delete table ${tableId}: table has ${allOrders.length} order(s) in history. Consider archiving the table instead of deleting it.`);
    }

    // Delete the table (only if no orders exist at all)
    await db.delete(tablesTable)
      .where(eq(tablesTable.id, tableId))
      .execute();

  } catch (error) {
    console.error('Table deletion failed:', error);
    throw error;
  }
}