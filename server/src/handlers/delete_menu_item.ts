import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function deleteMenuItem(menuItemId: number): Promise<void> {
  try {
    // Delete the menu item from the database
    const result = await db.delete(menuItemsTable)
      .where(eq(menuItemsTable.id, menuItemId))
      .execute();

    // Note: We don't need to check for existing order items here because
    // the database will handle foreign key constraints. If the menu item
    // is referenced in order_items, the delete will fail with a foreign key
    // constraint error, which is the expected behavior.
  } catch (error) {
    console.error('Menu item deletion failed:', error);
    throw error;
  }
}