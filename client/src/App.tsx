import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QrCode, Store, Users } from 'lucide-react';
import { CustomerInterface } from '@/components/CustomerInterface';
import { RestaurantDashboard } from '@/components/RestaurantDashboard';

// Demo restaurant ID for the application
const DEMO_RESTAURANT_ID = 1;

function App() {
  const [mode, setMode] = useState<'selection' | 'customer' | 'owner'>('selection');
  const [tableId, setTableId] = useState<number | null>(null);
  const [qrInput, setQrInput] = useState('');

  // QR code scanning functionality
  const handleQRScan = () => {
    // Parse table ID from QR input (expecting format like "table-1", "table-2", etc.)
    const match = qrInput.match(/table-(\d+)/);
    if (match) {
      const id = parseInt(match[1]);
      setTableId(id);
      setMode('customer');
    } else {
      alert('Invalid QR code format. Please use format: table-[number]');
    }
  };

  const resetToSelection = () => {
    setMode('selection');
    setTableId(null);
    setQrInput('');
  };

  if (mode === 'customer' && tableId) {
    return <CustomerInterface tableId={tableId} onBack={resetToSelection} />;
  }

  if (mode === 'owner') {
    return <RestaurantDashboard restaurantId={DEMO_RESTAURANT_ID} onBack={resetToSelection} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 text-2xl">
            🍽️ RestaurantApp
          </CardTitle>
          <CardDescription>
            Choose your role to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="customer" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="customer" className="flex items-center gap-2">
                <QrCode size={16} />
                Customer
              </TabsTrigger>
              <TabsTrigger value="owner" className="flex items-center gap-2">
                <Store size={16} />
                Owner
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="customer" className="space-y-4 mt-6">
              <div className="text-center">
                <QrCode size={48} className="mx-auto text-orange-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Scan Table QR Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Scan the QR code at your table to view the menu and place orders
                </p>
              </div>
              
              <div className="space-y-2">
                <Input
                  placeholder="Enter QR code (e.g., table-1)"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="text-center"
                />
                <Button 
                  onClick={handleQRScan} 
                  className="w-full bg-orange-500 hover:bg-orange-600"
                  disabled={!qrInput.trim()}
                >
                  Access Menu
                </Button>
              </div>
              
              <div className="text-xs text-center text-gray-500 mt-4">
                💡 Demo: Try "table-1", "table-2", or "table-3"
              </div>
            </TabsContent>
            
            <TabsContent value="owner" className="space-y-4 mt-6">
              <div className="text-center">
                <Store size={48} className="mx-auto text-orange-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Restaurant Dashboard</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Manage your tables, menu, and orders
                </p>
              </div>
              
              <Button 
                onClick={() => setMode('owner')} 
                className="w-full bg-orange-500 hover:bg-orange-600"
              >
                <Users size={16} className="mr-2" />
                Open Dashboard
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default App;