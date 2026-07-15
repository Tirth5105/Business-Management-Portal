import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = { description: '', amount: '', category: '', date: '' };

const todayStr = () => new Date().toISOString().slice(0, 10);

const DEFAULT_CATEGORIES = ['Rent', 'Salaries', 'Utilities', 'Marketing', 'Supplies', 'Other'];

// Reuses the existing category's exact spelling if the typed one only
// differs by case or spacing — same protection as the Inventory page,
// so the P&L / Dashboard numbers never get split across near-duplicates.
const normalizeCategory = (typed, existingList) => {
  const trimmed = typed.trim();
  const match = existingList.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return match || trimmed;
};

// Small colored badge for the Status column — one glance tells you
// whether an expense is waiting on someone, already counted, or turned down.
const StatusBadge = ({ status }) => {
  const styleByStatus = {
    Pending: { background: '#fef3c7', color: '#92400e' },
    Approved: { background: '#dcfce7', color: '#166534' },
    Rejected: { background: '#fee2e2', color: '#991b1b' },
  };
  return (
    <span
      style={{
        ...styleByStatus[status],
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {status}
    </span>
  );
};

const Expenses = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [useCustomCategory, setUseCustomCategory] = useState(false);

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, date: todayStr() });
    setUseCustomCategory(false);
    setShowModal(true);
  };

  const openEditModal = (expense) => {
    setEditingId(expense._id);
    setForm({
      description: expense.description,
      amount: expense.amount,
      category: expense.category,
      date: expense.date ? expense.date.slice(0, 10) : todayStr(),
    });
    setUseCustomCategory(false);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      category: normalizeCategory(form.category, categoryOptions),
      amount: Number(form.amount),
    };
    try {
      if (editingId) {
        await api.put(`/expenses/${editingId}`, payload);
      } else {
        await api.post('/expenses', payload);
      }
      setShowModal(false);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense record?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchExpenses();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.put(`/expenses/${id}/approve`);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Reject this expense? It will not count toward any totals.')) return;
    try {
      await api.put(`/expenses/${id}/reject`);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject');
    }
  };

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch = e.description.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Options offered in the modal's dropdown: our 6 defaults, plus any
  // category already used on an existing expense, deduped and sorted.
  const categoryOptions = [
    ...new Set([...DEFAULT_CATEGORIES, ...expenses.map((e) => e.category)]),
  ].sort();

  if (loading) return <div className="page-loading">Loading expenses...</div>;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Expenses</h1>
        <button className="btn-primary btn-small" onClick={openAddModal}>
          + Add Expense
        </button>
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search by description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Submitted By</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-state">
                  No expense records found.
                </td>
              </tr>
            ) : (
              filteredExpenses.map((e) => (
                <tr key={e._id}>
                  <td>{e.description}</td>
                  <td>{e.category}</td>
                  <td>₹{e.amount.toLocaleString('en-IN')}</td>
                  <td>{new Date(e.date).toLocaleDateString('en-IN')}</td>
                  <td>{e.submittedByName || '—'}</td>
                  <td>
                    <StatusBadge status={e.status} />
                  </td>
                  <td>
                    {isAdmin ? (
                      <>
                        {e.status === 'Pending' && (
                          <>
                            <button className="btn-link" onClick={() => handleApprove(e._id)}>
                              Approve
                            </button>
                            <button className="btn-link danger" onClick={() => handleReject(e._id)}>
                              Reject
                            </button>
                          </>
                        )}
                        <button className="btn-link" onClick={() => openEditModal(e)}>
                          Edit
                        </button>
                        <button className="btn-link danger" onClick={() => handleDelete(e._id)}>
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
        <Modal title={editingId ? 'Edit Expense' : 'Add Expense'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
            {!isAdmin && (
              <p className="field-hint" style={{ marginBottom: 12 }}>
                This expense will be submitted as Pending until an admin approves it.
              </p>
            )}
            <button type="submit" className="btn-primary">
              {editingId ? 'Update Expense' : 'Add Expense'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Expenses;
