import { db } from '../db';
import { tablesTable } from '../db/schema';
import { type UpdateTableInput, type Table } from '../schema';
import { eq } from 'drizzle-orm';

export const updateTable = async (input: UpdateTableInput): Promise<Table> => {
  try {
    // Build update object with only provided fields
    const updateData: Partial<typeof tablesTable.$inferInsert> = {};
    
    if (input.table_number !== undefined) {
      updateData.table_number = input.table_number;
    }
    
    if (input.is_occupied !== undefined) {
      updateData.is_occupied = input.is_occupied;
    }
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update table record
    const result = await db.update(tablesTable)
      .set(updateData)
      .where(eq(tablesTable.id, input.id))
      .returning()
      .execute();

    // Check if table was found and updated
    if (result.length === 0) {
      throw new Error(`Table with id ${input.id} not found`);
    }

    // Return the updated table (no numeric field conversions needed for tables)
    return result[0];
  } catch (error) {
    console.error('Table update failed:', error);
    throw error;
  }
};