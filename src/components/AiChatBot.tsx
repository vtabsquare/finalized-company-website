import React, { useState, useEffect, useRef } from 'react';
import { Bot, X, Send, ArrowRight, Minimize2, Maximize2, ThumbsUp, ThumbsDown, Mail, Phone, RotateCcw } from 'lucide-react';
import { Product } from '../types';

/**
 * The VTAB Square website assistant. Answers come from the server (/api/chat), which
 * reads the live product list and the site's own content; see server/chat/.
 */

interface AiChatBotProps {
  onScheduleDemo: (interestProduct?: string) => void;
  onSelectProduct: (product: Product) => void;
  onNavigateTab: (tabId: any) => void;
  /** The live product list, so "See Details" buttons open the right page. */
  products?: Product[];
  /** Kept for compatibility; the assistant no longer opens the sandbox. */
  onOpenSandbox?: () => void;
  isLightMode?: boolean;
}

type ChatAction =
  | { type: 'open_product'; label: string; productId: string; section?: 'video' | 'demo' | 'how' }
  | { type: 'send_enquiry'; label: string; interest: string }
  | { type: 'book_demo'; label: string; interest: string }
  | { type: 'open_page'; label: string; path: string }
  | { type: 'contact'; label: string };

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  time: string;
  actions?: ChatAction[];
  /** Server id, for ratings. Absent on local messages. */
  messageId?: string;
  rating?: 'up' | 'down';
  kind?: 'contact' | 'error' | 'enquiry';
  /** For an enquiry form: what the visitor is interested in. */
  interest?: string;
  /** For an enquiry form: set once it has been sent. */
  sent?: boolean;
}

/** Where on a See Details page each media section is. */
const SECTION_ID: Record<string, string> = { demo: 'ps-demo', how: 'ps-how' };

/** Waits for a section of the newly opened product page, then scrolls to it. */
function scrollToSection(id: string) {
  const started = Date.now();
  const attempt = () => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => { if (Math.abs(el.getBoundingClientRect().top) > 120) el.scrollIntoView({ block: 'start' }); }, 900);
    } else if (Date.now() - started < 4000) setTimeout(attempt, 120);
  };
  setTimeout(attempt, 150);
}

/** The short form shown in the chat when the visitor agrees to send an enquiry to the team. */
function EnquiryForm({ interest, recent, isLightMode, onSent }: {
  interest: string; recent: string[]; isLightMode: boolean; onSent: (name: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle');
  const field = `w-full px-2.5 py-2 rounded-lg text-[11px] border outline-none focus:border-blue-500 ${
    isLightMode ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900/80 border-white/15 text-slate-100'
  }`;
  const valid = name.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || state === 'sending') return;
    setState('sending');
    const message = [
      'Enquiry from the website assistant',
      `Interested in: ${interest}`,
      company.trim() && `Company: ${company.trim()}`,
      phone.trim() && `Phone: ${phone.trim()}`,
      note.trim() && `Note: ${note.trim()}`,
      recent.length ? `\nQuestions asked in the chat:\n${recent.map(q => `- ${q}`).join('\n')}` : '',
    ].filter(Boolean).join('\n');
    try {
      const { sendContactInquiryEmails } = await import('../lib/brevoService');
      const { success } = await sendContactInquiryEmails(name.trim(), email.trim(), message);
      if (!success) throw new Error('not sent');
      onSent(name.trim().split(/\s+/)[0]);
    } catch {
      setState('error');
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-2" aria-label="Send your enquiry to the team">
      <p className="text-[10px] text-slate-400">About: <strong>{interest}</strong></p>
      <input className={field} placeholder="Your name *" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required />
      <input className={field} placeholder="Work email *" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
      <div className="flex gap-2">
        <input className={field} placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} autoComplete="organization" />
        <input className={field} placeholder="Phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" />
      </div>
      <textarea className={`${field} resize-none`} rows={2} placeholder="Anything to add? (optional)" value={note} onChange={e => setNote(e.target.value)} />
      {state === 'error' && <p className="text-[10px] text-red-400">It could not be sent. Please email {EMAIL} or call {PHONE}.</p>}
      <button type="submit" disabled={!valid || state === 'sending'}
        className="w-full py-2 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
        {state === 'sending' ? 'Sending…' : 'Send to the Team'}
      </button>
    </form>
  );
}

const EMAIL = 'Information@vtabsquare.com';
const PHONE = '+91 99625 97975';
const STORAGE_KEY = 'vtab_chat_v2';
const SESSION_KEY = 'vtab_chat_session';

const STARTERS = [
  'What do you offer?',
  'Move from Tableau or QlikView to Power BI',
  'SQL Server to Databricks migration',
  'Show me your AI agents',
  'How does pricing work?',
  'Talk to a person',
];

const WELCOME: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text:
    "Hi, I'm the VTAB Square assistant. Ask me anything about our data and BI migrations, Power BI reporting, AI agents or business applications, or tell me what you're trying to fix.",
  time: '',
};

/** Site paths that map to a tab of the single-page app; anything else loads the page. */
const TAB_FOR_PATH: Record<string, string> = {
  '/': 'home',
  '/solutions': 'solutions',
  '/careers': 'careers',
  '/contact': 'contact',
  '/about': 'about',
  '/#section-bi-dashboards': 'bi-dashboards',
  '/#ai-agents-section': 'agents',
};

const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function sessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) { id = newId(); sessionStorage.setItem(SESSION_KEY, id); }
    return id;
  } catch {
    return newId();
  }
}

function loadMessages(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) && saved.length ? saved : [WELCOME];
  } catch {
    return [WELCOME];
  }
}

/** Bold and links inside one line. Only site paths and the company email become links. */
function renderInline(text: string, onLink: (href: string) => void, keyBase: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<strong key={`${keyBase}-b${i++}`} className="font-semibold">{m[1]}</strong>);
    else {
      const href = m[3];
      if (href.startsWith('/') || href.toLowerCase().startsWith('mailto:')) {
        parts.push(
          <a
            key={`${keyBase}-a${i++}`}
            href={href}
            onClick={e => { if (href.startsWith('/')) { e.preventDefault(); onLink(href); } }}
            className="underline underline-offset-2 text-blue-400 hover:text-blue-300"
          >
            {m[2]}
          </a>,
        );
      } else parts.push(m[2]);
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Paragraphs and bullet or numbered lists. */
function RichText({ text, onLink }: { text: string; onLink: (href: string) => void }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split('\n');
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? 'ol' : 'ul';
    blocks.push(
      <Tag key={`l${blocks.length}`} className={`${list.ordered ? 'list-decimal' : 'list-disc'} pl-4 space-y-1`}>
        {list.items.map((it, j) => <li key={j}>{renderInline(it, onLink, `l${blocks.length}-${j}`)}</li>)}
      </Tag>,
    );
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] }; }
      list.items.push((bullet || numbered)![1]);
      continue;
    }
    flush();
    if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{renderInline(line, onLink, `p${blocks.length}`)}</p>);
  }
  flush();
  return <div className="space-y-2">{blocks}</div>;
}

/** Cuts a partly revealed reply so an unfinished link or bold mark never shows as raw symbols. */
function tidyPartial(text: string): string {
  let t = text;
  const open = t.lastIndexOf('[');
  if (open >= 0 && t.indexOf(')', open) === -1) t = t.slice(0, open);
  if ((t.match(/\*\*/g) || []).length % 2) t += '**';
  return t;
}

/** Shows a reply word by word, like a model writing it, then calls onDone. */
function TypingReply({ text, onLink, onProgress, onDone }: {
  text: string; onLink: (href: string) => void; onProgress: () => void; onDone: () => void;
}) {
  const parts = React.useMemo(() => text.split(/(\s+)/), [text]);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onDone(); return; }
    // About 2.5 seconds at most, however long the answer is.
    const step = Math.max(2, Math.ceil(parts.length / 80));
    const timer = window.setInterval(() => {
      setCount(c => {
        const next = Math.min(parts.length, c + step);
        if (next >= parts.length) { window.clearInterval(timer); window.setTimeout(onDone, 0); }
        return next;
      });
    }, 30);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts]);
  useEffect(() => { onProgress(); }, [count, onProgress]);
  const shown = tidyPartial(parts.slice(0, count).join(''));
  return (
    <div className="relative">
      <RichText text={shown} onLink={onLink} />
      <span className="inline-block w-1.5 h-3 ml-0.5 align-middle bg-blue-400 animate-pulse rounded-sm" aria-hidden="true" />
    </div>
  );
}

export const AiChatBot: React.FC<AiChatBotProps> = ({
  onScheduleDemo,
  onSelectProduct,
  onNavigateTab,
  products = [],
  isLightMode = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  // The reply that is still being written out on screen; its buttons appear when it finishes.
  const [writingId, setWritingId] = useState<string | null>(null);
  const finishWriting = React.useCallback(() => setWritingId(null), []);
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [suggestions, setSuggestions] = useState<string[]>(STARTERS);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30))); } catch { /* storage full or blocked */ }
  }, [messages]);

  const scrollToEnd = React.useCallback(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, []);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      // On phones, focusing would open the keyboard after every reply.
      if (window.matchMedia?.('(pointer: fine)').matches) inputRef.current?.focus();
    }
  }, [isOpen, isMinimized, messages, isTyping, writingId]);

  const openPath = (path: string) => {
    const productMatch = path.match(/^\/architecture\/([^/?#]+)/);
    if (productMatch) {
      const product = products.find(p => p.id === decodeURIComponent(productMatch[1]));
      if (product) { onSelectProduct(product); setIsOpen(false); return; }
      window.location.href = path;
      return;
    }
    const tab = TAB_FOR_PATH[path];
    if (tab) { onNavigateTab(tab); setIsOpen(false); return; }
    window.location.href = path;
  };

  const runAction = (action: ChatAction) => {
    if (action.type === 'open_product') {
      openPath(`/architecture/${action.productId}`);
      if (action.section && SECTION_ID[action.section]) scrollToSection(SECTION_ID[action.section]);
      else window.scrollTo({ top: 0 });
    }
    else if (action.type === 'send_enquiry') {
      // One open form at a time.
      setMessages(prev => [...prev.filter(m => !(m.kind === 'enquiry' && !m.sent)), {
        id: newId(), sender: 'bot', time: now(), kind: 'enquiry', interest: action.interest,
        text: 'Please share your details and our team will get back to you.',
      }]);
    }
    else if (action.type === 'open_page') openPath(action.path);
    else if (action.type === 'book_demo') { onScheduleDemo(action.interest); setIsOpen(false); }
    else if (action.type === 'contact') {
      setMessages(prev => [...prev, {
        id: newId(), sender: 'bot', time: now(), kind: 'contact',
        text: 'You can reach our team directly. Offices in Coimbatore, India and Wausau, USA cover India and US business hours.',
        actions: [{ type: 'book_demo', label: 'Book a Call', interest: 'Talk to the team' }],
      }]);
    }
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim().slice(0, 1500);
    if (!text || isTyping) return;
    const userMsg: ChatMessage = { id: newId(), sender: 'user', text, time: now() };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput('');
    setIsTyping(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId(),
          page: window.location.pathname + window.location.hash,
          messages: history
            .filter(m => m.id !== 'welcome' && !m.kind)
            .slice(-12)
            .map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', text: m.text })),
        }),
      });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      const data = isJson ? await res.json() : null;
      if (!res.ok || !data?.reply) throw new Error(data?.error || 'unavailable');
      const replyId = newId();
      setWritingId(replyId);
      setMessages(prev => [...prev, {
        id: replyId, sender: 'bot', time: now(), text: data.reply, actions: data.actions, messageId: data.messageId,
      }]);
      setSuggestions(Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions : STARTERS);
    } catch (e) {
      const msg = e instanceof Error && e.message !== 'unavailable' && !e.message.startsWith('Failed') ? e.message : '';
      setMessages(prev => [...prev, {
        id: newId(), sender: 'bot', time: now(), kind: 'error',
        text: msg || "Sorry, I can't answer right now. Our team can help straight away by email or phone.",
        actions: [{ type: 'contact', label: 'Contact the Team' }, { type: 'book_demo', label: 'Book a Demo', interest: text.slice(0, 120) }],
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const rate = (msg: ChatMessage, rating: 'up' | 'down') => {
    if (!msg.messageId || msg.rating) return;
    setMessages(prev => prev.map(m => (m.id === msg.id ? { ...m, rating } : m)));
    fetch('/api/chat/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId: msg.messageId, rating }),
    }).catch(() => {});
  };

  const restart = () => {
    setMessages([WELCOME]);
    setSuggestions(STARTERS);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  };

  const bubbleBot = isLightMode
    ? 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'
    : 'bg-white/5 text-slate-200 rounded-tl-none border border-white/10';
  const actionBtn = isLightMode
    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
    : 'bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-400/30';

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
      {isOpen && (
        <div
          role="dialog"
          aria-label="VTAB Square Assistant"
          className={`pointer-events-auto mb-4 w-[92vw] sm:w-[420px] rounded-2xl shadow-2xl border transition-all duration-300 overflow-hidden flex flex-col ${
            isMinimized ? 'h-16' : 'h-[min(600px,75vh)]'
          } ${
            isLightMode
              ? 'bg-white/95 text-slate-900 border-slate-200 shadow-slate-400/20 backdrop-blur-2xl'
              : 'bg-[#020612]/95 text-slate-100 border-white/15 shadow-black/80 backdrop-blur-2xl'
          }`}
        >
          {/* Header */}
          <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
            isLightMode ? 'bg-slate-100/90 border-slate-200' : 'bg-slate-900/90 border-white/10'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white shadow-md">
                  <Bot className="w-4 h-4" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight">VTAB Square Assistant</h4>
                <p className="text-[10px] text-slate-400">Answers from our current products and services</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={restart} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer" title="Start a New Conversation" aria-label="Start a new conversation">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setIsMinimized(!isMinimized)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer" title={isMinimized ? 'Expand Chat' : 'Minimize Chat'} aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}>
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors cursor-pointer" title="Close Assistant" aria-label="Close assistant">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans" aria-live="polite">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.time && (
                      <div className="flex items-center gap-1 mb-1 text-[10px] text-slate-400 px-1">
                        <span>{msg.sender === 'user' ? 'You' : 'VTAB Square'}</span>
                        <span>•</span>
                        <span>{msg.time}</span>
                      </div>
                    )}
                    <div className={`max-w-[88%] p-3.5 rounded-2xl leading-relaxed shadow-sm ${
                      msg.sender === 'user' ? 'bg-blue-600 text-white rounded-tr-none whitespace-pre-wrap' : bubbleBot
                    }`}>
                      {msg.sender === 'user' ? msg.text : msg.id === writingId ? (
                        <TypingReply text={msg.text} onLink={openPath} onProgress={scrollToEnd} onDone={finishWriting} />
                      ) : <RichText text={msg.text} onLink={openPath} />}

                      {msg.kind === 'enquiry' && !msg.sent && (
                        <EnquiryForm
                          interest={msg.interest || 'General enquiry'}
                          recent={messages.filter(m => m.sender === 'user').slice(-4).map(m => m.text.slice(0, 200))}
                          isLightMode={isLightMode}
                          onSent={first => setMessages(prev => [
                            ...prev.map(m => (m.id === msg.id ? { ...m, sent: true, text: 'Your details were sent to the team.' } : m)),
                            { id: newId(), sender: 'bot', time: now(), text: `Thank you, ${first}. Your enquiry about **${msg.interest || 'our services'}** has been sent to the VTAB Square team, and a confirmation is on its way to your email. Is there anything else I can help with?` },
                          ])}
                        />
                      )}

                      {msg.kind === 'contact' && (
                        <div className="mt-3 space-y-1.5">
                          <a href={`mailto:${EMAIL}`} className="flex items-center gap-2 text-blue-400 hover:text-blue-300"><Mail className="w-3.5 h-3.5" />{EMAIL}</a>
                          <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="flex items-center gap-2 text-blue-400 hover:text-blue-300"><Phone className="w-3.5 h-3.5" />{PHONE}</a>
                        </div>
                      )}

                      {msg.actions && msg.actions.length > 0 && msg.id !== writingId && (
                        <div className={`mt-3 pt-2.5 border-t flex flex-wrap gap-1.5 ${isLightMode ? 'border-slate-200' : 'border-white/10'}`}>
                          {msg.actions.map((a, i) => (
                            <button key={i} onClick={() => runAction(a)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${actionBtn}`}>
                              <span>{a.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {msg.messageId && msg.id !== writingId && (
                      <div className="flex items-center gap-1 mt-1 px-1 text-slate-400">
                        {msg.rating ? (
                          <span className="text-[10px]">Thanks for the feedback</span>
                        ) : (
                          <>
                            <button onClick={() => rate(msg, 'up')} className="p-1 rounded hover:text-emerald-400 cursor-pointer" aria-label="Helpful answer" title="Helpful"><ThumbsUp className="w-3 h-3" /></button>
                            <button onClick={() => rate(msg, 'down')} className="p-1 rounded hover:text-red-400 cursor-pointer" aria-label="Unhelpful answer" title="Not helpful"><ThumbsDown className="w-3 h-3" /></button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {isTyping && (
                  <div className="flex items-center gap-1.5 text-slate-400 p-2" aria-label="The assistant is writing">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:300ms]" />
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Suggested questions */}
              <div className={`p-2.5 border-t border-b overflow-x-auto flex items-center gap-1.5 scrollbar-none shrink-0 ${
                isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-black/30 border-white/5'
              }`}>
                {suggestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => send(q)}
                    disabled={isTyping}
                    className={`text-[10px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                      isLightMode
                        ? 'bg-white text-slate-700 hover:bg-blue-50 border border-slate-200'
                        : 'bg-white/5 text-slate-300 hover:bg-blue-600/30 hover:text-white border border-white/10'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className={`px-3 pt-3 pb-2 shrink-0 ${isLightMode ? 'bg-white border-t border-slate-200' : 'bg-slate-950 border-t border-white/10'}`}>
                <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); send(); }}>
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    maxLength={1500}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask about migrations, Power BI, AI agents..."
                    aria-label="Your message"
                    className={`flex-1 px-3 py-2 rounded-xl text-xs outline-none transition-all ${
                      isLightMode
                        ? 'bg-slate-100 text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:border-blue-500'
                        : 'bg-white/5 text-white placeholder:text-slate-500 border border-white/10 focus:border-blue-400'
                    }`}
                  />
                  <button type="submit" disabled={!input.trim() || isTyping} aria-label="Send" className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-all cursor-pointer shadow-md">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <p className="text-[9px] text-slate-500 mt-1.5 text-center">AI answers can contain mistakes. For quotes and commitments, please talk to our team.</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Launcher */}
      <button
        onClick={() => { setIsOpen(!isOpen); setIsMinimized(false); }}
        className={`pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-2xl transition-all duration-300 flex items-center justify-center cursor-pointer group hover:scale-110 relative ${
          isOpen
            ? 'bg-slate-900 text-white border-2 border-slate-700 shadow-blue-500/30'
            : isLightMode
              ? 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 text-white border-2 border-white shadow-xl shadow-blue-600/30'
              : 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white border-2 border-blue-400/40 shadow-blue-500/40'
        }`}
        title="Open VTAB Square Assistant"
        aria-label={isOpen ? 'Close VTAB Square Assistant' : 'Open VTAB Square Assistant'}
        id="ai-bot-launcher-btn"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-7 h-7 transition-transform group-hover:rotate-12" />}
        {!isOpen && (
          <span className={`absolute inset-0 rounded-full animate-ping opacity-25 pointer-events-none ${isLightMode ? 'bg-blue-600' : 'bg-cyan-400'}`} />
        )}
      </button>
    </div>
  );
};
