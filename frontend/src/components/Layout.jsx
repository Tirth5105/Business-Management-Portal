import Navbar from './Navbar';
import Sidebar from './Sidebar';

// This wraps every authenticated page. Instead of adding Navbar and
// Sidebar to every single page component, we wrap once here and any
// page passed in as `children` gets to sit inside this shell.

const Layout = ({ children }) => {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="app-body">
        <Sidebar />
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
