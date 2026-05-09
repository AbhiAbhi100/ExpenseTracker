'use client';

import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useTheme } from 'next-themes';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '@/context/AuthContext';

export default function AIChat({ transactions, budget, onAddAction }) {
  const [isOpen, setIsOpen] = useState(false);
  const processedActionIds = useRef(new Set());
  const messagesEndRef = useRef(null);
  const { setTheme } = useTheme();
  const { user, supabase } = useAuth();

  // Compress dashboard state for the AI context. We don't need IDs or heavy dates, just the core info.
  const dashboardState = JSON.stringify({
    currentBudgetLimit: budget,
    recentTransactions: transactions.slice(0, 15).map(tx => ({
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      note: tx.note,
      date: tx.date
    }))
  });

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load chat history from Supabase
  useEffect(() => {
    if (!user || !supabase) return;
    const fetchChats = async () => {
      const { data, error } = await supabase.from('ai_chats').select('messages').eq('user_id', user.id).single();
      if (!error && data?.messages) {
        setMessages(data.messages);
      }
      setIsLoaded(true);
    };
    fetchChats();
  }, [user, supabase]);

  // Save chat history to Supabase whenever it changes
  useEffect(() => {
    if (!isLoaded || !user || !supabase || messages.length === 0) return;
    const saveChats = async () => {
      await supabase.from('ai_chats').upsert({
        user_id: user.id,
        messages: messages,
        updated_at: new Date().toISOString()
      });
    };
    saveChats();
  }, [messages, isLoaded, user, supabase]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!input?.trim() || isLoading) return;

    const userMessage = { id: Date.now().toString(), role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          dashboardState: dashboardState,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Server error');
      }

      const data = await response.json();
      setMessages([...newMessages, { id: (Date.now() + 1).toString(), role: 'assistant', content: data.content }]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Action Executor Engine
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'assistant' && !isLoading) {
      const match = lastMsg.content.match(/```json\n({[\s\S]*"ACTION":[\s\S]*?})\n```/i);
      
      if (match && match[1]) {
        try {
          const parsed = JSON.parse(match[1]);
          if (!processedActionIds.current.has(lastMsg.id)) {
            processedActionIds.current.add(lastMsg.id);
            
            if (parsed.ACTION === 'ADD_TRANSACTION') {
              onAddAction({
                type: parsed.type || 'expense', 
                amount: Number(parsed.amount), 
                category: parsed.category || 'Other', 
                date: new Date().toISOString().split('T')[0], // Always today for AI actions
                note: parsed.note || 'AI Added',
                is_recurring: false
              });
            } else if (parsed.ACTION === 'TOGGLE_DARK_MODE') {
              setTheme('dark');
            } else if (parsed.ACTION === 'TOGGLE_LIGHT_MODE') {
              setTheme('light');
            }
          }
        } catch(e) {
            console.error("Failed to parse AI action payload:", e);
        }
      }
    }
  }, [messages, isLoading, onAddAction]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:scale-110 transition-transform z-50 animate-bounce cursor-pointer group"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
          </svg>
          
          {/* Tooltip */}
          <span className="absolute right-16 px-3 py-1 bg-slate-800 text-white text-xs font-semibold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            Ask AI Advisor
          </span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-80 sm:w-96 h-[500px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-indigo-600/10 dark:bg-indigo-500/10 border-b border-indigo-100 dark:border-indigo-500/20">
            <h3 className="font-bold text-indigo-700 dark:text-indigo-400 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
              AI Advisor
            </h3>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-sm text-slate-500 dark:text-slate-400 mt-10">
                <p>Hello! I am your AI financial assistant.</p>
                <p className="mt-2 text-xs">Try saying:<br/>"Add ₹200 for coffee"<br/>"Am I over budget?"</p>
              </div>
            )}
            
            {messages.map(m => {
              // Strip JSON payload from UI completely so user only sees normal text
              const clearText = m.content.split('```json')[0].trim();
              if (!clearText) return null;

              return (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm overflow-hidden [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:list-disc [&>ul]:ml-5 [&>ul]:mb-2 [&>ul:last-child]:mb-0 [&>ol]:list-decimal [&>ol]:ml-5 [&>ol]:mb-2 [&>ol:last-child]:mb-0 [&_li]:mb-1 [&_strong]:font-bold [&_em]:italic break-words ${
                    m.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none'
                  }`}>
                    <ReactMarkdown>
                      {clearText}
                    </ReactMarkdown>
                  </div>
                </div>
              );
            })}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none p-3 max-w-[85%] shadow-sm flex space-x-1.5 items-center">
                  <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
                  <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleManualSubmit} className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder="Ask me anything..."
              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:text-white"
            />
            <button 
              type="submit" 
              disabled={isLoading || !input?.trim()}
              className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
