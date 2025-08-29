import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Plus, Edit, Trash2, ChefHat } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { MenuItem, CreateMenuItemInput, UpdateMenuItemInput } from '../../../server/src/schema';

interface MenuManagementProps {
  restaurantId: number;
}

const CATEGORIES = [
  { value: 'appetizers', label: '🥗 Appetizers', emoji: '🥗' },
  { value: 'mains', label: '🍽️ Main Courses', emoji: '🍽️' },
  { value: 'desserts', label: '🍰 Desserts', emoji: '🍰' },
  { value: 'beverages', label: '🥤 Beverages', emoji: '🥤' },
  { value: 'sides', label: '🍟 Sides', emoji: '🍟' },
  { value: 'salads', label: '🥬 Salads', emoji: '🥬' },
];

export function MenuManagement({ restaurantId }: MenuManagementProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    price: number;
    category: string;
    is_available: boolean;
  }>({
    name: '',
    description: '',
    price: 0,
    category: '',
    is_available: true,
  });

  const loadMenuItems = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await trpc.getMenuItems.query({ restaurantId });
      setMenuItems(result);
    } catch (error) {
      console.error('Failed to load menu items:', error);
    } finally {
      setIsLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadMenuItems();
  }, [loadMenuItems]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      category: '',
      is_available: true,
    });
  };

  const handleCreateMenuItem = async () => {
    if (!formData.name.trim() || !formData.category || formData.price <= 0) return;

    setIsSubmitting(true);
    try {
      const newItemData: CreateMenuItemInput = {
        restaurant_id: restaurantId,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price: formData.price,
        category: formData.category,
        is_available: formData.is_available,
      };
      
      const newItem = await trpc.createMenuItem.mutate(newItemData);
      setMenuItems((prev: MenuItem[]) => [...prev, newItem]);
      
      resetForm();
      setShowCreateDialog(false);
    } catch (error) {
      console.error('Failed to create menu item:', error);
      alert('Failed to create menu item. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMenuItem = async () => {
    if (!editingItem || !formData.name.trim() || formData.price <= 0) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateMenuItemInput = {
        id: editingItem.id,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price: formData.price,
        category: formData.category,
        is_available: formData.is_available,
      };
      
      const updatedItem = await trpc.updateMenuItem.mutate(updateData);
      setMenuItems((prev: MenuItem[]) =>
        prev.map(item => item.id === updatedItem.id ? updatedItem : item)
      );
      
      resetForm();
      setEditingItem(null);
      setShowEditDialog(false);
    } catch (error) {
      console.error('Failed to update menu item:', error);
      alert('Failed to update menu item. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMenuItem = async (itemId: number) => {
    if (!confirm('Are you sure you want to delete this menu item? This action cannot be undone.')) {
      return;
    }

    try {
      await trpc.deleteMenuItem.mutate({ id: itemId });
      setMenuItems((prev: MenuItem[]) => prev.filter(item => item.id !== itemId));
    } catch (error) {
      console.error('Failed to delete menu item:', error);
      alert('Failed to delete menu item. Please try again.');
    }
  };

  const openEditDialog = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category,
      is_available: item.is_available,
    });
    setShowEditDialog(true);
  };

  const getCategoryEmoji = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category);
    return cat?.emoji || '🍴';
  };

  const filteredMenuItems = categoryFilter === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === categoryFilter);

  // Group items by category
  const itemsByCategory = filteredMenuItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-pulse text-2xl mb-2">🍽️</div>
          <p>Loading menu items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Menu Management</h2>
          <p className="text-gray-600">Manage your restaurant menu items</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600">
              <Plus className="mr-2" size={16} />
              Add Menu Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Menu Item</DialogTitle>
              <DialogDescription>
                Create a new dish for your restaurant menu.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Item Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Grilled Chicken Sandwich"
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: typeof formData) => ({ ...prev, name: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Delicious grilled chicken with fresh lettuce..."
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: typeof formData) => ({ ...prev, description: e.target.value }))
                  }
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="price">Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formData.price || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: typeof formData) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Select 
                  value={formData.category || ''} 
                  onValueChange={(value: string) => 
                    setFormData((prev: typeof formData) => ({ ...prev, category: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_available"
                  checked={formData.is_available}
                  onCheckedChange={(checked: boolean) =>
                    setFormData((prev: typeof formData) => ({ ...prev, is_available: checked }))
                  }
                />
                <Label htmlFor="is_available">Available to customers</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateMenuItem} 
                disabled={isSubmitting || !formData.name.trim() || !formData.category || formData.price <= 0}
                className="bg-orange-500 hover:bg-orange-600"
              >
                {isSubmitting ? 'Creating...' : 'Create Item'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant={categoryFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setCategoryFilter('all')}
        >
          All Categories
        </Button>
        {CATEGORIES.map(cat => (
          <Button
            key={cat.value}
            variant={categoryFilter === cat.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategoryFilter(cat.value)}
          >
            {cat.emoji} {cat.label.split(' ')[1]}
          </Button>
        ))}
      </div>

      {menuItems.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">🍽️</div>
            <h3 className="text-lg font-semibold mb-2">No menu items yet</h3>
            <p className="text-gray-600 mb-4">
              Create your first menu item to start building your restaurant menu
            </p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Plus className="mr-2" size={16} />
              Add Your First Item
            </Button>
          </CardContent>
        </Card>
      ) : filteredMenuItems.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold mb-2">No items in this category</h3>
            <p className="text-gray-600">
              Try selecting a different category or add a new item.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(itemsByCategory).map(([category, items]) => (
            <div key={category}>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                {getCategoryEmoji(category)}
                {category.charAt(0).toUpperCase() + category.slice(1)}
                <Badge variant="secondary">{items.length}</Badge>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((item: MenuItem) => (
                  <Card key={item.id} className={!item.is_available ? 'opacity-75' : ''}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{item.name}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xl font-bold text-green-600">
                              ${item.price.toFixed(2)}
                            </span>
                            <Badge variant={item.is_available ? 'secondary' : 'destructive'}>
                              {item.is_available ? 'Available' : 'Unavailable'}
                            </Badge>
                          </div>
                        </div>
                        <ChefHat size={16} className="text-gray-400 mt-1" />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {item.description && (
                        <p className="text-sm text-gray-600">{item.description}</p>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(item)}
                          className="flex-1"
                        >
                          <Edit size={12} className="mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteMenuItem(item.id)}
                          className="flex-1 text-red-600 hover:text-red-700"
                        >
                          <Trash2 size={12} className="mr-1" />
                          Delete
                        </Button>
                      </div>

                      <div className="text-xs text-gray-500">
                        Created: {item.created_at.toLocaleDateString()}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Menu Item</DialogTitle>
            <DialogDescription>
              Update menu item details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit_name">Item Name</Label>
              <Input
                id="edit_name"
                placeholder="e.g., Grilled Chicken Sandwich"
                value={formData.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: typeof formData) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor="edit_description">Description (Optional)</Label>
              <Textarea
                id="edit_description"
                placeholder="Delicious grilled chicken with fresh lettuce..."
                value={formData.description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setFormData((prev: typeof formData) => ({ ...prev, description: e.target.value }))
                }
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="edit_price">Price ($)</Label>
              <Input
                id="edit_price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.price || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: typeof formData) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                }
              />
            </div>
            <div>
              <Label htmlFor="edit_category">Category</Label>
              <Select 
                value={formData.category || ''} 
                onValueChange={(value: string) => 
                  setFormData((prev: typeof formData) => ({ ...prev, category: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit_is_available"
                checked={formData.is_available}
                onCheckedChange={(checked: boolean) =>
                  setFormData((prev: typeof formData) => ({ ...prev, is_available: checked }))
                }
              />
              <Label htmlFor="edit_is_available">Available to customers</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditMenuItem} 
              disabled={isSubmitting || !formData.name.trim() || formData.price <= 0}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {isSubmitting ? 'Updating...' : 'Update Item'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}