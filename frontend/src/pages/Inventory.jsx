import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = { productName: '', category: '', quantity: '', unitPrice: '' };

const DEFAULT_CATEGORIES = ['Electronics', 'Furniture', 'Stationery', 'Office Supplies', 'Other'];

// If the user types a category that already exists but with different
// capitalization or spacing (e.g. "electronics " vs "Electronics"), we
// reuse the existing exact spelling instead of creating a near-duplicate.
// This is what keeps the Dashboard's category chart from splitting into
// extra slices like it did before.
const normalizeCategory = (typed, existingList) => {
  const trimmed = typed.trim();
  const match = existingList.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return match || trimmed;
};

const Inventory = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = adding new, otherwise editing this id
  const [form, setForm] = useState(emptyForm);
  const [useCustomCategory, setUseCustomCategory] = useState(false);

  const fetchItems = async () => {
    try {
      const res = await api.get('/inventory');
      setItems(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setUseCustomCategory(false);
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      productName: item.productName,
      category: item.category,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    });
    setUseCustomCategory(false);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      category: normalizeCategory(form.category, categoryOptions),
      quantity: Number(form.quantity),
      unitPrice: Number(form.unitPrice),
    };
    try {
      if (editingId) {
        await api.put(`/inventory/${editingId}`, payload);
      } else {
        await api.post('/inventory', payload);
      }
      setShowModal(false);
      fetchItems(); // refresh the list after saving
    } catch (err) {
      alert(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await api.delete(`/inventory/${id}`);
      fetchItems();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  // Client-side filtering — since inventory lists are usually small enough
  // that filtering in the browser is instant and doesn't need another API call.
  const categories = ['All', ...new Set(items.map((i) => i.category))];

  // Options offered inside the Add/Edit modal's dropdown: our 5 defaults,
  // plus any category someone has already used (in case it's not one of
  // the defaults), deduped and sorted.
  const categoryOptions = [...new Set([...DEFAULT_CATEGORIES, ...items.map((i) => i.category)])].sort();

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.productName.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (loading) return <div className="page-loading">Loading inventory...</div>;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Inventory</h1>
        <button className="btn-primary btn-small" onClick={openAddModal}>
          + Add Item
        </button>
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search by product name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total Value</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-state">
                  No items found.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item._id}>
                  <td>{item.productName}</td>
                  <td>{item.category}</td>
                  <td>{item.quantity}</td>
                  <td>₹{item.unitPrice.toLocaleString('en-IN')}</td>
                  <td>₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}</td>
                  <td>
                    {isAdmin ? (
                      <>
                        <button className="btn-link" onClick={() => openEditModal(item)}>
                          Edit
                        </button>
                        <button className="btn-link danger" onClick={() => handleDelete(item._id)}>
                          Delete
                        </button>
                      </>
                    ) : (
                      <span className="readonly-note">View only</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editingId ? 'Edit Item' : 'Add Item'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Product Name</label>
              <input
                type="text"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Category</label>
              {!useCustomCategory ? (
                <select
                  value={form.category}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setUseCustomCategory(true);
                      setForm({ ...form, category: '' });
                    } else {
                      setForm({ ...form, category: e.target.value });
                    }
                  }}
                  required
                >
                  <option value="">Select category</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__new__">+ Add New Category</option>
                </select>
              ) : (
                <div className="custom-category-row">
                  <input
                    type="text"
                    placeholder="Type new category name"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => {
                      setUseCustomCategory(false);
                      setForm({ ...form, category: '' });
                    }}
                  >
                    ← choose existing
                  </button>
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
                min="0"
              />
            </div>
            <div className="form-group">
              <label>Unit Price (₹)</label>
              <input
                type="number"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                required
                min="0"
                step="0.01"
              />
            </div>
            <button type="submit" className="btn-primary">
              {editingId ? 'Update Item' : 'Add Item'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Inventory;
