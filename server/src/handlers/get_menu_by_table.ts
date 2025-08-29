import { type GetMenuByTableInput, type MenuWithTable } from '../schema';

export async function getMenuByTable(input: GetMenuByTableInput): Promise<MenuWithTable> {
  // This is a placeholder declaration! Real code should be implemented here.
  // The goal of this handler is fetching the menu items and table information
  // when a customer scans the QR code at their table.
  return Promise.resolve({
    table: {
      id: input.table_id,
      table_number: 'placeholder_table',
      restaurant_id: 1,
      qr_code: 'placeholder_qr',
      is_occupied: false,
      created_at: new Date(),
      updated_at: new Date(),
    },
    menu_items: [],
  });
}