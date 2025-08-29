import { db } from '../db';
import { tablesTable, restaurantsTable } from '../db/schema';
import { type CreateTableInput, type Table } from '../schema';
import { eq } from 'drizzle-orm';

export const createTable = async (input: CreateTableInput): Promise<Table> => {
  try {
    // Verify restaurant exists first to prevent foreign key constraint errors
    const restaurant = await db.select()
      .from(restaurantsTable)
      .where(eq(restaurantsTable.id, input.restaurant_id))
      .execute();

    if (restaurant.length === 0) {
      throw new Error(`Restaurant with id ${input.restaurant_id} not found`);
    }

    // Generate unique QR code
    const qrCode = `qr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Insert table record
    const result = await db.insert(tablesTable)
      .values({
        table_number: input.table_number,
        restaurant_id: input.restaurant_id,
        qr_code: qrCode,
        is_occupied: false, // Default value
      })
      .returning()
      .execute();

    const table = result[0];
    return {
      ...table,
      // No numeric conversions needed for this table
    };
  } catch (error) {
    console.error('Table creation failed:', error);
    throw error;
  }
};