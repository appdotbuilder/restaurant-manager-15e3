import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Table, Menu, ClipboardList, TrendingUp } from 'lucide-react';
import { TableManagement } from '@/components/TableManagement';
import { MenuManagement } from '@/components/MenuManagement';
import { OrderManagement } from '@/components/OrderManagement';

interface RestaurantDashboardProps {
  restaurantId: number;
  onBack: () => void;
}

export function RestaurantDashboard({ restaurantId, onBack }: RestaurantDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={onBack}>
              <ArrowLeft className="mr-2" size={16} />
              Exit Dashboard
            </Button>
            <div>
              <h1 className="text-xl font-semibold">🏪 Restaurant Dashboard</h1>
              <p className="text-sm text-gray-600">Manage your restaurant operations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <TrendingUp size={16} />
              Overview
            </TabsTrigger>
            <TabsTrigger value="tables" className="flex items-center gap-2">
              <Table size={16} />
              Tables
            </TabsTrigger>
            <TabsTrigger value="menu" className="flex items-center gap-2">
              <Menu size={16} />
              Menu
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ClipboardList size={16} />
              Orders
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setActiveTab('tables')}
                  >
                    <Table size={16} className="mr-2" />
                    Manage Tables
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setActiveTab('menu')}
                  >
                    <Menu size={16} className="mr-2" />
                    Edit Menu
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setActiveTab('orders')}
                  >
                    <ClipboardList size={16} className="mr-2" />
                    View Orders
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Tables</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">📋</div>
                  <p className="text-sm text-gray-600 mt-2">
                    Manage your restaurant tables and generate QR codes
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Menu Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">🍽️</div>
                  <p className="text-sm text-gray-600 mt-2">
                    Add, edit, and organize your restaurant menu
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Live Orders</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">📦</div>
                  <p className="text-sm text-gray-600 mt-2">
                    Track and manage incoming orders in real-time
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Welcome to Your Restaurant Dashboard! 🎉</CardTitle>
                <CardDescription>
                  Here's how to get started with managing your restaurant:
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">1️⃣ Set up Tables</h3>
                    <p className="text-sm text-gray-600">
                      Add your restaurant tables and generate QR codes for customers to scan and access the menu.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">2️⃣ Create Your Menu</h3>
                    <p className="text-sm text-gray-600">
                      Add delicious dishes to your menu with descriptions, prices, and categories.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">3️⃣ Manage Orders</h3>
                    <p className="text-sm text-gray-600">
                      Receive orders from customers and update their status as you prepare and serve meals.
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-900 mb-2">💡 Pro Tip:</h4>
                  <p className="text-sm text-blue-800">
                    QR codes for tables follow the format "table-[number]". For example, table 1 has QR code "table-1".
                    Customers can scan these codes or manually enter them to access your menu!
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tables" className="mt-6">
            <TableManagement restaurantId={restaurantId} />
          </TabsContent>

          <TabsContent value="menu" className="mt-6">
            <MenuManagement restaurantId={restaurantId} />
          </TabsContent>

          <TabsContent value="orders" className="mt-6">
            <OrderManagement restaurantId={restaurantId} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}