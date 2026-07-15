import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-title">Business Management Portal</div>
      <div className="navbar-right">
        <span className="navbar-user">
          {user?.name}
          {user?.role && <span className="role-badge">{user.role}</span>}
        </span>
        <button className="btn-logout" onClick={logout}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
