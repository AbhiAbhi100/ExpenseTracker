import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

export const maxDuration = 30; // Maximum duration edge function can run

export async function POST(req) {
  try {
    const { image } = await req.json();

    if (!image) {
      return new Response(JSON.stringify({ error: 'No image provided' }), { status: 400 });
    }

    // `image` should be a base64 encoded data URI e.g. "data:image/jpeg;base64,/9j/4AAQSk..."
    // Extract just the base64 string
    const base64Data = image.includes(',') ? image.split(',')[1] : image;

    const { object } = await generateObject({
      model: google('gemini-1.5-flash'),
      schema: z.object({
        amount: z.number().describe('The total final amount of the transaction. Look for Total or Grand Total.'),
        category: z.enum(['Food', 'Travel', 'Shopping', 'Bills', 'Salary', 'Entertainment', 'Health', 'Other']).describe('The best fitting category for the expense based on the merchant or items.'),
        date: z.string().describe('The date of the transaction in YYYY-MM-DD format. If not found, use today\'s date.'),
        note: z.string().describe('A short description or name of the merchant/store. Limit to 3-5 words.'),
      }),
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Extract the transaction details from this receipt.' },
            { type: 'image', image: base64Data }
          ],
        },
      ],
      temperature: 0.1, // Low temperature for high accuracy
    });

    return new Response(JSON.stringify(object), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('OCR Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
