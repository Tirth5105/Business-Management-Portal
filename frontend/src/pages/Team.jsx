import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Team = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingId(userId);
    try {
      await api.put(`/users/${userId}/role`, { role: newRole });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update role');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <div className="page-loading">Loading team...</div>;

  return (
    <div>
      <h1 className="page-title">Team</h1>
      <p style={{ color: '#6b7280', fontSize: 14, marginTop: -16, marginBottom: 24 }}>
        Only admins can promote or demote other users. You cannot change your own role.
      </p>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Email Verified</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u._id === currentUser?._id;
              return (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="role-pill">{u.role}</span>
                  </td>
                  <td>{u.isVerified ? 'Yes' : 'No'}</td>
                  <td>
                    {isSelf ? (
                      <span className="readonly-note">This is you</span>
                    ) : u.role === 'admin' ? (
                      <button
                        className="btn-link"
                        disabled={updatingId === u._id}
                        onClick={() => handleRoleChange(u._id, 'employee')}
                      >
                        Demote to Employee
                      </button>
                    ) : (
                      <button
                        className="btn-link"
                        disabled={updatingId === u._id}
                        onClick={() => handleRoleChange(u._id, 'admin')}
                      >
                        Promote to Admin
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Team;
