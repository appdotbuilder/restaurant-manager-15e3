import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Plus, Edit, Trash2, Copy } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Table, CreateTableInput, UpdateTableInput } from '../../../server/src/schema';

interface TableManagementProps {
  restaurantId: number;
}

export function TableManagement({ restaurantId }: TableManagementProps) {
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  
  const [formData, setFormData] = useState<{
    table_number: string;
    is_occupied?: boolean;
  }>({
    table_number: '',
  });

  const loadTables = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await trpc.getTables.query({ restaurantId });
      setTables(result);
    } catch (error) {
      console.error('Failed to load tables:', error);
    } finally {
      setIsLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const handleCreateTable = async () => {
    if (!formData.table_number.trim()) return;

    setIsSubmitting(true);
    try {
      const newTableData: CreateTableInput = {
        table_number: formData.table_number.trim(),
        restaurant_id: restaurantId,
      };
      
      const newTable = await trpc.createTable.mutate(newTableData);
      setTables((prev: Table[]) => [...prev, newTable]);
      
      // Reset form
      setFormData({ table_number: '' });
      setShowCreateDialog(false);
    } catch (error) {
      console.error('Failed to create table:', error);
      alert('Failed to create table. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditTable = async () => {
    if (!editingTable || !formData.table_number.trim()) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateTableInput = {
        id: editingTable.id,
        table_number: formData.table_number.trim(),
        is_occupied: formData.is_occupied,
      };
      
      const updatedTable = await trpc.updateTable.mutate(updateData);
      setTables((prev: Table[]) =>
        prev.map(table => table.id === updatedTable.id ? updatedTable : table)
      );
      
      // Reset form
      setFormData({ table_number: '' });
      setEditingTable(null);
      setShowEditDialog(false);
    } catch (error) {
      console.error('Failed to update table:', error);
      alert('Failed to update table. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTable = async (tableId: number) => {
    if (!confirm('Are you sure you want to delete this table? This action cannot be undone.')) {
      return;
    }

    try {
      await trpc.deleteTable.mutate({ id: tableId });
      setTables((prev: Table[]) => prev.filter(table => table.id !== tableId));
    } catch (error) {
      console.error('Failed to delete table:', error);
      alert('Failed to delete table. Please try again.');
    }
  };

  const openEditDialog = (table: Table) => {
    setEditingTable(table);
    setFormData({
      table_number: table.table_number,
      is_occupied: table.is_occupied,
    });
    setShowEditDialog(true);
  };

  const copyQRCode = (table: Table) => {
    const qrCode = `table-${table.id}`;
    navigator.clipboard.writeText(qrCode).then(() => {
      alert(`QR code "${qrCode}" copied to clipboard!`);
    }).catch(() => {
      alert(`QR code for this table is: ${qrCode}`);
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-pulse text-2xl mb-2">📋</div>
          <p>Loading tables...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Table Management</h2>
          <p className="text-gray-600">Manage your restaurant tables and QR codes</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600">
              <Plus className="mr-2" size={16} />
              Add Table
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Table</DialogTitle>
              <DialogDescription>
                Create a new table for your restaurant. A QR code will be generated automatically.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="table_number">Table Number/Name</Label>
                <Input
                  id="table_number"
                  placeholder="e.g., Table 1, A1, Patio 3"
                  value={formData.table_number}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: typeof formData) => ({ ...prev, table_number: e.target.value }))
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateTable} 
                disabled={isSubmitting || !formData.table_number.trim()}
                className="bg-orange-500 hover:bg-orange-600"
              >
                {isSubmitting ? 'Creating...' : 'Create Table'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {tables.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">📋</div>
            <h3 className="text-lg font-semibold mb-2">No tables yet</h3>
            <p className="text-gray-600 mb-4">
              Create your first table to start accepting customer orders
            </p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Plus className="mr-2" size={16} />
              Add Your First Table
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tables.map((table: Table) => (
            <Card key={table.id}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{table.table_number}</CardTitle>
                    <CardDescription>Table ID: {table.id}</CardDescription>
                  </div>
                  <Badge variant={table.is_occupied ? 'destructive' : 'secondary'}>
                    {table.is_occupied ? 'Occupied' : 'Available'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">QR Code:</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyQRCode(table)}
                    >
                      <Copy size={12} className="mr-1" />
                      Copy
                    </Button>
                  </div>
                  <code className="text-sm bg-white px-2 py-1 rounded">
                    table-{table.id}
                  </code>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(table)}
                    className="flex-1"
                  >
                    <Edit size={12} className="mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteTable(table.id)}
                    className="flex-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 size={12} className="mr-1" />
                    Delete
                  </Button>
                </div>

                <div className="text-xs text-gray-500">
                  Created: {table.created_at.toLocaleDateString()}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Table</DialogTitle>
            <DialogDescription>
              Update table information and status.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit_table_number">Table Number/Name</Label>
              <Input
                id="edit_table_number"
                placeholder="e.g., Table 1, A1, Patio 3"
                value={formData.table_number}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: typeof formData) => ({ ...prev, table_number: e.target.value }))
                }
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_occupied"
                checked={formData.is_occupied || false}
                onCheckedChange={(checked: boolean) =>
                  setFormData((prev: typeof formData) => ({ ...prev, is_occupied: checked }))
                }
              />
              <Label htmlFor="is_occupied">Table is occupied</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditTable} 
              disabled={isSubmitting || !formData.table_number.trim()}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {isSubmitting ? 'Updating...' : 'Update Table'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}