import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageCircle, Minus, Send, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../lib/axios';
import { correctionError, correctionPath, describeStatus, recognizeIntent, statusLabels,
  type CorrectionFields, type CorrectionPage, type CorrectionSummary } from '../../lib/corrections';
import { assistantQuickAnswer } from '../../lib/assistantQuickAnswers';
import { assistantTranscriptText, sctnGuide } from '../../lib/sctnAssistantGuide';
import CorrectionForm from './CorrectionForm';

type ChatMessage = { speaker: 'assistant' | 'citizen'; text: string; links?: NonNullable<ReturnType<typeof sctnGuide>>['links'] };

const welcome = "Hi! I’m the SCTN Assistant. What are you curious about today? You can ask a follow-up, explore SCTN, or get help with a correction.";
const actions = ['Request information correction', 'Track my requests', 'View correction guidelines', 'Contact support'];

export default function CitizenAssistant({ onSupport, requested, onOpen, onSubmitted }: {
  onSupport: () => void;
  requested: boolean;
  onSubmitted: () => void;
  onOpen: (open: boolean) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ speaker: 'assistant', text: welcome }]);
  const [message, setMessage] = useState('');
  const [catalog, setCatalog] = useState<CorrectionFields>();
  const [fieldKey, setFieldKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<CorrectionSummary>();
  const heading = useRef<HTMLHeadingElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const conversation = useRef<{ question: string; answer: string }[]>([]);
  const field = catalog?.fields.find(item => item.field === fieldKey);

  useEffect(() => {
    if (requested) heading.current?.focus();
  }, [requested]);

  useEffect(() => {
    const viewport = transcript.current;
    const latest = log.current?.lastElementChild;
    if (!requested || !viewport || !latest) return;
    const visible = viewport.getBoundingClientRect();
    const message = latest.getBoundingClientRect();
    if (message.top < visible.top || message.height + 24 > viewport.clientHeight) {
      viewport.scrollTop += message.top - visible.top - 12;
    } else if (message.bottom + 12 > visible.bottom) {
      viewport.scrollTop += message.bottom - visible.bottom + 12;
    }
  }, [messages, requested]);

  const reply = (text: string, links?: ChatMessage['links']) => setMessages(previous => [...previous.slice(-14), { speaker: 'assistant', text, links }]);

  const remember = (question: string, answer: string) => {
    // Keep public help and general chat separate from authenticated correction results.
    conversation.current = [...conversation.current.slice(-2), { question, answer: answer.slice(0, 800) }];
  };

  const loadCatalog = async (key?: string) => {
    const { data } = await api.get<CorrectionFields>(`${correctionPath(false)}/fields`);
    setCatalog(data);
    setFieldKey(key);
    const selected = data.fields.find(item => item.field === key);
    reply(selected ? `I can help you request a correction to your ${selected.label.toLowerCase()}.` : 'Which information would you like to correct? Choose a field below.');
  };

  const respond = async (text: string) => {
    if (!text.trim() || busy) return;
    setMessage('');
    setError('');
    const intent = recognizeIntent(text);
    const answer = intent.type === 'private' ? undefined : assistantQuickAnswer(text);
    const userText = assistantTranscriptText(text);
    setMessages(previous => [...previous.slice(-14), { speaker: 'citizen', text: userText }]);
    const guide = intent.type === 'private' || intent.type === 'tracking' ? undefined : sctnGuide(text);
    if (guide) {
      remember(userText, guide.text);
      reply(guide.text, guide.links);
      return;
    }
    if (answer && intent.type !== 'tracking' && intent.type !== 'guidelines') {
      remember(userText, answer);
      reply(answer);
      return;
    }
    setBusy(true);
    try {
      switch (intent.type) {
        case 'correction':
          setSaved(undefined);
          await loadCatalog(intent.field);
          break;
        case 'tracking': {
          const path = correctionPath(false);
          const request = intent.id
            ? (await api.get<CorrectionSummary>(`${path}/${intent.id}`)).data
            : (await api.get<CorrectionPage>(path, { params: { field: intent.field, status: intent.status } })).data.items[0];
          reply(request ? `${describeStatus(request)} Reference: ${request.id}` : 'No matching correction requests were found.');
          break;
        }
        case 'guidelines':
          reply('Choose a field, enter the corrected value and explain why it should change. You can attach one PDF, JPG or PNG up to 2 MB. Check the summary before submitting it for administrative review.');
          break;
        case 'support':
          onSupport();
          break;
        case 'private':
          reply('Keep full NID numbers, passwords, OTPs, and biometrics out of chat. Use the official SCTN correction form for identity checks.');
          break;
        case 'unsupported':
          reply('This field is not available through the assistant. Use Contact support for help with other records.');
          break;
        case 'clarify': {
          const question = text.trim();
          const { data } = await api.post<{ answer: string }>('/assistant/answer', { question, history: conversation.current });
          remember(question, data.answer);
          reply(data.answer);
          break;
        }
      }
    } catch (err) {
      setError(correctionError(err, 'The assistant could not load your information. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`${correctionPath(false)}/demo-verification`);
      await loadCatalog(fieldKey);
      reply('Simulated verification completed for this demo session.');
    } catch (err) {
      setError(correctionError(err, 'Verification could not be completed. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const close = (reset: boolean) => {
    onOpen(false);
    if (reset) {
      conversation.current = [];
      setCatalog(undefined);
      setFieldKey(undefined);
      setSaved(undefined);
      setError('');
      setMessage('');
      setMessages([{ speaker: 'assistant', text: welcome }]);
    }
    launcher.current?.focus();
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 md:bottom-6 md:left-auto md:right-48">
      <button ref={launcher} type="button" className="correction-primary gap-2 shadow-xl"
        aria-expanded={requested} aria-controls="sctn-assistant" onClick={() => requested ? close(false) : onOpen(true)}>
        <MessageCircle size={18} /> SCTN Assistant
      </button>
      <section id="sctn-assistant" hidden={!requested} aria-labelledby="assistant-title"
        className="assistant-panel absolute bottom-full left-0 mb-3 h-[min(36rem,calc(100dvh-6rem))] w-[min(26rem,calc(100vw-2rem))] flex-col rounded-2xl border border-text/15 bg-surface shadow-2xl md:left-auto md:right-0"
        onKeyDown={event => { if (event.key === 'Escape' && !busy) close(false); }}>
        <header className="flex items-center gap-2 border-b border-text/15 p-3">
          <h2 id="assistant-title" ref={heading} tabIndex={-1} className="mr-auto font-semibold">SCTN Assistant</h2>
          <button className="correction-button px-2" aria-label="Minimize assistant" onClick={() => close(false)}><Minus size={16} /></button>
          <button className="correction-button px-2" aria-label="Close assistant" disabled={busy} onClick={() => close(true)}><X size={16} /></button>
        </header>
        <div ref={transcript} tabIndex={0} aria-label="Assistant conversation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 text-sm">
          <div ref={log} role="log" aria-live="polite" className="space-y-2">
            {messages.map((item, index) => (
              <p key={index} className={`max-w-[95%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-xl px-3 py-2 ${item.speaker === 'assistant' ? 'bg-background' : 'ml-auto w-fit bg-primary-500/15'}`}>
                {item.text}
                {item.links?.length ? (
                  <span className="mt-2 flex flex-wrap gap-2">
                    {item.links.map(link => (
                      <Link key={link.to} to={link.to} className="correction-button bg-surface text-xs"
                        onClick={() => close(false)}>{link.label}</Link>
                    ))}
                  </span>
                ) : null}
              </p>
            ))}
          </div>
          <div className="my-3 flex flex-wrap gap-2">
            {actions.map(action => <button key={action} type="button" className="correction-button text-xs" disabled={busy} onClick={() => void respond(action)}>{action}</button>)}
          </div>
          {busy && <p className="my-2 animate-pulse text-text-muted" role="status">Assistant is checking…</p>}
          {error && <p className="my-2 text-danger-400" role="alert">{error}</p>}
          {catalog && !saved && (
            <label className="mb-3 block space-y-1">
              <span>Information to correct</span>
              <select className="correction-input" value={fieldKey ?? ''} disabled={busy} onChange={event => { setFieldKey(event.target.value || undefined); setError(''); }}>
                <option value="">Choose a field</option>
                {catalog.fields.map(item => <option key={item.field} value={item.field}>{item.label}</option>)}
              </select>
            </label>
          )}
          {field && !field.available && (
            <div className="space-y-2 rounded-xl bg-warning-500/10 p-3">
              {catalog?.demoAvailable ? <>
                <p>This sensitive field requires a demo verification step. This simulation is for synthetic demo accounts and provides no real identity assurance.</p>
                <button className="correction-button" disabled={busy} onClick={() => void verify()}>Simulate demo verification</button>
              </> : <p>This field requires additional identity verification. Contact support for assistance.</p>}
            </div>
          )}
          {field?.available && catalog && !saved && <CorrectionForm key={field.field} field={field} citizenReference={catalog.citizenReference}
            onSubmitted={request => { setSaved(request); setCatalog(undefined); setFieldKey(undefined); onSubmitted(); }} />}
          {saved && <div role="status" className="space-y-2 rounded-xl bg-success-500/10 p-3">
            <p className="font-semibold">Your correction request was submitted.</p>
            <p className="break-all">{saved.id}</p>
            <p>{statusLabels[saved.status]}</p>
            <Link to="/citizen/corrections" className="underline" onClick={() => close(false)}>View My Correction Requests</Link>
          </div>}
        </div>
        <p className="px-3 pt-2 text-xs text-text-muted">General chat uses Groq. Keep personal details out of chat.</p>
        <form className="flex gap-2 border-t border-text/15 p-3" onSubmit={(event: FormEvent) => { event.preventDefault(); void respond(message); }}>
          <input className="correction-input min-w-0" aria-label="Message to the assistant" placeholder="Ask a question or follow up" maxLength={300}
            value={message} onChange={event => setMessage(event.target.value)} />
          <button className="correction-primary px-3" aria-label="Send message" disabled={busy || !message.trim()}><Send size={17} /></button>
        </form>
      </section>
    </div>
  );
}
