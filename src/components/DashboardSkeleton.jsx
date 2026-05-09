import React from 'react';

export default function DashboardSkeleton() {
  return (
    <div className="w-full flex-1 max-w-6xl mx-auto py-8">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 animate-pulse">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-2xl"></div>
          <div>
            <div className="h-6 w-40 bg-slate-200 dark:bg-slate-700 rounded mb-2"></div>
            <div className="h-3 w-28 bg-slate-200 dark:bg-slate-700 rounded"></div>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="w-9 h-9 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
          <div className="w-20 h-9 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
        </div>
      </div>

      {/* Summary Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 mb-8 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-slate-100 dark:bg-slate-800/70 rounded-2xl p-6 h-32 border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between">
              <div>
                <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-3"></div>
                <div className="h-8 w-32 bg-slate-200 dark:bg-slate-700 rounded"></div>
              </div>
              <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8 items-start animate-pulse">
        {/* Form Skeleton */}
        <div className="lg:col-span-1 bg-slate-100 dark:bg-slate-800/70 rounded-2xl p-6 h-[400px] border border-slate-200 dark:border-slate-700">
          <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-700 rounded mb-8"></div>
          <div className="space-y-6">
            <div className="h-10 w-full bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
            <div className="h-10 w-full bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
              <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
            </div>
            <div className="h-12 w-full bg-slate-200 dark:bg-slate-700 rounded-xl mt-6"></div>
          </div>
        </div>

        {/* List Skeleton */}
        <div className="lg:col-span-2">
          {/* Filters skeleton */}
          <div className="h-12 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 mb-4"></div>
          
          <div className="bg-slate-100 dark:bg-slate-800/70 rounded-2xl p-6 h-[600px] border border-slate-200 dark:border-slate-700">
             <div className="flex justify-between mb-8">
               <div className="h-6 w-40 bg-slate-200 dark:bg-slate-700 rounded"></div>
               <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
             </div>
             
             <div className="space-y-4">
               {[1, 2, 3, 4, 5].map((i) => (
                 <div key={i} className="flex justify-between items-center p-4 bg-slate-200/50 dark:bg-slate-700/30 rounded-xl">
                   <div className="flex items-center space-x-4">
                     <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                     <div>
                       <div className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded mb-2"></div>
                       <div className="h-3 w-40 bg-slate-200 dark:bg-slate-700 rounded"></div>
                     </div>
                   </div>
                   <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded"></div>
                 </div>
               ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
