import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Clock, User, CheckCircle, XCircle, Archive, RefreshCw } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { OrderWithItems, UpdateOrderStatusInput, CheckoutOrderInput, OrderStatus } from '../../../server/src/schema';

interface OrderManagementProps {
  restaurantId: number;
}

const ORDER_STATUS_CONFIG = {
  preparing: { label: 'Preparing', icon: Clock, color: 'bg-yellow-500', textColor: 'text-yellow-700' },
  served: { label: 'Served', icon: CheckCircle, color: 'bg-green-500', textColor: 'text-green-700' },
  cancelled: { label: 'Cancelled', icon: XCircle, color: 'bg-red-500', textColor: 'text-red-700' },
};

export function OrderManagement({ restaurantId }: OrderManagementProps) {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isUpdating, setIsUpdating] = useState<Record<number, boolean>>({});

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await trpc.getOrders.query({ 
        restaurantId, 
        includeArchived 
      });
      setOrders(result);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setIsLoading(false);
    }
  }, [restaurantId, includeArchived]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusUpdate = async (orderId: number, newStatus: OrderStatus) => {
    setIsUpdating(prev => ({ ...prev, [orderId]: true }));
    try {
      const updateData: UpdateOrderStatusInput = {
        id: orderId,
        status: newStatus,
      };
      
      await trpc.updateOrderStatus.mutate(updateData);
      // Reload the full order data since updateOrderStatus doesn't return full OrderWithItems
      await loadOrders();
    } catch (error) {
      console.error('Failed to update order status:', error);
      alert('Failed to update order status. Please try again.');
    } finally {
      setIsUpdating(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const handleCheckout = async (order: OrderWithItems) => {
    if (!confirm(`Checkout order for table ${order.table_number}? This will clear the table and archive the order.`)) {
      return;
    }

    setIsUpdating(prev => ({ ...prev, [order.id]: true }));
    try {
      const checkoutData: CheckoutOrderInput = {
        order_id: order.id,
        table_id: order.table_id,
      };
      
      await trpc.checkoutOrder.mutate(checkoutData);
      
      // Reload orders to reflect changes
      await loadOrders();
    } catch (error) {
      console.error('Failed to checkout order:', error);
      alert('Failed to checkout order. Please try again.');
    } finally {
      setIsUpdating(prev => ({ ...prev, [order.id]: false }));
    }
  };

  const filteredOrders = statusFilter === 'all' 
    ? orders 
    : orders.filter(order => order.status === statusFilter);

  const getStatusIcon = (status: OrderStatus) => {
    const Icon = ORDER_STATUS_CONFIG[status].icon;
    return <Icon size={16} />;
  };

  const getStatusBadgeVariant = (status: OrderStatus) => {
    switch (status) {
      case 'preparing': return 'default';
      case 'served': return 'secondary';
      case 'cancelled': return 'destructive';
      default: return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-pulse text-2xl mb-2">📦</div>
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Order Management</h2>
          <p className="text-gray-600">Track and manage customer orders</p>
        </div>
        <Button onClick={loadOrders} variant="outline" disabled={isLoading}>
          <RefreshCw className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} size={16} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center flex-wrap">
        <div className="flex items-center gap-2">
          <Label htmlFor="archived-toggle">Include archived:</Label>
          <Switch
            id="archived-toggle"
            checked={includeArchived}
            onCheckedChange={setIncludeArchived}
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="preparing">Preparing</SelectItem>
            <SelectItem value="served">Served</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <div className="text-sm text-gray-600">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">📦</div>
            <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
            <p className="text-gray-600">
              Orders from customers will appear here once they start placing them
            </p>
          </CardContent>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold mb-2">No orders match the filter</h3>
            <p className="text-gray-600">
              Try adjusting your filters to see more orders.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order: OrderWithItems) => (
            <Card key={order.id} className={order.is_archived ? 'bg-gray-50' : ''}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Order #{order.id}
                      {order.is_archived && (
                        <Badge variant="outline">
                          <Archive size={12} className="mr-1" />
                          Archived
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-4 mt-1">
                      <span className="flex items-center gap-1">
                        📍 Table {order.table_number}
                      </span>
                      {order.customer_name && (
                        <span className="flex items-center gap-1">
                          <User size={12} />
                          {order.customer_name}
                        </span>
                      )}
                      <span className="text-xs">
                        {order.created_at.toLocaleString()}
                      </span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadgeVariant(order.status)} className="flex items-center gap-1">
                      {getStatusIcon(order.status)}
                      {ORDER_STATUS_CONFIG[order.status].label}
                    </Badge>
                    <div className="text-right">
                      <div className="text-lg font-bold">${order.total_amount.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Order Items */}
                <div>
                  <h4 className="font-medium mb-2">Order Items:</h4>
                  <div className="space-y-2">
                    {order.items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <div className="flex-1">
                          <span className="font-medium">{item.menu_item_name}</span>
                          <span className="text-gray-500 ml-2">x{item.quantity}</span>
                        </div>
                        <div>${(item.price * item.quantity).toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Actions */}
                {!order.is_archived && (
                  <div className="flex gap-2 flex-wrap">
                    <Select 
                      value={order.status} 
                      onValueChange={(newStatus: OrderStatus) => handleStatusUpdate(order.id, newStatus)}
                      disabled={isUpdating[order.id]}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="preparing">
                          <div className="flex items-center gap-2">
                            <Clock size={12} />
                            Preparing
                          </div>
                        </SelectItem>
                        <SelectItem value="served">
                          <div className="flex items-center gap-2">
                            <CheckCircle size={12} />
                            Served
                          </div>
                        </SelectItem>
                        <SelectItem value="cancelled">
                          <div className="flex items-center gap-2">
                            <XCircle size={12} />
                            Cancelled
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>

                    {order.status === 'served' && (
                      <Button
                        onClick={() => handleCheckout(order)}
                        disabled={isUpdating[order.id]}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {isUpdating[order.id] ? (
                          <>
                            <RefreshCw className="mr-2 animate-spin" size={16} />
                            Checking out...
                          </>
                        ) : (
                          <>
                            <Archive className="mr-2" size={16} />
                            Checkout & Clear Table
                          </>
                        )}
                      </Button>
                    )}

                    {isUpdating[order.id] && order.status !== 'served' && (
                      <div className="flex items-center text-sm text-gray-600">
                        <RefreshCw className="mr-2 animate-spin" size={14} />
                        Updating status...
                      </div>
                    )}
                  </div>
                )}

                {order.is_archived && (
                  <div className="text-sm text-gray-500 italic">
                    This order has been completed and archived.
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}