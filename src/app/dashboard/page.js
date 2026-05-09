'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SummaryCards from '@/components/SummaryCards';
import TransactionForm from '@/components/TransactionForm';
import TransactionList from '@/components/TransactionList';
import TransactionFilter from '@/components/TransactionFilter';
import AnalyticsCharts from '@/components/AnalyticsCharts';
import BudgetSettings from '@/components/BudgetSettings';
import DashboardSkeleton from '@/components/DashboardSkeleton';
import ThemeToggle from '@/components/ThemeToggle';
import AIChat from '@/components/AIChat';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

export default function Home() {
  const { user, loading: authLoading, supabase } = useAuth();
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  
  const [filters, setFilters] = useState({
    search: '',
    category: 'All Categories',
    startDate: '',
    endDate: ''
  });

  const [budget, setBudget] = useState(0);

  useEffect(() => {
    if (user?.user_metadata?.monthly_budget) {
      setBudget(user.user_metadata.monthly_budget);
    }
  }, [user]);

  const handleUpdateBudget = async (newBudget) => {
    setBudget(newBudget);
    await supabase.auth.updateUser({
      data: { monthly_budget: newBudget }
    });
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Amount', 'Note', 'Recurring'];
    const rows = filteredTransactions.map(tx => [
      tx.date,
      tx.type,
      tx.category,
      tx.amount,
      `"${(tx.note || '').replace(/"/g, '""')}"`,
      tx.is_recurring ? 'Yes' : 'No'
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(',') + '\n' 
      + rows.map(e => e.join(',')).join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'expenses.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Protect route
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Load from Supabase DB on mount
  useEffect(() => {
    if (!user) return;

    const fetchTransactions = async () => {
      setDataLoading(true);
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching transactions:', error.message || error);
      } else if (data) {
        let currentData = data;
        
        // --- Recurrence Engine ---
        const now = new Date();
        const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const recurringList = currentData.filter(tx => tx.is_recurring);
        
        let addedAny = false;
        for (const tx of recurringList) {
          const originalDate = new Date(tx.date);
          
          // Is the due date strictly before the end of the current day?
          if (originalDate.getDate() <= now.getDate() && currentMonthStr > tx.date.substring(0,7)) {
            const expectedDateStr = `${currentMonthStr}-${String(originalDate.getDate()).padStart(2, '0')}`;
            
            // Check if this month's instance already exists
            const alreadyAdded = currentData.some(existing => 
              existing.note === tx.note && 
              existing.category === tx.category &&
              existing.amount === tx.amount &&
              existing.date.startsWith(currentMonthStr)
            );
            
            if (!alreadyAdded) {
               await supabase.from('transactions').insert({
                 user_id: user.id,
                 type: tx.type,
                 amount: tx.amount,
                 category: tx.category,
                 date: expectedDateStr,
                 note: tx.note,
                 is_recurring: true
               });
               addedAny = true;
            }
          }
        }
        
        if (addedAny) {
           const { data: newData } = await supabase.from('transactions').select('*').order('date', {ascending: false});
           if (newData) currentData = newData;
        }
        // --- End Recurrence Engine ---
        
        setTransactions(currentData);
      }
      setDataLoading(false);
    };

    fetchTransactions();

    // Set up Real-time Subscription for cross-device syncing
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          // Only listen to this user's transactions 
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTransactions((prev) => {
              // Prevent duplicates if we already optimistically added it
              if (prev.some(tx => tx.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          }
          if (payload.eventType === 'DELETE') {
            setTransactions((prev) => prev.filter(tx => tx.id !== payload.old.id));
          }
          if (payload.eventType === 'UPDATE') {
            setTransactions((prev) => prev.map(tx => tx.id === payload.new.id ? payload.new : tx));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, supabase]);

  const addTransaction = async (txData) => {
    if (!user) return;

    const newTx = {
      user_id: user.id,
      type: txData.type,
      amount: txData.amount,
      category: txData.category,
      date: txData.date,
      note: txData.note,
      is_recurring: txData.is_recurring || false
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert(newTx)
      .select()
      .single();

    if (error) {
      console.error('Error adding transaction:', error.message || error);
      toast.error(`Failed to save: ${error.message || 'Unknown database error'}`);
    } else if (data) {
      setTransactions(prev => [data, ...prev]);
      toast.success('Transaction added');
    }
  };

  const deleteTransaction = async (id) => {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting transaction:', error.message || error);
      toast.error(`Failed to delete: ${error.message || 'Unknown database error'}`);
    } else {
      setTransactions(prev => prev.filter(tx => tx.id !== id));
      toast.success('Transaction deleted');
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // If waiting for auth or redirecting, show skeletal loader
  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  // Apply Non-Category Filters (for Pie Chart)
  const dateAndSearchFilteredTransactions = transactions.filter(tx => {
    if (filters.search && !tx.note?.toLowerCase().includes(filters.search.toLowerCase())) return false;
    if (filters.startDate && tx.date < filters.startDate) return false;
    if (filters.endDate && tx.date > filters.endDate) return false;
    return true;
  });

  // Apply Category Filter on top (for Lists, Summary, and Bar Chart)
  const filteredTransactions = dateAndSearchFilteredTransactions.filter(tx => {
    if (filters.category !== 'All Categories' && tx.category !== filters.category) return false;
    return true;
  });

  // Calculate totals based on fully filtered results
  const totalIncome = filteredTransactions
    .filter(tx => tx.type === 'income')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = filteredTransactions
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const balance = totalIncome - totalExpense;

  return (
    <div className="min-h-screen bg-white dark:bg-black py-10 px-4 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500/30">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/50 dark:bg-slate-800/50 backdrop-blur-md p-4 rounded-2xl border border-white/20 dark:border-slate-700">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white rotate-3 hover:rotate-0 transition-transform cursor-pointer">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Expense Tracker
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
                {user.email}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <ThemeToggle />
            <button
              onClick={handleSignOut}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors rounded-xl border border-slate-200 dark:border-slate-600 focus:outline-none"
            >
              Sign out
            </button>
          </div>
        </header>

        {dataLoading ? (
            <DashboardSkeleton />
        ) : (
          <>
            {/* Dashboard Top: Summary Cards */}
            <SummaryCards 
              totalIncome={totalIncome} 
              totalExpense={totalExpense} 
              balance={balance} 
            />

            {/* Middle Section: Visual Analytics */}
            <AnalyticsCharts 
              transactions={filteredTransactions} 
              pieTransactions={dateAndSearchFilteredTransactions}
              selectedCategory={filters.category}
            />
            
            {/* Budget Settings */}
            <BudgetSettings 
              expenses={dateAndSearchFilteredTransactions}
              budget={budget}
              onUpdateBudget={handleUpdateBudget}
            />

            {/* Dashboard Bottom: Form + List Grid */}
            <div className="flex justify-between items-end mb-4">
               <div></div> {/* Spacer */}
               <button 
                 onClick={exportToCSV}
                 className="flex items-center px-4 py-2 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 font-medium rounded-xl transition-colors"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                 </svg>
                 Export CSV
               </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <div className="lg:col-span-1">
                <TransactionForm onAddTransaction={addTransaction} />
              </div>
              
              <div className="lg:col-span-2">
                <TransactionFilter filters={filters} setFilters={setFilters} />
                <TransactionList 
                  transactions={filteredTransactions} 
                  onDelete={deleteTransaction} 
                />
              </div>
            </div>
          </>
        )}
      </div>
      
      {/* Floating AI Agent Widget */}
      {!dataLoading && (
        <AIChat 
          transactions={transactions} 
          budget={budget} 
          onAddAction={addTransaction} 
        />
      )}
    </div>
  );
}
