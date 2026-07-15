import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  supplierName: '', contactPerson: '', phone: '', email: '',
  paymentTerms: '', outstandingBalance: '',
};

const Suppliers = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/suppliers');
      setSuppliers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (s) => {
    setEditingId(s._id);
    setForm({
      supplierName: s.supplierName,
      contactPerson: s.contactPerson || '',
      phone: s.phone || '',
      email: s.email || '',
      paymentTerms: s.paymentTerms || '',
      outstandingBalance: s.outstandingBalance,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, outstandingBalance: Number(form.outstandingBalance) || 0 };
    try {
      if (editingId) {
        await api.put(`/suppliers/${editingId}`, payload);
      } else {
        await api.post('/suppliers', payload);
      }
      setShowModal(false);
      fetchSuppliers();
    } catch (err) {
      alert(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this supplier?')) return;
    try {
      await api.delete(`/suppliers/${id}`);
      fetchSuppliers();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const filteredSuppliers = suppliers.filter((s) => {
    const matchesSearch = s.supplierName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Pending' && s.outstandingBalance > 0) ||
      (statusFilter === 'Settled' && s.outstandingBalance === 0);
    return matchesSearch && matchesStatus;
  });

  if (loading) return <div className="page-loading">Loading suppliers...</div>;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Suppliers</h1>
        <button className="btn-primary btn-small" onClick={openAddModal}>
          + Add Supplier
        </button>
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search by supplier name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All</option>
          <option value="Pending">Pending Balance</option>
          <option value="Settled">Settled</option>
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Supplier</th>
              <th>Contact Person</th>
              <th>Phone</th>
              <th>Payment Terms</th>
              <th>Outstanding</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSuppliers.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-state">
                  No suppliers found.
                </td>
              </tr>
            ) : (
              filteredSuppliers.map((s) => (
                <tr key={s._id}>
                  <td>{s.supplierName}</td>
                  <td>{s.contactPerson || '—'}</td>
                  <td>{s.phone || '—'}</td>
                  <td>{s.paymentTerms || '—'}</td>
                  <td>₹{s.outstandingBalance.toLocaleString('en-IN')}</td>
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
        <Modal title={editingId ? 'Edit Supplier' : 'Add Supplier'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Supplier Name</label>
              <input
                type="text"
                value={form.supplierName}
                onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Contact Person</label>
              <input
                type="text"
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Payment Terms</label>
              <input
                type="text"
                placeholder="e.g. Net 30"
                value={form.paymentTerms}
                onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Outstanding Balance (₹)</label>
              <input
                type="number"
                value={form.outstandingBalance}
                onChange={(e) => setForm({ ...form, outstandingBalance: e.target.value })}
                min="0"
                step="0.01"
              />
            </div>
            <button type="submit" className="btn-primary">
              {editingId ? 'Update Supplier' : 'Add Supplier'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Suppliers;
