import { useEffect, useMemo, useState } from 'react';
import api from '../api';

interface Product {
  id: string;
  name: string;
  barcode: string;
  categoryId?: string;
  pricingType?: 'UNIT' | 'WEIGHT';
  unit?: string;
  costPrice?: number;
  sellingPrice: number;
  discountType?: 'NONE' | 'PERCENTAGE' | 'FIXED';
  discountValue?: number;
  discountAmount?: number;
  finalPrice?: number;
  stockQuantity: number;
  minimumStockLevel?: number;
  supplierId?: string;
  supplierName?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  imageUrl?: string;
}

interface Category {
  id: string;
  name: string;
}

interface Supplier {
  id: string;
  name: string;
}

interface ProductFormState {
  name: string;
  barcode: string;
  categoryId: string;
  supplierId: string;
  pricingType: 'UNIT' | 'WEIGHT';
  unit: string;
  costPrice: number;
  sellingPrice: number;
  discountType: 'NONE' | 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  stockQuantity: number;
  minimumStockLevel: number;
  status: 'ACTIVE' | 'INACTIVE';
  imageUrl: string;
}

const createDefaultForm = (categoryId = '', supplierId = ''): ProductFormState => ({
  name: '',
  barcode: '',
  categoryId,
  supplierId,
  pricingType: 'UNIT',
  unit: 'Piece',
  costPrice: 0,
  sellingPrice: 0,
  discountType: 'NONE',
  discountValue: 0,
  stockQuantity: 0,
  minimumStockLevel: 0,
  status: 'ACTIVE',
  imageUrl: ''
});

const formatQuantity = (value: number, unit?: string) => {
  if (unit && ['Kg', 'Gram', 'Litre', 'ml'].includes(unit)) {
    return `${Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')} ${unit}`;
  }

  if (Number.isInteger(value)) {
    return `${value}`;
  }

  return `${Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}`;
};

const formatPrice = (value: number) => `Rs ${Number(value || 0).toFixed(2)}`;

export function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newProduct, setNewProduct] = useState<ProductFormState>(createDefaultForm());

  const defaultCategoryId = useMemo(() => categories[0]?.id || '', [categories]);
  const defaultSupplierId = useMemo(() => suppliers[0]?.id || '', [suppliers]);

  const fetchData = async () => {
    try {
      const [prodRes, catRes, supplierRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/suppliers')
      ]);
      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
      setSuppliers(supplierRes.data || []);
      setNewProduct(prev => ({
        ...prev,
        categoryId: prev.categoryId || catRes.data?.[0]?.id || '',
        supplierId: prev.supplierId || supplierRes.data?.[0]?.id || ''
      }));
    } catch (error) {
      console.error('Error fetching inventory data', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!showAddProduct && !editingProduct) {
      setNewProduct(prev => ({
        ...prev,
        categoryId: prev.categoryId || defaultCategoryId,
        supplierId: prev.supplierId || defaultSupplierId
      }));
    }
  }, [defaultCategoryId, defaultSupplierId, editingProduct, showAddProduct]);

  const normalizeForm = (form: ProductFormState) => {
    const pricingType = form.pricingType === 'WEIGHT' ? 'WEIGHT' : 'UNIT';
    const unit = pricingType === 'UNIT' ? 'Piece' : (form.unit || 'Kg');
    const discountType = form.discountType || 'NONE';
    const discountValue = Number(form.discountValue || 0);

    return {
      ...form,
      pricingType,
      unit,
      discountType,
      discountValue,
      name: form.name.trim(),
      barcode: form.barcode.trim(),
      categoryId: form.categoryId || defaultCategoryId,
      supplierId: form.supplierId || defaultSupplierId,
      costPrice: Number(form.costPrice || 0),
      sellingPrice: Number(form.sellingPrice || 0),
      stockQuantity: Number(form.stockQuantity || 0),
      minimumStockLevel: Number(form.minimumStockLevel || 0),
      status: form.status || 'ACTIVE',
      imageUrl: form.imageUrl.trim()
    };
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = normalizeForm(newProduct);

    if (!payload.name || !payload.barcode) {
      alert('Please complete the required product details.');
      return;
    }

    if (payload.costPrice < 0 || payload.sellingPrice < 0 || payload.stockQuantity < 0 || payload.discountValue < 0) {
      alert('Prices, stock, and discount values cannot be negative.');
      return;
    }
    if (payload.discountType === 'PERCENTAGE' && payload.discountValue > 100) {
      alert('Percentage discount cannot exceed 100%.');
      return;
    }
    if (payload.discountType === 'FIXED' && payload.discountValue > payload.sellingPrice) {
      alert('Fixed discount cannot exceed selling price.');
      return;
    }

    if (payload.pricingType === 'UNIT' && !Number.isInteger(payload.stockQuantity)) {
      alert('Unit products must use whole-number stock quantities.');
      return;
    }

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
        setEditingProduct(null);
      } else {
        await api.post('/products', payload);
      }
      setShowAddProduct(false);
      setNewProduct(createDefaultForm(defaultCategoryId, defaultSupplierId));
      fetchData();
    } catch (error: any) {
      console.error('Error saving product', error);
      alert(error?.response?.data || 'Failed to save product. Please verify all fields.');
    }
  };

  const handleEditClick = (p: Product) => {
    setEditingProduct(p);
    setNewProduct({
      name: p.name || '',
      barcode: p.barcode || '',
      categoryId: p.categoryId || defaultCategoryId,
      supplierId: p.supplierId || defaultSupplierId,
      pricingType: p.pricingType || 'UNIT',
      unit: p.unit || 'Piece',
      costPrice: p.costPrice || 0,
      sellingPrice: p.sellingPrice || 0,
      discountType: p.discountType || 'NONE',
      discountValue: p.discountValue || 0,
      stockQuantity: p.stockQuantity || 0,
      minimumStockLevel: p.minimumStockLevel || 0,
      status: p.status || 'ACTIVE',
      imageUrl: p.imageUrl || ''
    });
    setShowAddProduct(true);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/categories', { name: newCategoryName });
      setCategories([...categories, res.data]);
      setNewProduct(prev => ({ ...prev, categoryId: res.data.id }));
      setNewCategoryName('');
      setShowAddCategory(false);
    } catch (error) {
      console.error('Error adding category', error);
      alert('Failed to add category.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting product', error);
      }
    }
  };

  const getCategoryName = (categoryId?: string) => categories.find(c => c.id === categoryId)?.name || 'General';
  const getSupplierName = (supplierId?: string, supplierName?: string) => supplierName || suppliers.find(s => s.id === supplierId)?.name || 'N/A';

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">Inventory & Product Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage packaged and weight-based supermarket products from one place.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn btn-success" onClick={() => setShowAddCategory(!showAddCategory)}>
            {showAddCategory ? 'Cancel Category' : 'Add Category'}
          </button>
          <button className="btn btn-primary" onClick={() => { setEditingProduct(null); setNewProduct(createDefaultForm(defaultCategoryId, defaultSupplierId)); setShowAddProduct(!showAddProduct); }}>
            {showAddProduct ? 'Cancel' : 'Add Product'}
          </button>
        </div>
      </div>

      {showAddCategory && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>Add New Category</h3>
          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '1rem', marginTop: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0, minWidth: '240px' }}>
              <label className="form-label">Category Name</label>
              <input type="text" className="form-control" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Save Category</button>
          </form>
        </div>
      )}

      {showAddProduct && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
          <form onSubmit={handleAddProduct} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Product Name</label>
              <input type="text" className="form-control" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Barcode</label>
              <input type="text" className="form-control" value={newProduct.barcode} onChange={e => setNewProduct({...newProduct, barcode: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={newProduct.categoryId} onChange={e => setNewProduct({...newProduct, categoryId: e.target.value})} required>
                <option value="">Select Category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Supplier</label>
              <select className="form-control" value={newProduct.supplierId} onChange={e => setNewProduct({...newProduct, supplierId: e.target.value})}>
                <option value="">Select Supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Pricing Type</label>
              <select className="form-control" value={newProduct.pricingType} onChange={e => setNewProduct({
                ...newProduct,
                pricingType: e.target.value as 'UNIT' | 'WEIGHT',
                unit: e.target.value === 'WEIGHT' ? 'Kg' : 'Piece'
              })} required>
                <option value="UNIT">Unit</option>
                <option value="WEIGHT">Weight</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Unit</label>
              <select className="form-control" value={newProduct.unit} onChange={e => setNewProduct({...newProduct, unit: e.target.value})}>
                {newProduct.pricingType === 'UNIT' ? (
                  <option value="Piece">Piece</option>
                ) : (
                  <>
                    <option value="Kg">Kg</option>
                    <option value="Gram">Gram</option>
                    <option value="Litre">Litre</option>
                    <option value="ml">ml</option>
                  </>
                )}
              </select>
              <small style={{ color: 'var(--text-muted)' }}>
                {newProduct.pricingType === 'UNIT' ? 'Unit products default to Piece.' : 'Weight products sell by Kg or Gram.'}
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Cost Price (Rs)</label>
              <input type="number" step="0.01" min="0" className="form-control" value={newProduct.costPrice} onChange={e => setNewProduct({...newProduct, costPrice: Number(e.target.value)})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Selling Price (Rs)</label>
              <input type="number" step="0.01" min="0" className="form-control" value={newProduct.sellingPrice} onChange={e => setNewProduct({...newProduct, sellingPrice: Number(e.target.value)})} required />
              <small style={{ color: 'var(--text-muted)' }}>
                {newProduct.pricingType === 'WEIGHT' ? `Price per ${newProduct.unit}` : 'Price per item.'}
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Discount Type</label>
              <select className="form-control" value={newProduct.discountType} onChange={e => setNewProduct({...newProduct, discountType: e.target.value as 'NONE' | 'PERCENTAGE' | 'FIXED'})}>
                <option value="NONE">None</option>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (Rs)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Discount Value {newProduct.discountType === 'PERCENTAGE' ? '(%)' : newProduct.discountType === 'FIXED' ? '(Rs)' : ''}</label>
              <input type="number" step="0.01" min="0" className="form-control" value={newProduct.discountValue} onChange={e => setNewProduct({...newProduct, discountValue: Number(e.target.value)})} disabled={newProduct.discountType === 'NONE'} />
              <small style={{ color: 'var(--text-muted)' }}>
                {newProduct.discountType === 'PERCENTAGE'
                  ? 'Enter percentage discount up to 100%.'
                  : newProduct.discountType === 'FIXED'
                    ? 'Enter fixed amount discount not exceeding selling price.'
                    : 'No discount will be applied.'}
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Stock Quantity</label>
              <input
                type="number"
                step={newProduct.pricingType === 'UNIT' ? '1' : '0.001'}
                min="0"
                className="form-control"
                value={newProduct.stockQuantity}
                onChange={e => setNewProduct({...newProduct, stockQuantity: Number(e.target.value)})}
                required
              />
              <small style={{ color: 'var(--text-muted)' }}>
                {newProduct.pricingType === 'UNIT' ? 'Whole numbers only for unit products.' : `Decimal stock supported for ${newProduct.unit}.`}
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Minimum Stock Alert</label>
              <input type="number" min="0" className="form-control" value={newProduct.minimumStockLevel} onChange={e => setNewProduct({...newProduct, minimumStockLevel: Number(e.target.value)})} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={newProduct.status} onChange={e => setNewProduct({...newProduct, status: e.target.value as 'ACTIVE' | 'INACTIVE'})}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Product Image URL (Optional)</label>
              <input type="url" className="form-control" placeholder="https://..." value={newProduct.imageUrl} onChange={e => setNewProduct({...newProduct, imageUrl: e.target.value})} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {editingProduct ? 'Update Product' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Barcode</th>
              <th>Name</th>
              <th>Category</th>
              <th>Supplier</th>
              <th>Type</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No products found in inventory.
                </td>
              </tr>
            ) : (
              products.map(p => (
                <tr key={p.id}>
                  <td>
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border)' }} />
                    ) : (
                      <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'var(--bg-secondary)' }} />
                    )}
                  </td>
                  <td>{p.barcode}</td>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{getCategoryName(p.categoryId)}</td>
                  <td>{getSupplierName(p.supplierId, p.supplierName)}</td>
                  <td>{p.pricingType === 'WEIGHT' ? `${p.unit || 'Kg'} product` : 'Unit product'}</td>
                  <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                    {p.discountAmount && p.discountAmount > 0 ? (
                      <div style={{ display: 'grid', gap: '0.2rem' }}>
                        <span style={{ textDecoration: 'line-through', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {p.pricingType === 'WEIGHT'
                            ? `${formatPrice(p.sellingPrice)} / ${p.unit || 'Kg'}`
                            : `${formatPrice(p.sellingPrice)} each`}
                        </span>
                        <span style={{ fontWeight: 700 }}>
                          {p.pricingType === 'WEIGHT'
                            ? `${formatPrice(p.finalPrice || (p.sellingPrice - (p.discountAmount || 0)))} / ${p.unit || 'Kg'}`
                            : `${formatPrice(p.finalPrice || (p.sellingPrice - (p.discountAmount || 0)))} each`}
                        </span>
                      </div>
                    ) : (
                      <span>
                        {p.pricingType === 'WEIGHT'
                          ? `${formatPrice(p.sellingPrice)} / ${p.unit || 'Kg'}`
                          : `${formatPrice(p.sellingPrice)} each`}
                      </span>
                    )}
                    {p.discountAmount && p.discountAmount > 0 ? (
                      <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600 }}>
                        {p.discountType === 'PERCENTAGE' ? `${p.discountValue}% off` : `Rs ${p.discountValue} off`}
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <span style={{
                      padding: '0.3rem 0.55rem',
                      borderRadius: '999px',
                      fontWeight: 700,
                      backgroundColor: p.stockQuantity < (p.minimumStockLevel || 10) ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                      color: p.stockQuantity < (p.minimumStockLevel || 10) ? 'var(--danger)' : 'var(--success)'
                    }}>
                      {formatQuantity(p.stockQuantity, p.unit)}
                    </span>
                  </td>
                  <td>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: p.status === 'INACTIVE' ? 'rgba(100,116,139,0.14)' : 'rgba(34,197,94,0.12)',
                      color: p.status === 'INACTIVE' ? '#64748B' : 'var(--success)'
                    }}>
                      {p.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleEditClick(p)}>Edit</button>
                      <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
