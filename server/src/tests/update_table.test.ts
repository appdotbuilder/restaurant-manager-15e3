import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tablesTable, restaurantsTable, usersTable } from '../db/schema';
import { type UpdateTableInput } from '../schema';
import { updateTable } from '../handlers/update_table';
import { eq } from 'drizzle-orm';

describe('updateTable', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test user, restaurant, and table
  const createTestData = async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    // Create test restaurant
    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id,
      })
      .returning()
      .execute();

    // Create test table
    const tableResult = await db.insert(tablesTable)
      .values({
        table_number: 'Table 1',
        restaurant_id: restaurantResult[0].id,
        qr_code: 'qr_code_123',
        is_occupied: false,
      })
      .returning()
      .execute();

    return {
      user: userResult[0],
      restaurant: restaurantResult[0],
      table: tableResult[0],
    };
  };

  it('should update table number', async () => {
    const { table } = await createTestData();

    const updateInput: UpdateTableInput = {
      id: table.id,
      table_number: 'Updated Table 5',
    };

    const result = await updateTable(updateInput);

    expect(result.id).toEqual(table.id);
    expect(result.table_number).toEqual('Updated Table 5');
    expect(result.restaurant_id).toEqual(table.restaurant_id);
    expect(result.qr_code).toEqual(table.qr_code);
    expect(result.is_occupied).toEqual(table.is_occupied); // Should remain unchanged
    expect(result.created_at).toEqual(table.created_at);
    expect(result.updated_at).not.toEqual(table.updated_at); // Should be updated
  });

  it('should update occupation status', async () => {
    const { table } = await createTestData();

    const updateInput: UpdateTableInput = {
      id: table.id,
      is_occupied: true,
    };

    const result = await updateTable(updateInput);

    expect(result.id).toEqual(table.id);
    expect(result.table_number).toEqual(table.table_number); // Should remain unchanged
    expect(result.is_occupied).toEqual(true);
    expect(result.updated_at).not.toEqual(table.updated_at); // Should be updated
  });

  it('should update both table number and occupation status', async () => {
    const { table } = await createTestData();

    const updateInput: UpdateTableInput = {
      id: table.id,
      table_number: 'VIP Table 10',
      is_occupied: true,
    };

    const result = await updateTable(updateInput);

    expect(result.id).toEqual(table.id);
    expect(result.table_number).toEqual('VIP Table 10');
    expect(result.is_occupied).toEqual(true);
    expect(result.restaurant_id).toEqual(table.restaurant_id);
    expect(result.qr_code).toEqual(table.qr_code);
    expect(result.updated_at).not.toEqual(table.updated_at); // Should be updated
  });

  it('should persist changes to database', async () => {
    const { table } = await createTestData();

    const updateInput: UpdateTableInput = {
      id: table.id,
      table_number: 'Persistent Table',
      is_occupied: true,
    };

    await updateTable(updateInput);

    // Verify changes were persisted in database
    const updatedTables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, table.id))
      .execute();

    expect(updatedTables).toHaveLength(1);
    expect(updatedTables[0].table_number).toEqual('Persistent Table');
    expect(updatedTables[0].is_occupied).toEqual(true);
    expect(updatedTables[0].updated_at).not.toEqual(table.updated_at);
  });

  it('should update only updated_at when no optional fields provided', async () => {
    const { table } = await createTestData();

    const updateInput: UpdateTableInput = {
      id: table.id,
    };

    const result = await updateTable(updateInput);

    // All original values should remain the same except updated_at
    expect(result.id).toEqual(table.id);
    expect(result.table_number).toEqual(table.table_number);
    expect(result.is_occupied).toEqual(table.is_occupied);
    expect(result.restaurant_id).toEqual(table.restaurant_id);
    expect(result.qr_code).toEqual(table.qr_code);
    expect(result.created_at).toEqual(table.created_at);
    expect(result.updated_at).not.toEqual(table.updated_at); // Should be updated
  });

  it('should handle occupation status false explicitly', async () => {
    const { table } = await createTestData();

    // First set table as occupied
    await db.update(tablesTable)
      .set({ is_occupied: true })
      .where(eq(tablesTable.id, table.id))
      .execute();

    const updateInput: UpdateTableInput = {
      id: table.id,
      is_occupied: false,
    };

    const result = await updateTable(updateInput);

    expect(result.is_occupied).toEqual(false);
    expect(result.updated_at).not.toEqual(table.updated_at);
  });

  it('should throw error for non-existent table', async () => {
    const updateInput: UpdateTableInput = {
      id: 99999, // Non-existent table ID
      table_number: 'Non-existent Table',
    };

    await expect(updateTable(updateInput)).rejects.toThrow(/Table with id 99999 not found/i);
  });

  it('should handle partial updates correctly', async () => {
    const { table } = await createTestData();

    // Update only table_number
    const updateInput1: UpdateTableInput = {
      id: table.id,
      table_number: 'Partial Update 1',
    };

    const result1 = await updateTable(updateInput1);
    expect(result1.table_number).toEqual('Partial Update 1');
    expect(result1.is_occupied).toEqual(table.is_occupied); // Should remain unchanged

    // Update only is_occupied
    const updateInput2: UpdateTableInput = {
      id: table.id,
      is_occupied: !table.is_occupied,
    };

    const result2 = await updateTable(updateInput2);
    expect(result2.table_number).toEqual('Partial Update 1'); // Should remain from previous update
    expect(result2.is_occupied).toEqual(!table.is_occupied);
  });
});