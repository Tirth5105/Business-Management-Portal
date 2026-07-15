import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = { itemName: '', quantity: '', amount: '', customerName: '', date: '' };

const todayStr = () => new Date().toISOString().slice(0, 10);

const Sales = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchSales = async () => {
    try {
      const res = await api.get('/sales');
      setSales(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, date: todayStr() });
    setShowModal(true);
  };

  const openEditModal = (sale) => {
    setEditingId(sale._id);
    setForm({
      itemName: sale.itemName,
      quantity: sale.quantity,
      amount: sale.amount,
      customerName: sale.customerName || '',
      date: sale.date ? sale.date.slice(0, 10) : todayStr(),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      quantity: Number(form.quantity),
      amount: Number(form.amount),
    };
    try {
      if (editingId) {
        await api.put(`/sales/${editingId}`, payload);
      } else {
        await api.post('/sales', payload);
      }
      setShowModal(false);
      fetchSales();
    } catch (err) {
      alert(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this sale record?')) return;
    try {
      await api.delete(`/sales/${id}`);
      fetchSales();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const filteredSales = sales.filter(
    (s) =>
      s.itemName.toLowerCase().includes(search.toLowerCase()) ||
      (s.customerName || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page-loading">Loading sales...</div>;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Sales</h1>
        <button className="btn-primary btn-small" onClick={openAddModal}>
          + Add Sale
        </button>
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search by item or customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Customer</th>
              <th>Quantity</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-state">
                  No sales records found.
                </td>
              </tr>
            ) : (
              filteredSales.map((s) => (
                <tr key={s._id}>
                  <td>{s.itemName}</td>
                  <td>{s.customerName || '—'}</td>
                  <td>{s.quantity}</td>
                  <td>₹{s.amount.toLocaleString('en-IN')}</td>
                  <td>{new Date(s.date).toLocaleDateString('en-IN')}</td>
                  <td>
                    {isAdmin ? (
                      <>
                        <button className="btn-link" onClick={() => openEditModal(s)}>
                          Edit
                        </button>
                        <button className="btn-link danger" onClick={() => handleDelete(s._id)}>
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
        <Modal title={editingId ? 'Edit Sale' : 'Add Sale'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Item Name</label>
              <input
                type="text"
                value={form.itemName}
                onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Customer Name</label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Amount (₹)</label>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
                min="0"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn-primary">
              {editingId ? 'Update Sale' : 'Add Sale'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Sales;
