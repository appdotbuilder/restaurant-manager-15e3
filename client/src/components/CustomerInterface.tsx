import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Plus, Minus, ShoppingCart } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { MenuWithTable, MenuItem, CreateOrderInput } from '../../../server/src/schema';

interface CustomerInterfaceProps {
  tableId: number;
  onBack: () => void;
}

interface CartItem {
  menu_item_id: number;
  name: string;
  price: number;
  quantity: number;
}

export function CustomerInterface({ tableId, onBack }: CustomerInterfaceProps) {
  const [menuData, setMenuData] = useState<MenuWithTable | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCart, setShowCart] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await trpc.getMenuByTable.query({ table_id: tableId });
      setMenuData(data);
      setError(null);
    } catch (err) {
      setError('Failed to load menu. Please try again.');
      console.error('Failed to load menu:', err);
    } finally {
      setIsLoading(false);
    }
  }, [tableId]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const addToCart = (menuItem: MenuItem) => {
    setCart((prev: CartItem[]) => {
      const existing = prev.find(item => item.menu_item_id === menuItem.id);
      if (existing) {
        return prev.map(item =>
          item.menu_item_id === menuItem.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prev, {
          menu_item_id: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1
        }];
      }
    });
  };

  const updateCartQuantity = (menuItemId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCart((prev: CartItem[]) => prev.filter(item => item.menu_item_id !== menuItemId));
    } else {
      setCart((prev: CartItem[]) =>
        prev.map(item =>
          item.menu_item_id === menuItemId
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    }
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const submitOrder = async () => {
    if (cart.length === 0) return;

    setIsSubmitting(true);
    try {
      const orderData: CreateOrderInput = {
        table_id: tableId,
        customer_name: customerName || null,
        items: cart.map(item => ({
          menu_item_id: item.menu_item_id,
          quantity: item.quantity
        }))
      };

      await trpc.createOrder.mutate(orderData);
      
      // Clear cart and show success
      setCart([]);
      setCustomerName('');
      setShowCart(false);
      alert('🎉 Order placed successfully! Your food will be prepared shortly.');
    } catch (err) {
      alert('Failed to place order. Please try again.');
      console.error('Failed to create order:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-2xl mb-2">🍽️</div>
          <p>Loading menu...</p>
        </div>
      </div>
    );
  }

  if (error || !menuData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="text-4xl mb-4">😕</div>
            <h3 className="text-lg font-semibold mb-2">Oops!</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={onBack} variant="outline">
              <ArrowLeft className="mr-2" size={16} />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Group menu items by category
  const menuByCategory = menuData.menu_items.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  if (showCart) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="sticky top-0 bg-white shadow-sm p-4 z-10">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            <Button variant="ghost" onClick={() => setShowCart(false)}>
              <ArrowLeft className="mr-2" size={16} />
              Back to Menu
            </Button>
            <h1 className="text-lg font-semibold">🛒 Your Order</h1>
            <div></div>
          </div>
        </div>

        <div className="p-4 max-w-2xl mx-auto pb-24">
          <Card>
            <CardHeader>
              <CardTitle>Table {menuData.table.table_number}</CardTitle>
              <CardDescription>Review your order before placing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Input
                  placeholder="Your name (optional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <Separator />

              {cart.length === 0 ? (
                <p className="text-center text-gray-500 py-8">Your cart is empty</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item: CartItem) => (
                    <div key={item.menu_item_id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{item.name}</h4>
                        <p className="text-sm text-gray-600">${item.price.toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCartQuantity(item.menu_item_id, item.quantity - 1)}
                        >
                          <Minus size={12} />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCartQuantity(item.menu_item_id, item.quantity + 1)}
                        >
                          <Plus size={12} />
                        </Button>
                      </div>
                      <div className="text-right min-w-[60px]">
                        <span className="font-medium">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}

                  <Separator />

                  <div className="flex justify-between items-center text-lg font-semibold">
                    <span>Total</span>
                    <span>${getTotalAmount().toFixed(2)}</span>
                  </div>
                </div>
              )}

              <Button
                onClick={submitOrder}
                disabled={cart.length === 0 || isSubmitting}
                className="w-full bg-green-600 hover:bg-green-700"
                size="lg"
              >
                {isSubmitting ? 'Placing Order...' : `Place Order - $${getTotalAmount().toFixed(2)}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 bg-white shadow-sm p-4 z-10">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="mr-2" size={16} />
            Exit
          </Button>
          <div className="text-center">
            <h1 className="font-semibold">Table {menuData.table.table_number}</h1>
            <p className="text-sm text-gray-600">Our Menu</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setShowCart(true)}
            className="relative"
            disabled={cart.length === 0}
          >
            <ShoppingCart size={16} />
            {cart.length > 0 && (
              <Badge className="absolute -top-2 -right-2 px-1 min-w-[20px] h-5 text-xs">
                {getTotalItems()}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Menu */}
      <div className="p-4 max-w-2xl mx-auto pb-24">
        {Object.entries(menuByCategory).map(([category, items]) => (
          <div key={category} className="mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              {category === 'appetizers' && '🥗'}
              {category === 'mains' && '🍽️'}
              {category === 'desserts' && '🍰'}
              {category === 'beverages' && '🥤'}
              {!['appetizers', 'mains', 'desserts', 'beverages'].includes(category) && '🍴'}
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </h2>
            <div className="space-y-3">
              {items.map((item: MenuItem) => (
                <Card key={item.id} className={!item.is_available ? 'opacity-50' : ''}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{item.name}</h3>
                          {!item.is_available && (
                            <Badge variant="secondary" className="text-xs">
                              Unavailable
                            </Badge>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                        )}
                        <p className="text-lg font-semibold text-green-600">
                          ${item.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="ml-4">
                        <Button
                          onClick={() => addToCart(item)}
                          disabled={!item.is_available}
                          size="sm"
                          className="bg-orange-500 hover:bg-orange-600"
                        >
                          <Plus size={16} className="mr-1" />
                          Add
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Fixed bottom cart summary */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 shadow-lg">
          <div className="max-w-2xl mx-auto">
            <Button
              onClick={() => setShowCart(true)}
              className="w-full bg-green-600 hover:bg-green-700"
              size="lg"
            >
              View Cart ({getTotalItems()} items) - ${getTotalAmount().toFixed(2)}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}