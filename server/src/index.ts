import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import { 
  createTableInputSchema,
  updateTableInputSchema,
  createMenuItemInputSchema,
  updateMenuItemInputSchema,
  getMenuByTableInputSchema,
  createOrderInputSchema,
  updateOrderStatusInputSchema,
  checkoutOrderInputSchema,
} from './schema';

// Import handlers
import { createTable } from './handlers/create_table';
import { updateTable } from './handlers/update_table';
import { deleteTable } from './handlers/delete_table';
import { getTables } from './handlers/get_tables';
import { createMenuItem } from './handlers/create_menu_item';
import { updateMenuItem } from './handlers/update_menu_item';
import { deleteMenuItem } from './handlers/delete_menu_item';
import { getMenuItems } from './handlers/get_menu_items';
import { getMenuByTable } from './handlers/get_menu_by_table';
import { createOrder } from './handlers/create_order';
import { updateOrderStatus } from './handlers/update_order_status';
import { getOrders } from './handlers/get_orders';
import { getOrderById } from './handlers/get_order_by_id';
import { checkoutOrder } from './handlers/checkout_order';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Table Management Routes
  createTable: publicProcedure
    .input(createTableInputSchema)
    .mutation(({ input }) => createTable(input)),

  updateTable: publicProcedure
    .input(updateTableInputSchema)
    .mutation(({ input }) => updateTable(input)),

  deleteTable: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteTable(input.id)),

  getTables: publicProcedure
    .input(z.object({ restaurantId: z.number() }))
    .query(({ input }) => getTables(input.restaurantId)),

  // Menu Management Routes
  createMenuItem: publicProcedure
    .input(createMenuItemInputSchema)
    .mutation(({ input }) => createMenuItem(input)),

  updateMenuItem: publicProcedure
    .input(updateMenuItemInputSchema)
    .mutation(({ input }) => updateMenuItem(input)),

  deleteMenuItem: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteMenuItem(input.id)),

  getMenuItems: publicProcedure
    .input(z.object({ restaurantId: z.number() }))
    .query(({ input }) => getMenuItems(input.restaurantId)),

  // Customer-facing Routes
  getMenuByTable: publicProcedure
    .input(getMenuByTableInputSchema)
    .query(({ input }) => getMenuByTable(input)),

  // Order Management Routes
  createOrder: publicProcedure
    .input(createOrderInputSchema)
    .mutation(({ input }) => createOrder(input)),

  updateOrderStatus: publicProcedure
    .input(updateOrderStatusInputSchema)
    .mutation(({ input }) => updateOrderStatus(input)),

  getOrders: publicProcedure
    .input(z.object({ 
      restaurantId: z.number(),
      includeArchived: z.boolean().optional().default(false),
    }))
    .query(({ input }) => getOrders(input.restaurantId, input.includeArchived)),

  getOrderById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getOrderById(input.id)),

  checkoutOrder: publicProcedure
    .input(checkoutOrderInputSchema)
    .mutation(({ input }) => checkoutOrder(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();