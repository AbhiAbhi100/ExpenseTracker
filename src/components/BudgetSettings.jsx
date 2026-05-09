import React, { useState } from 'react';

export default function BudgetSettings({ expenses, budget, onUpdateBudget }) {
  const [isEditing, setIsEditing] = useState(false);
  const [newBudget, setNewBudget] = useState(budget);

  const calculateCurrentMonthExpenses = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return expenses.reduce((total, tx) => {
      const txDate = new Date(tx.date);
      if (
        tx.type === 'expense' &&
        txDate.getMonth() === currentMonth &&
        txDate.getFullYear() === currentYear
      ) {
        return total + Number(tx.amount);
      }
      return total;
    }, 0);
  };

  const currentExpenses = calculateCurrentMonthExpenses();
  const rawBudget = Number(budget) || 1; // prevent divide by zero
  const rawPercentage = (currentExpenses / rawBudget) * 100;
  
  // Cap at 100% for the visual bar, but allow text to show actual overflow
  const percentage = Math.min(rawPercentage, 100);

  // Determine bar color based on usage
  let barColor = 'bg-emerald-500';
  if (rawPercentage > 90) {
    barColor = 'bg-rose-500';
  } else if (rawPercentage > 75) {
    barColor = 'bg-amber-500';
  }

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateBudget(Number(newBudget));
    setIsEditing(false);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-xl border border-white/20 dark:border-slate-700 mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Monthly Budget
        </h2>
        
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-medium"
          >
            {budget ? 'Edit Budget' : 'Set Budget'}
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="flex gap-4 items-end mt-2 animate-in fade-in slide-in-from-top-2">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Monthly Limit
            </label>
            <input
              type="number"
              min="1"
              required
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
              className="block w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              placeholder="e.g. 5000"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="py-2.5 px-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-medium rounded-xl transition-colors"
          >
            Cancel
          </button>
        </form>
      ) : budget > 0 ? (
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {formatCurrency(currentExpenses)} spent
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {formatCurrency(budget)} limit
            </span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 mb-2 overflow-hidden">
            <div
              className={`${barColor} h-3 rounded-full transition-all duration-1000 ease-out`}
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className={`text-xs font-semibold ${rawPercentage > 100 ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'}`}>
            {rawPercentage > 100 
              ? `You are over budget by ${formatCurrency(currentExpenses - budget)}!` 
              : `${formatCurrency(budget - currentExpenses)} remaining this month`}
          </p>
        </div>
      ) : (
        <div className="text-center py-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-600">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven't set a monthly budget limit yet.
          </p>
        </div>
      )}
    </div>
  );
}
