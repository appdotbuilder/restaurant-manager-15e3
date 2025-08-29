import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, restaurantsTable, tablesTable, ordersTable } from '../db/schema';
import { type UpdateOrderStatusInput } from '../schema';
import { updateOrderStatus } from '../handlers/update_order_status';
import { eq } from 'drizzle-orm';

describe('updateOrderStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let orderId: number;

  beforeEach(async () => {
    // Create prerequisite data
    const user = await db.insert(usersTable)
      .values({
        name: 'Test Owner',
        email: 'owner@test.com'
      })
      .returning()
      .execute();

    const restaurant = await db.insert(restaurantsTable)
      .values({
        name: 'Test Restaurant',
        owner_id: user[0].id
      })
      .returning()
      .execute();

    const table = await db.insert(tablesTable)
      .values({
        table_number: '1',
        restaurant_id: restaurant[0].id,
        qr_code: 'test-qr-code',
        is_occupied: true
      })
      .returning()
      .execute();

    const order = await db.insert(ordersTable)
      .values({
        table_id: table[0].id,
        customer_name: 'John Doe',
        status: 'preparing',
        total_amount: '25.50'
      })
      .returning()
      .execute();

    orderId = order[0].id;
  });

  it('should update order status to served', async () => {
    const input: UpdateOrderStatusInput = {
      id: orderId,
      status: 'served'
    };

    const result = await updateOrderStatus(input);

    expect(result.id).toEqual(orderId);
    expect(result.status).toEqual('served');
    expect(result.table_id).toBeDefined();
    expect(result.customer_name).toEqual('John Doe');
    expect(result.total_amount).toEqual(25.50);
    expect(typeof result.total_amount).toBe('number');
    expect(result.is_archived).toBe(false);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update order status to cancelled', async () => {
    const input: UpdateOrderStatusInput = {
      id: orderId,
      status: 'cancelled'
    };

    const result = await updateOrderStatus(input);

    expect(result.status).toEqual('cancelled');
    expect(result.id).toEqual(orderId);
  });

  it('should persist status change in database', async () => {
    const input: UpdateOrderStatusInput = {
      id: orderId,
      status: 'served'
    };

    await updateOrderStatus(input);

    // Verify the status was updated in database
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].status).toEqual('served');
    expect(orders[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update the updated_at timestamp', async () => {
    // Get original timestamp
    const originalOrder = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .execute();

    const originalUpdatedAt = originalOrder[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdateOrderStatusInput = {
      id: orderId,
      status: 'served'
    };

    const result = await updateOrderStatus(input);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent order', async () => {
    const input: UpdateOrderStatusInput = {
      id: 999999,
      status: 'served'
    };

    await expect(updateOrderStatus(input)).rejects.toThrow(/Order with id 999999 not found/);
  });

  it('should handle all valid order statuses', async () => {
    const statuses = ['preparing', 'served', 'cancelled'] as const;

    for (const status of statuses) {
      const input: UpdateOrderStatusInput = {
        id: orderId,
        status: status
      };

      const result = await updateOrderStatus(input);
      expect(result.status).toEqual(status);
    }
  });

  it('should preserve other order fields when updating status', async () => {
    const input: UpdateOrderStatusInput = {
      id: orderId,
      status: 'cancelled'
    };

    const result = await updateOrderStatus(input);

    // Verify all other fields remain unchanged
    expect(result.customer_name).toEqual('John Doe');
    expect(result.total_amount).toEqual(25.50);
    expect(result.is_archived).toBe(false);
    expect(result.table_id).toBeDefined();
  });
});