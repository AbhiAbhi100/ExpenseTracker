'use client';
import { useChat } from '@ai-sdk/react';
export default function TestPage() {
   const chatOutput = useChat({ api: '/api/chat' });
   return <pre>{JSON.stringify(Object.keys(chatOutput), null, 2)}</pre>;
}
