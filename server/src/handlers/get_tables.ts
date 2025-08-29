import { db } from '../db';
import { tablesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Table } from '../schema';

export const getTables = async (restaurantId: number): Promise<Table[]> => {
  try {
    // Query tables for the specific restaurant
    const results = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.restaurant_id, restaurantId))
      .execute();

    // Return the results as-is since no numeric conversions are needed
    // (all table fields are already in the correct format)
    return results;
  } catch (error) {
    console.error('Failed to get tables:', error);
    throw error;
  }
};