import { useEffect, useRef, useState, type FormEvent } from 'react';
import axios from 'axios';
import api from '../lib/axios';

type Turn = { question: string; answer: string };

export default function GroqChat({ bangla }: { bangla: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [turns, pending, error]);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(question);
    setDraft('');
    setError('');
    try {
      const { data } = await api.post<{ answer: string }>('/assistant/answer', {
        question,
        history: turns.slice(-3).map(turn => ({ ...turn, answer: turn.answer.slice(0, 800) })),
      }, { signal: controller.signal });
      setTurns(previous => [...previous, { question, answer: data.answer }].slice(-20));
    } catch (failure) {
      if (controller.signal.aborted) return;
      const reason = axios.isAxiosError<{ message?: string }>(failure) ? failure.response?.data?.message : undefined;
      setDraft(question);
      setError(reason || (bangla ? 'উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।' : 'Could not get a reply. Try again.'));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending('');
    }
  }

  const prompt = bangla ? 'একটি প্রশ্ন করুন' : 'Ask a question';
  return (
    <section aria-label="SCTN AI Assistant" className="flex min-h-0 flex-1 flex-col">
      <div role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm break-words">
        <p className="rounded-xl bg-surface-hover p-3">{bangla ? 'এসসিটিএন বা সাধারণ বিষয়ে প্রশ্ন করুন।' : 'Ask me about SCTN or a general topic.'}</p>
        {turns.map((turn, index) => (
          <div key={index} className="space-y-2">
            <p className="ml-5 rounded-xl bg-primary-500/15 p-3">{turn.question}</p>
            <p className="mr-5 whitespace-pre-wrap rounded-xl bg-surface-hover p-3">{turn.answer}</p>
          </div>
        ))}
        {pending && <><p className="ml-5 rounded-xl bg-primary-500/15 p-3">{pending}</p><p className="text-text-muted">{bangla ? 'উত্তর আসছে…' : 'Getting a reply…'}</p></>}
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div ref={end} />
      </div>
      <p className="px-4 text-xs text-text-muted">{bangla ? 'Groq উত্তর দেয়। ব্যক্তিগত তথ্য শেয়ার করবেন না।' : 'Replies use Groq. Keep personal details out of chat.'}</p>
      <form onSubmit={ask} className="flex gap-2 p-3">
        <input aria-label={prompt} placeholder={prompt} value={draft} onChange={event => setDraft(event.target.value)} maxLength={300} disabled={!!pending} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-surface-hover px-3 py-2 text-sm" />
        <button type="submit" disabled={!draft.trim() || !!pending} className="rounded-lg bg-primary-500 px-3 py-2 text-sm text-white disabled:opacity-50">{bangla ? 'পাঠান' : 'Send'}</button>
      </form>
    </section>
  );
}
