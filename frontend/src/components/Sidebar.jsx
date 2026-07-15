import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/inventory', label: 'Inventory' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/sales', label: 'Sales' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/pl-report', label: 'P&L Report' },
];

const Sidebar = () => {
  const { user } = useAuth();

  return (
    <aside className="sidebar">
      <nav>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
          >
            {link.label}
          </NavLink>
        ))}

        {/* Only admins see these links at all — even if a non-admin typed
            the URL directly, AdminRoute would still bounce them back. */}
        {user?.role === 'admin' && (
          <>
            <NavLink
              to="/team"
              className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
            >
              Team
            </NavLink>
            <NavLink
              to="/activity-log"
              className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
            >
              Activity Log
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
