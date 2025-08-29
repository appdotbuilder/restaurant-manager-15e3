import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type MenuItem } from '../schema';
import { eq } from 'drizzle-orm';

export const getMenuItems = async (restaurantId: number): Promise<MenuItem[]> => {
  try {
    // Query menu items for the specific restaurant
    const results = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.restaurant_id, restaurantId))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(item => ({
      ...item,
      price: parseFloat(item.price) // Convert numeric string back to number
    }));
  } catch (error) {
    console.error('Menu items fetch failed:', error);
    throw error;
  }
};