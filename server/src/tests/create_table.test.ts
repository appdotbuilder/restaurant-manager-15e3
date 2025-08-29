import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tablesTable, restaurantsTable, usersTable } from '../db/schema';
import { type CreateTableInput } from '../schema';
import { createTable } from '../handlers/create_table';
import { eq } from 'drizzle-orm';

// Test input
const testInput: CreateTableInput = {
  table_number: 'T01',
  restaurant_id: 1,
};

describe('createTable', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a table successfully', async () => {
    // Create prerequisite user and restaurant
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user[0].id,
      })
      .returning()
      .execute();

    const input: CreateTableInput = {
      table_number: 'T01',
      restaurant_id: restaurant[0].id,
    };

    const result = await createTable(input);

    // Basic field validation
    expect(result.table_number).toEqual('T01');
    expect(result.restaurant_id).toEqual(restaurant[0].id);
    expect(result.is_occupied).toEqual(false);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.qr_code).toBeDefined();
    expect(result.qr_code).toMatch(/^qr_\d+_[a-z0-9]{9}$/);
  });

  it('should save table to database', async () => {
    // Create prerequisite user and restaurant
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user[0].id,
      })
      .returning()
      .execute();

    const input: CreateTableInput = {
      table_number: 'T02',
      restaurant_id: restaurant[0].id,
    };

    const result = await createTable(input);

    // Query using proper drizzle syntax
    const tables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.id, result.id))
      .execute();

    expect(tables).toHaveLength(1);
    expect(tables[0].table_number).toEqual('T02');
    expect(tables[0].restaurant_id).toEqual(restaurant[0].id);
    expect(tables[0].is_occupied).toEqual(false);
    expect(tables[0].qr_code).toBeDefined();
    expect(tables[0].created_at).toBeInstanceOf(Date);
    expect(tables[0].updated_at).toBeInstanceOf(Date);
  });

  it('should generate unique QR codes for multiple tables', async () => {
    // Create prerequisite user and restaurant
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user[0].id,
      })
      .returning()
      .execute();

    const input1: CreateTableInput = {
      table_number: 'T03',
      restaurant_id: restaurant[0].id,
    };

    const input2: CreateTableInput = {
      table_number: 'T04',
      restaurant_id: restaurant[0].id,
    };

    const result1 = await createTable(input1);
    const result2 = await createTable(input2);

    // QR codes should be different
    expect(result1.qr_code).not.toEqual(result2.qr_code);
    
    // Both should follow the expected pattern
    expect(result1.qr_code).toMatch(/^qr_\d+_[a-z0-9]{9}$/);
    expect(result2.qr_code).toMatch(/^qr_\d+_[a-z0-9]{9}$/);
  });

  it('should throw error for non-existent restaurant', async () => {
    const input: CreateTableInput = {
      table_number: 'T05',
      restaurant_id: 999, // Non-existent restaurant ID
    };

    await expect(createTable(input)).rejects.toThrow(/Restaurant with id 999 not found/i);
  });

  it('should create table with different table numbers for same restaurant', async () => {
    // Create prerequisite user and restaurant
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com',
      })
      .returning()
      .execute();

    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user[0].id,
      })
      .returning()
      .execute();

    const input1: CreateTableInput = {
      table_number: 'Table 1',
      restaurant_id: restaurant[0].id,
    };

    const input2: CreateTableInput = {
      table_number: 'VIP Table',
      restaurant_id: restaurant[0].id,
    };

    const result1 = await createTable(input1);
    const result2 = await createTable(input2);

    // Both tables should be created successfully
    expect(result1.table_number).toEqual('Table 1');
    expect(result2.table_number).toEqual('VIP Table');
    expect(result1.restaurant_id).toEqual(restaurant[0].id);
    expect(result2.restaurant_id).toEqual(restaurant[0].id);

    // Verify both are saved in database
    const allTables = await db.select()
      .from(tablesTable)
      .where(eq(tablesTable.restaurant_id, restaurant[0].id))
      .execute();

    expect(allTables).toHaveLength(2);
    const tableNumbers = allTables.map(t => t.table_number).sort();
    expect(tableNumbers).toEqual(['Table 1', 'VIP Table']);
  });
});