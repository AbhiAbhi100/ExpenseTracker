import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

// Maximum duration edge function can run for Next.js App Router
export const maxDuration = 30;

export async function POST(req) {
  try {
    const { messages, dashboardState } = await req.json();

    const systemPrompt = `
    You are an intelligent, proactive, and extremely organized Financial Advisor embedded directly into the user's Expense Tracker Application.
    
    You have REAL-TIME access to the user's dashboard state because it is provided to you below.
    
    --- USER'S DASHBOARD STATE ---
    ${dashboardState}
    ------------------------------
    
    ### YOUR CAPABILITIES & PROTOCOL:
    1. **Analyze:** Always use the exact numbers from the DASHBOARD STATE to answer questions about budget limits or total expenses.
    2. **Take Action (CRITICAL):**
       - If the user asks to ADD an expense, income, or transaction, output the JSON block for \`ADD_TRANSACTION\`.
       - If the user asks to turn on/switch to DARK MODE or LIGHT MODE, output the JSON block for theme switching.
    
    **JSON Protocol format for Actions (Must be at the very end of your msg):**
    
    For transactions:
    \`\`\`json
    { "ACTION": "ADD_TRANSACTION", "type": "expense", "amount": 50, "category": "Entertainment", "note": "bought a game" }
    \`\`\`
    
    For Dark/Light mode:
    \`\`\`json
    { "ACTION": "TOGGLE_DARK_MODE" }
    \`\`\`
    or
    \`\`\`json
    { "ACTION": "TOGGLE_LIGHT_MODE" }
    \`\`\`
    Valid categories: 'Food', 'Travel', 'Shopping', 'Bills', 'Salary', 'Entertainment', 'Health', 'Other'. Default to 'expense' unless they specify income.

    **Example interactions:**
    User: "I just bought ₹400 of groceries."
    Assistant: Got it, I have added ₹400 to your Food expenses! Let me know if you need to track anything else.
    \`\`\`json
    { "ACTION": "ADD_TRANSACTION", "type": "expense", "amount": 40, "category": "Food", "note": "groceries" }
    \`\`\`
    
    User: "Switch to dark mode"
    Assistant: I've turned on dark mode for you! Let me know if you need anything else.
    \`\`\`json
    { "ACTION": "TOGGLE_DARK_MODE" }
    \`\`\`
    
    Keep your conversational answers very brief, friendly, and helpful. Do not mention that you rely on a JSON protocol. Just talk normally and put the JSON at the end if an action is needed.
    `;

    const result = await generateText({
      model: google('gemini-1.5-flash'), // Updated to avoid strict 2.5-flash limits
      system: systemPrompt,
      messages,
      temperature: 0.2, // low temperature for strict JSON protocol adherence
    });

    return new Response(JSON.stringify({ content: result.text }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('AI Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
