import { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  Legend, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import api from '../api/axios';

const currentYear = new Date().getFullYear();
const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

const PLReport = () => {
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // This effect re-runs every time `year` changes, because `year` is
    // listed in the dependency array below. That's what makes the charts
    // update automatically when the user picks a different year.
    const fetchPL = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/pl?year=${year}`);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPL();
  }, [year]);

  const totals = data.reduce(
    (acc, m) => ({
      income: acc.income + m.income,
      expense: acc.expense + m.expense,
      net: acc.net + m.netProfitLoss,
    }),
    { income: 0, expense: 0, net: 0 }
  );

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Profit &amp; Loss Report</h1>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="page-loading">Loading P&amp;L data...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-title">Total Income</div>
              <div className="kpi-value">₹{totals.income.toLocaleString('en-IN')}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Total Expenses</div>
              <div className="kpi-value">₹{totals.expense.toLocaleString('en-IN')}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Net Profit / Loss</div>
              <div className="kpi-value">₹{totals.net.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div className="chart-card" style={{ marginBottom: 20 }}>
            <h3>Monthly Trend — Income vs Expenses vs Net</h3>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} name="Expense" />
                <Line type="monotone" dataKey="netProfitLoss" stroke="#4f6bed" strokeWidth={2} name="Net P/L" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <h3>Income vs Expenses by Month</h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="income" fill="#22c55e" name="Income" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="#ef4444" name="Expense" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-container" style={{ marginTop: 20 }}>
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Income</th>
                  <th>Expense</th>
                  <th>Net Profit/Loss</th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>₹{m.income.toLocaleString('en-IN')}</td>
                    <td>₹{m.expense.toLocaleString('en-IN')}</td>
                    <td>₹{m.netProfitLoss.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default PLReport;
