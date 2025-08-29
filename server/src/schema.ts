import { z } from 'zod';

// Table schema
export const tableSchema = z.object({
  id: z.number(),
  table_number: z.string(),
  restaurant_id: z.number(),
  qr_code: z.string(),
  is_occupied: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Table = z.infer<typeof tableSchema>;

// Restaurant schema
export const restaurantSchema = z.object({
  id: z.number(),
  name: z.string(),
  owner_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Restaurant = z.infer<typeof restaurantSchema>;

// Menu item schema
export const menuItemSchema = z.object({
  id: z.number(),
  restaurant_id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  category: z.string(),
  is_available: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type MenuItem = z.infer<typeof menuItemSchema>;

// Order status enum
export const orderStatusEnum = z.enum(['preparing', 'served', 'cancelled']);
export type OrderStatus = z.infer<typeof orderStatusEnum>;

// Order schema
export const orderSchema = z.object({
  id: z.number(),
  table_id: z.number(),
  customer_name: z.string().nullable(),
  status: orderStatusEnum,
  total_amount: z.number(),
  is_archived: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Order = z.infer<typeof orderSchema>;

// Order item schema
export const orderItemSchema = z.object({
  id: z.number(),
  order_id: z.number(),
  menu_item_id: z.number(),
  quantity: z.number().int(),
  price: z.number(),
  created_at: z.coerce.date(),
});

export type OrderItem = z.infer<typeof orderItemSchema>;

// User schema (for restaurant owners)
export const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type User = z.infer<typeof userSchema>;

// Input schemas for creating tables
export const createTableInputSchema = z.object({
  table_number: z.string(),
  restaurant_id: z.number(),
});

export type CreateTableInput = z.infer<typeof createTableInputSchema>;

// Input schemas for updating tables
export const updateTableInputSchema = z.object({
  id: z.number(),
  table_number: z.string().optional(),
  is_occupied: z.boolean().optional(),
});

export type UpdateTableInput = z.infer<typeof updateTableInputSchema>;

// Input schemas for creating menu items
export const createMenuItemInputSchema = z.object({
  restaurant_id: z.number(),
  name: z.string(),
  description: z.string().nullable().optional(),
  price: z.number().positive(),
  category: z.string(),
  is_available: z.boolean().optional(),
});

export type CreateMenuItemInput = z.infer<typeof createMenuItemInputSchema>;

// Input schemas for updating menu items
export const updateMenuItemInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  price: z.number().positive().optional(),
  category: z.string().optional(),
  is_available: z.boolean().optional(),
});

export type UpdateMenuItemInput = z.infer<typeof updateMenuItemInputSchema>;

// Input schemas for creating orders
export const createOrderInputSchema = z.object({
  table_id: z.number(),
  customer_name: z.string().nullable().optional(),
  items: z.array(z.object({
    menu_item_id: z.number(),
    quantity: z.number().int().positive(),
  })),
});

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

// Input schemas for updating order status
export const updateOrderStatusInputSchema = z.object({
  id: z.number(),
  status: orderStatusEnum,
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusInputSchema>;

// Input schema for checkout (archiving order)
export const checkoutOrderInputSchema = z.object({
  order_id: z.number(),
  table_id: z.number(),
});

export type CheckoutOrderInput = z.infer<typeof checkoutOrderInputSchema>;

// Input schema for getting menu by table (QR code scan)
export const getMenuByTableInputSchema = z.object({
  table_id: z.number(),
});

export type GetMenuByTableInput = z.infer<typeof getMenuByTableInputSchema>;

// Response schema for menu with table info
export const menuWithTableSchema = z.object({
  table: tableSchema,
  menu_items: z.array(menuItemSchema),
});

export type MenuWithTable = z.infer<typeof menuWithTableSchema>;

// Response schema for order with items
export const orderWithItemsSchema = z.object({
  id: z.number(),
  table_id: z.number(),
  table_number: z.string(),
  customer_name: z.string().nullable(),
  status: orderStatusEnum,
  total_amount: z.number(),
  is_archived: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
  items: z.array(z.object({
    id: z.number(),
    menu_item_id: z.number(),
    menu_item_name: z.string(),
    quantity: z.number(),
    price: z.number(),
  })),
});

export type OrderWithItems = z.infer<typeof orderWithItemsSchema>;