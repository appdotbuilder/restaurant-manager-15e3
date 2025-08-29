import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable } from '../db/schema';
import { getTables } from '../handlers/get_tables';

describe('getTables', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return tables for a specific restaurant', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id
      })
      .returning()
      .execute();

    const restaurant1Id = restaurantResult[0].id;

    // Create another restaurant to ensure filtering works
    const restaurant2Result = await db.insert(restaurantsTable)
      .values({
        name: 'Another Restaurant',
        owner_id: userResult[0].id
      })
      .returning()
      .execute();

    const restaurant2Id = restaurant2Result[0].id;

    // Create tables for restaurant 1
    const table1Result = await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: restaurant1Id,
        qr_code: 'QR_T1_R1',
        is_occupied: false
      })
      .returning()
      .execute();

    const table2Result = await db.insert(tablesTable)
      .values({
        table_number: 'T2',
        restaurant_id: restaurant1Id,
        qr_code: 'QR_T2_R1',
        is_occupied: true
      })
      .returning()
      .execute();

    // Create table for restaurant 2 (should not be returned)
    await db.insert(tablesTable)
      .values({
        table_number: 'T1',
        restaurant_id: restaurant2Id,
        qr_code: 'QR_T1_R2',
        is_occupied: false
      })
      .execute();

    // Test the handler
    const result = await getTables(restaurant1Id);

    // Verify results
    expect(result).toHaveLength(2);
    
    // Check that all returned tables belong to the correct restaurant
    result.forEach(table => {
      expect(table.restaurant_id).toEqual(restaurant1Id);
    });

    // Verify specific table details
    const table1 = result.find(t => t.table_number === 'T1');
    const table2 = result.find(t => t.table_number === 'T2');

    expect(table1).toBeDefined();
    expect(table1!.id).toEqual(table1Result[0].id);
    expect(table1!.qr_code).toEqual('QR_T1_R1');
    expect(table1!.is_occupied).toBe(false);
    expect(table1!.created_at).toBeInstanceOf(Date);
    expect(table1!.updated_at).toBeInstanceOf(Date);

    expect(table2).toBeDefined();
    expect(table2!.id).toEqual(table2Result[0].id);
    expect(table2!.qr_code).toEqual('QR_T2_R1');
    expect(table2!.is_occupied).toBe(true);
    expect(table2!.created_at).toBeInstanceOf(Date);
    expect(table2!.updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array for restaurant with no tables', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Empty Restaurant',
        owner_id: userResult[0].id
      })
      .returning()
      .execute();

    // Test the handler with restaurant that has no tables
    const result = await getTables(restaurantResult[0].id);

    // Verify empty result
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent restaurant', async () => {
    // Test with a restaurant ID that doesn't exist
    const result = await getTables(999);

    // Verify empty result
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle multiple tables with different statuses', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();

    const restaurantResult = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: userResult[0].id
      })
      .returning()
      .execute();

    const restaurantId = restaurantResult[0].id;

    // Create multiple tables with different statuses
    await db.insert(tablesTable)
      .values([
        {
          table_number: 'Table A',
          restaurant_id: restaurantId,
          qr_code: 'QR_A',
          is_occupied: true
        },
        {
          table_number: 'Table B',
          restaurant_id: restaurantId,
          qr_code: 'QR_B',
          is_occupied: false
        },
        {
          table_number: 'Table C',
          restaurant_id: restaurantId,
          qr_code: 'QR_C',
          is_occupied: true
        }
      ])
      .execute();

    // Test the handler
    const result = await getTables(restaurantId);

    // Verify results
    expect(result).toHaveLength(3);

    // Check that we have both occupied and unoccupied tables
    const occupiedTables = result.filter(t => t.is_occupied);
    const unoccupiedTables = result.filter(t => !t.is_occupied);

    expect(occupiedTables).toHaveLength(2);
    expect(unoccupiedTables).toHaveLength(1);

    // Verify all table numbers are present
    const tableNumbers = result.map(t => t.table_number).sort();
    expect(tableNumbers).toEqual(['Table A', 'Table B', 'Table C']);
  });
});