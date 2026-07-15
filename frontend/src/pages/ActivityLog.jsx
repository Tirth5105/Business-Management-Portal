import { useState, useEffect } from 'react';
import api from '../api/axios';

// Small colored tag per action type, so scanning the list quickly shows
// what kind of change happened without reading every description.
const ActionTag = ({ action }) => {
  const styleByAction = {
    created: { background: '#dcfce7', color: '#166534' },
    updated: { background: '#dbeafe', color: '#1e40af' },
    deleted: { background: '#fee2e2', color: '#991b1b' },
    approved: { background: '#dcfce7', color: '#166534' },
    rejected: { background: '#fee2e2', color: '#991b1b' },
    'role-changed': { background: '#ede9fe', color: '#5b21b6' },
  };
  return (
    <span
      style={{
        ...(styleByAction[action] || { background: '#f3f4f6', color: '#374151' }),
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        textTransform: 'capitalize',
      }}
    >
      {action.replace('-', ' ')}
    </span>
  );
};

const ActivityLog = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('All');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.get('/activity');
        setLogs(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const modules = ['All', ...new Set(logs.map((l) => l.module))];
  const filteredLogs = logs.filter((l) => moduleFilter === 'All' || l.module === moduleFilter);

  if (loading) return <div className="page-loading">Loading activity log...</div>;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Activity Log</h1>
      </div>
      <p style={{ color: '#6b7280', fontSize: 14, marginTop: -16, marginBottom: 24 }}>
        A running record of who created, changed, or removed data across the portal. Most recent
        first, showing the last 200 entries.
      </p>

      <div className="toolbar">
        <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}>
          {modules.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>User</th>
              <th>Module</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="5" className="empty-state">
                  No activity recorded yet.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log._id}>
                  <td>{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                  <td>{log.userName}</td>
                  <td>{log.module}</td>
                  <td>
                    <ActionTag action={log.action} />
                  </td>
                  <td>{log.description}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ActivityLog;
