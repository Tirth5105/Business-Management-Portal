import { useState, useEffect } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip,
  Legend, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import api from '../api/axios';

// Small reusable card component — used 4 times below with different data.
// Building it this way means we don't repeat the same JSX four times.
const KpiCard = ({ title, value, prefix = '' }) => (
  <div className="kpi-card">
    <div className="kpi-title">{title}</div>
    <div className="kpi-value">
      {prefix}
      {value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
    </div>
  </div>
);

const COLORS = ['#4f6bed', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [monthlySales, setMonthlySales] = useState([]);
  const [inventoryByCategory, setInventoryByCategory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch all three pieces of dashboard data at once when the page loads.
    // useEffect with an empty dependency array [] means "run this only once,
    // right after the component first renders."
    const fetchData = async () => {
      try {
        const [summaryRes, salesRes, categoryRes] = await Promise.all([
          api.get('/dashboard/summary'),
          api.get('/dashboard/monthly-sales'),
          api.get('/dashboard/inventory-by-category'),
        ]);
        setSummary(summaryRes.data);
        setMonthlySales(salesRes.data);
        setInventoryByCategory(categoryRes.data);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="page-loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>

      <div className="kpi-grid">
        <KpiCard title="Total Inventory Value" value={summary.totalInventoryValue} prefix="₹" />
        <KpiCard title="Total Sales" value={summary.totalSales} prefix="₹" />
        <KpiCard title="Outstanding Payments" value={summary.outstandingPayments} prefix="₹" />
        <KpiCard title="Net Profit / Loss" value={summary.netProfitLoss} prefix="₹" />
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Monthly Sales</h3>
          {monthlySales.length === 0 ? (
            <p className="empty-state">No sales data yet. Add some sales records to see this chart.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#4f6bed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-card">
          <h3>Inventory by Category</h3>
          {inventoryByCategory.length === 0 ? (
            <p className="empty-state">No inventory data yet. Add some items to see this chart.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={inventoryByCategory}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {inventoryByCategory.map((entry, index) => (
                    <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
