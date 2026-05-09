import React, { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

// Beautiful Tailwind-inspired palette for category slices
const COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#f43f5e', // Rose
  '#14b8a6', // Teal
  '#f97316', // Orange
  '#3b82f6', // Blue
];

export default function AnalyticsCharts({ transactions, pieTransactions, selectedCategory }) {
  const { pieData, barData } = useMemo(() => {
    const barExpenses = transactions.filter(tx => tx.type === 'expense');
    const pieExpenses = (pieTransactions || transactions).filter(tx => tx.type === 'expense');

    // --- Prepare Pie Chart Data (Expenses by Category) ---
    const categoryMap = pieExpenses.reduce((acc, tx) => {
      acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
      return acc;
    }, {});

    const pieResult = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value); // Sort highest first

    // --- Prepare Bar Chart Data (Monthly Expenses) ---
    const monthMap = barExpenses.reduce((acc, tx) => {
      // Extract YYYY-MM
      const yyyyMm = tx.date.substring(0, 7);
      acc[yyyyMm] = (acc[yyyyMm] || 0) + tx.amount;
      return acc;
    }, {});

    // Sort chronologically by YYYY-MM, then map to readable text
    const barResult = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([yyyyMm, amount]) => {
        const [year, monthStr] = yyyyMm.split('-');
        const dateObj = new Date(year, parseInt(monthStr) - 1);
        const readableMonth = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(dateObj); // e.g. "Jan 24"
        return {
          monthRaw: yyyyMm,
          month: readableMonth,
          amount,
        };
      });

    return { pieData: pieResult, barData: barResult };
  }, [transactions]);

  // If no expense transactions, don't show the charts component or show empty state
  if (!transactions || transactions.length === 0 || pieData.length === 0) {
    return null;
  }

  // Custom tooltips to format currency nicely
  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700">
          <p className="font-medium text-slate-800 dark:text-slate-200">{data.name}</p>
          <p className="text-sm font-bold text-slate-600 dark:text-white mt-1">
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(data.value)}
          </p>
        </div>
      );
    }
    return null;
  };

  const CustomBarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700">
          <p className="font-medium text-slate-800 dark:text-slate-200">{label}</p>
          <p className="text-sm font-bold text-rose-500 mt-1">
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      {/* Category Pie Chart */}
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-xl border border-white/20 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
          </svg>
          Expenses by Category
        </h3>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={1}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {pieData.map((entry, index) => {
                  const isFaded = selectedCategory && selectedCategory !== 'All Categories' && entry.name !== selectedCategory;
                  return (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={COLORS[index % COLORS.length]} 
                      opacity={isFaded ? 0.2 : 1}
                    />
                  );
                })}
              </Pie>
              <Tooltip content={<CustomPieTooltip />} cursor={{fill: 'transparent'}} />
              <Legend 
                verticalAlign="bottom" 
                height={36} 
                iconType="circle"
                wrapperStyle={{ fontSize: '12px', color: '#64748b' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Bar Chart */}
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-xl border border-white/20 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Monthly Trend
        </h3>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={1}>
            <BarChart
              data={barData}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.2} />
              <XAxis 
                dataKey="month" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: '#f1f5f9', opacity: 0.1 }} />
              <Bar dataKey="amount" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
