import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Suppliers from './pages/Suppliers';
import Sales from './pages/Sales';
import Expenses from './pages/Expenses';
import PLReport from './pages/PLReport';
import Team from './pages/Team';
import ActivityLog from './pages/ActivityLog';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Every route below is wrapped in ProtectedRoute — meaning you
              must be logged in to see it. Layout adds the Navbar + Sidebar
              around the page content. */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/inventory"
            element={
              <ProtectedRoute>
                <Layout>
                  <Inventory />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/suppliers"
            element={
              <ProtectedRoute>
                <Layout>
                  <Suppliers />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/sales"
            element={
              <ProtectedRoute>
                <Layout>
                  <Sales />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/expenses"
            element={
              <ProtectedRoute>
                <Layout>
                  <Expenses />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/pl-report"
            element={
              <ProtectedRoute>
                <Layout>
                  <PLReport />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* AdminRoute instead of ProtectedRoute — only admins can reach
              this page. Non-admins get redirected back to the Dashboard. */}
          <Route
            path="/team"
            element={
              <AdminRoute>
                <Layout>
                  <Team />
                </Layout>
              </AdminRoute>
            }
          />

          <Route
            path="/activity-log"
            element={
              <AdminRoute>
                <Layout>
                  <ActivityLog />
                </Layout>
              </AdminRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
