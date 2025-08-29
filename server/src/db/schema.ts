import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Order status enum
export const orderStatusEnum = pgEnum('order_status', ['preparing', 'served', 'cancelled']);

// Users table (restaurant owners)
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Restaurants table
export const restaurantsTable = pgTable('restaurants', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  owner_id: integer('owner_id').notNull().references(() => usersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Tables table (restaurant tables)
export const tablesTable = pgTable('tables', {
  id: serial('id').primaryKey(),
  table_number: text('table_number').notNull(),
  restaurant_id: integer('restaurant_id').notNull().references(() => restaurantsTable.id),
  qr_code: text('qr_code').notNull().unique(),
  is_occupied: boolean('is_occupied').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Menu items table
export const menuItemsTable = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  restaurant_id: integer('restaurant_id').notNull().references(() => restaurantsTable.id),
  name: text('name').notNull(),
  description: text('description'), // Nullable by default
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  category: text('category').notNull(),
  is_available: boolean('is_available').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Orders table
export const ordersTable = pgTable('orders', {
  id: serial('id').primaryKey(),
  table_id: integer('table_id').notNull().references(() => tablesTable.id),
  customer_name: text('customer_name'), // Nullable by default
  status: orderStatusEnum('status').default('preparing').notNull(),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  is_archived: boolean('is_archived').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Order items table
export const orderItemsTable = pgTable('order_items', {
  id: serial('id').primaryKey(),
  order_id: integer('order_id').notNull().references(() => ordersTable.id),
  menu_item_id: integer('menu_item_id').notNull().references(() => menuItemsTable.id),
  quantity: integer('quantity').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  restaurants: many(restaurantsTable),
}));

export const restaurantsRelations = relations(restaurantsTable, ({ one, many }) => ({
  owner: one(usersTable, {
    fields: [restaurantsTable.owner_id],
    references: [usersTable.id],
  }),
  tables: many(tablesTable),
  menuItems: many(menuItemsTable),
}));

export const tablesRelations = relations(tablesTable, ({ one, many }) => ({
  restaurant: one(restaurantsTable, {
    fields: [tablesTable.restaurant_id],
    references: [restaurantsTable.id],
  }),
  orders: many(ordersTable),
}));

export const menuItemsRelations = relations(menuItemsTable, ({ one, many }) => ({
  restaurant: one(restaurantsTable, {
    fields: [menuItemsTable.restaurant_id],
    references: [restaurantsTable.id],
  }),
  orderItems: many(orderItemsTable),
}));

export const ordersRelations = relations(ordersTable, ({ one, many }) => ({
  table: one(tablesTable, {
    fields: [ordersTable.table_id],
    references: [tablesTable.id],
  }),
  orderItems: many(orderItemsTable),
}));

export const orderItemsRelations = relations(orderItemsTable, ({ one }) => ({
  order: one(ordersTable, {
    fields: [orderItemsTable.order_id],
    references: [ordersTable.id],
  }),
  menuItem: one(menuItemsTable, {
    fields: [orderItemsTable.menu_item_id],
    references: [menuItemsTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Restaurant = typeof restaurantsTable.$inferSelect;
export type NewRestaurant = typeof restaurantsTable.$inferInsert;

export type Table = typeof tablesTable.$inferSelect;
export type NewTable = typeof tablesTable.$inferInsert;

export type MenuItem = typeof menuItemsTable.$inferSelect;
export type NewMenuItem = typeof menuItemsTable.$inferInsert;

export type Order = typeof ordersTable.$inferSelect;
export type NewOrder = typeof ordersTable.$inferInsert;

export type OrderItem = typeof orderItemsTable.$inferSelect;
export type NewOrderItem = typeof orderItemsTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  restaurants: restaurantsTable,
  tables: tablesTable,
  menuItems: menuItemsTable,
  orders: ordersTable,
  orderItems: orderItemsTable,
};