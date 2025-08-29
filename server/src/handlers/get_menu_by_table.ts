import { db } from '../db';
import { tablesTable, menuItemsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type GetMenuByTableInput, type MenuWithTable } from '../schema';

export async function getMenuByTable(input: GetMenuByTableInput): Promise<MenuWithTable> {
  try {
    // First, get the table information
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, input.table_id))
      .execute();

    if (tables.length === 0) {
      throw new Error(`Table with id ${input.table_id} not found`);
    }

    const table = tables[0];

    // Get menu items for the restaurant
    const menuItemsResult = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.restaurant_id, table.restaurant_id))
      .execute();

    // Convert numeric fields back to numbers for menu items
    const menu_items = menuItemsResult.map(item => ({
      ...item,
      price: parseFloat(item.price) // Convert string back to number
    }));

    return {
      table,
      menu_items
    };
  } catch (error) {
    console.error('Get menu by table failed:', error);
    throw error;
  }
}