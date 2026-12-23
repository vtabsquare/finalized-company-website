import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  GitCompareArrows,
  Headset,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { AiChatBotProps } from '../AiChatBot';
import { catalogue, type Item } from './catalogue';
import { RichText, type ChatAction } from './Reply';
import { Booking } from './Booking';
import { Estimate } from './Estimate';
import { intent, matches, safePath } from './logic.mjs';

const menu = [
  ['book', 'Book a demo', CalendarDays, '#63caff'],
  ['video', 'Watch a demo', CirclePlay, '#ad9cff'],
  ['roi', 'Calculate ROI', ChartNoAxesCombined, '#65e8bf'],
  ['explore', 'Explore products', Layers, '#7fb0ff'],
  ['compare', 'Compare tools', GitCompareArrows, '#f6bf69'],
  ['consult', 'Free consultation', Headset, '#fc9dbb'],
] as const;
type Task = (typeof menu)[number][0];
type Turn = {
  role: 'assistant' | 'user';
  text: string;
  actions?: ChatAction[];
  messageId?: string;
  id?: string;
};
function guide(p: Item, q: string) {
  if (
    /\b(integrations?|works? with|connectors?|tech stack|technologies)\b/i.test(q) &&
    p.story.worksWith.length
  )
    return p.title + ' works with ' + p.story.worksWith.join(', ') + '.';
  if (/\b(how (does|do)|workflow|steps|process)\b/i.test(q) && p.story.steps.length)
    return p.title + '\n' + p.story.steps.map((s, i) => i + 1 + '. ' + s.title + ' — ' + s.text).join('\n');
  if (
    /^(what (is|does)|describe|tell me about|explain|overview|features|show me the features)/i.test(q) &&
    !/cost|pricing|charge|price/i.test(q)
  )
    return (
      (p.story.about[0] || p.summary) +
      '\n' +
      p.features
        .slice(0, 4)
        .map((t) => '- ' + t)
        .join('\n')
    );
  return '';
}

const starters = ['Which tool can migrate my reports?', 'How does pricing work?', 'What can I automate?'];
const email = 'Information@vtabsquare.com';
const sessionKey = 'vtab_agent_session_v1';
function session() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) || '{}');
    if (typeof saved.sid === 'string' && Array.isArray(saved.thread)) return saved;
  } catch {}
  return { sid: crypto.randomUUID(), thread: [], selection: '' };
}

function Recording({ item }: { item: Item }) {
  const [failed, fail] = useState(false);
  const clip = item.recording;
  if (!clip || failed)
    return (
      <p>
        {failed ? 'This video could not load.' : 'There is no published recording for this selection.'}{' '}
        Request a live walkthrough with the team.
      </p>
    );
  return clip.kind === 'embed' ? (
    <iframe className="va-media" title={item.title + ' demo'} allowFullScreen src={clip.src} />
  ) : (
    <video
      className="va-media"
      controls
      playsInline
      autoPlay
      preload="metadata"
      aria-label={item.title + ' demo'}
      src={clip.src}
      onError={() => fail(true)}
    />
  );
}

function Rating({ id }: { id: string }) {
  const [state, set] = useState('');
  async function rate(rating: string) {
    set('Saving…');
    try {
      const res = await fetch('/api/chat/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, messageId: id }),
      });
      set(res.ok && (await res.json()).received ? 'Thank you' : '');
    } catch {
      set('');
    }
  }
  return state ? (
    <small>{state}</small>
  ) : (
    <div className="va-row">
      <button aria-label="Helpful" onClick={() => rate('up')}>
        <ThumbsUp size={14} />
      </button>
      <button aria-label="Not helpful" onClick={() => rate('down')}>
        <ThumbsDown size={14} />
      </button>
    </div>
  );
}
export default function Agent({
  open,
  close,
  products = [],
  onSelectProduct,
  onNavigateTab,
}: AiChatBotProps & { open: boolean; close: () => void }) {
  const items = useMemo(() => catalogue(products), [products]);
  const [initial] = useState(session);
  const sid = useRef(initial.sid);
  const [thread, history] = useState<Turn[]>(initial.thread);
  const [selection, select] = useState<string>(initial.selection || '');
  const [task, setTask] = useState<Task | null>(null);
  const [choice, choose] = useState('');
  const [other, compare] = useState('');
  const [full, expand] = useState(false);
  const [input, type] = useState('');
  const [waiting, wait] = useState(false);
  const [locked, lock] = useState(false);
  const [suggestions, suggest] = useState<string[]>(starters);
  const [search, filter] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const find = (id: string) => items.find((i) => i.id === id);
  const active = find(choice);
  const second = find(other);
  const context = find(selection);
  const visible = items.filter(
    (p) =>
      (p.title + ' ' + p.summary).toLowerCase().includes(search.trim().toLowerCase()) ||
      matches(search, [p]).length,
  );
  useEffect(() => {
    const el = dialog.current!;
    if (open && !el.open) el.showModal();
    if (!open) {
      el.querySelectorAll('video').forEach((v) => v.pause());
      el.close();
    }
  }, [open]);
  useEffect(() => {
    try {
      sessionStorage.setItem(
        sessionKey,
        JSON.stringify({ sid: sid.current, thread: thread.slice(-24), selection }),
      );
    } catch {}
  }, [thread, selection]);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = task ? 0 : feed.current.scrollHeight;
  }, [thread, task, choice, other, waiting]);
  useEffect(() => () => pending.current?.abort(), []);

  function go(next: Task | null, p?: Item, pair?: Item) {
    if (locked || pending.current) return;
    filter('');
    choose(p?.id || '');
    compare(pair?.id || '');
    if (p) select(p.id);
    if (next === 'consult') {
      close();
      void import('../../lib/consultation.mjs').then(async ({ openConsultation }) => {
        const { trackGa4Event } = await import('../../lib/ga4');
        openConsultation({ topic: p?.topic || '', success: () => trackGa4Event('generate_lead') });
      });
      return;
    }
    setTask(next);
  }
  function reset() {
    pending.current?.abort();
    pending.current = null;
    wait(false);
    go(null);
    history([]);
    type('');
    select('');
    suggest(starters);
    sid.current = crypto.randomUUID();
    try {
      sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  function navigate(path: string) {
    if (!safePath(path)) return;
    const product = products.find((p) => path === '/architecture/' + p.id);
    const route: Record<string, string> = {
      '/': 'home',
      '/solutions': 'solutions',
      '/about': 'about',
      '/careers': 'careers',
      '/contact': 'contact',
      '/#ai-agents-section': 'agents',
      '/#section-bi-dashboards': 'bi-dashboards',
    };
    close();
    if (product) onSelectProduct(product);
    else if (route[path]) onNavigateTab(route[path]);
    else window.location.assign(path);
  }
  function action(a: ChatAction, id?: string) {
    if (a.type === 'open_page') return navigate(a.path);
    if (a.type === 'open_product') {
      const p = find(a.productId);
      if (a.section === 'video' || (a.section === 'how' && p?.recording)) return go('video', p);
      if (p?.link) return navigate(p.link);
      return go('explore', p);
    }
    const p = ('interest' in a && matches(a.interest || '', items)[0]) || find(id || '');
    go(a.type === 'book_demo' ? 'book' : 'consult', p);
  }
  async function ask(raw: string) {
    const q = raw.trim().slice(0, 1500);
    if (!q || pending.current || locked) return;
    type('');
    const hits: Item[] = matches(q, items);
    const target = hits[0] || context;
    let kind = intent(q);
    if (
      kind === 'ask' &&
      task &&
      !active &&
      hits.length === 1 &&
      !/^(how|what|when|why|can|does|who)\b/i.test(q)
    )
      kind = task;
    if (kind === 'ask' && task === 'compare' && active && !second && hits[0] && hits[0] !== active) {
      go('compare', active, hits[0]);
      return;
    }
    if (kind === 'compare' && context && hits.length === 1 && context !== hits[0]) {
      go('compare', context, hits[0]);
      return;
    }
    if (kind === 'explore' && !hits.length) {
      go('explore');
      return;
    }
    if (kind !== 'ask') {
      go(kind as Task, kind === 'compare' ? hits[0] : target, hits[1]);
      return;
    }
    go(null);
    if (target) select(target.id);
    const turns: Turn[] = [...thread.slice(-22), { role: 'user', text: q }];
    history(turns);
    wait(true);
    const request = new AbortController();
    pending.current = request;
    const timer = setTimeout(() => request.abort(), 38000);
    try {
      const messages = turns.slice(-12).map(({ role, text }) => ({ role, text }));
      if (target && !hits.length && /\b(that|its?|this|they|these|those|them|these|does it)\b/i.test(q))
        messages[messages.length - 1].text = ('Regarding ' + target.title + ': ' + q).slice(0, 1500);
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: request.signal,
        body: JSON.stringify({ sessionId: sid.current, page: target?.link || location.pathname, messages }),
      });
      const data = await res.json();
      if (!res.ok || typeof data.reply !== 'string' || !data.reply.trim()) throw Error();
      if (pending.current !== request) return;
      const actions: ChatAction[] = Array.isArray(data.actions)
        ? data.actions.filter((a: any) => typeof a?.label === 'string')
        : [];
      const candidates = actions.filter((a) => a.type === 'open_product');
      const related = hits[0] || (candidates.length === 1 ? find(candidates[0].productId) : context);
      if (related) select(related.id);
      const local =
        data.mode === 'fallback' && target && (hits.length === 1 || /\b(it|this|that|its)\b/i.test(q))
          ? guide(target, q)
          : '';
      history([
        ...turns,
        {
          role: 'assistant',
          text: local || data.reply,
          actions: local ? [] : actions,
          messageId: local ? undefined : data.messageId,
          id: related?.id,
        },
      ]);
      suggest(
        Array.isArray(data.suggestions)
          ? data.suggestions.filter((s: unknown) => typeof s === 'string').slice(0, 3)
          : [],
      );
    } catch {
      if (pending.current !== request) return;
      const text = target
        ? 'From the product guide — ' +
          target.title +
          '\n' +
          (guide(target, q) || target.summary + '\n' + target.features.slice(0, 3).join(' · '))
        : 'I can’t reach the question service. You can still explore products, watch demos and estimate savings here. For help, email ' +
          email +
          '.';
      history([...turns, { role: 'assistant', text, id: target?.id }]);
      suggest([]);
    } finally {
      clearTimeout(timer);
      if (pending.current === request) {
        pending.current = null;
        wait(false);
      }
    }
  }
  const quick = (p: Item) => (
    <div className="va-row">
      <button disabled={waiting} onClick={() => go('book', p)}>
        Book a demo
      </button>
      {p.recording && <button onClick={() => go('video', p)}>Watch video</button>}
      <button onClick={() => go('roi', p)}>Estimate savings</button>
      {p.link && (
        <button onClick={() => navigate(p.link)}>
          Product page <ArrowUpRight size={14} />
        </button>
      )}
    </div>
  );
  const overview = (p: Item) => (
    <div className="va-stack va-overview" key={p.id}>
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
      {p.features.length > 0 && (
        <ul>
          {p.features.slice(0, 4).map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
      {!!p.story.worksWith.length && <p>Works with {p.story.worksWith.slice(0, 5).join(', ')}</p>}
      {quick(p)}
    </div>
  );
  const back = () => {
    if (active && task) {
      if (second) go(task, active);
      else go(task);
    } else go(null);
  };
  return (
    <dialog
      ref={dialog}
      aria-label="VTAB Square AI Agent"
      className={'va-dialog' + (full ? ' va-full' : '')}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="va-shell">
        <div className="va-top">
          <span className="va-logo">
            <Sparkles size={21} />
          </span>
          <div>
            <b>VTAB AI Agent</b>
            <small>VTAB SQUARE</small>
          </div>
          <button aria-label="New conversation" title="New conversation" disabled={locked} onClick={reset}>
            <RotateCcw />
          </button>
          <button aria-label={full ? 'Restore size' : 'Expand'} onClick={() => expand(!full)}>
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
          <button aria-label="Minimize" onClick={close}>
            <Minus />
          </button>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {task && (
          <div className="va-bar">
            <button disabled={locked} onClick={back}>
              <ChevronLeft size={16} />
              Back
            </button>
            <span>{menu.find((a) => a[0] === task)?.[1]}</span>
            <button disabled={locked} onClick={() => go(null)}>
              Menu
            </button>
          </div>
        )}
        <div ref={feed} className="va-feed">
          {!task && (
            <>
              {thread.length === 0 && (
                <div className="va-welcome">
                  <h2>
                    What would you like
                    <br />
                    to <em>explore today?</em>
                  </h2>
                  <p>Choose a task or tell me about your project.</p>
                </div>
              )}
              <div className="va-menu">
                {menu.map(([k, title, Icon, color]) => (
                  <button
                    key={k}
                    disabled={waiting}
                    onClick={() => go(k, k === 'consult' ? context : undefined)}
                  >
                    <Icon color={color} size={21} />
                    {title}
                    <ChevronRight size={14} />
                  </button>
                ))}
              </div>
              <div role="log" aria-live="polite">
                {thread.map((turn, i) =>
                  turn.role === 'user' ? (
                    <div className="va-user" key={i}>
                      {turn.text}
                    </div>
                  ) : (
                    <div key={i} className="va-answer">
                      <RichText text={turn.text} onLink={navigate} />
                      <div className="va-row">
                        {turn.actions?.map((a, j) => (
                          <button key={j} disabled={waiting} onClick={() => action(a, turn.id)}>
                            {a.label}
                          </button>
                        ))}
                      </div>
                      {turn.messageId && <Rating id={turn.messageId} />}
                    </div>
                  ),
                )}
                {waiting && <p role="status">Checking the catalogue…</p>}
              </div>
              {!waiting && context && (
                <div className="va-stack">
                  <b>{context.title}</b>
                  {quick(context)}
                </div>
              )}
              {!waiting && suggestions.length > 0 && (
                <div className="va-prompts">
                  <small>{thread.length ? 'FOLLOW-UP QUESTIONS' : 'TRY ASKING'}</small>
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => ask(s)}>
                      {s} <ArrowUpRight size={15} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {task && (!active || (task === 'compare' && !second)) && (
            <div className="va-stack">
              {task === 'book' && <small>DEMO · 1 OF 3</small>}
              <h2>{active ? 'Compare ' + active.title + ' with…' : 'Select an accelerator'}</h2>
              {task === 'video' && <p>Choose a recording to play it here.</p>}
              <input
                type="search"
                aria-label="Find a product"
                placeholder="Search products and services"
                value={search}
                onChange={(e) => filter(e.target.value)}
              />
              {visible
                .filter((p) => p !== active)
                .sort((a, b) => (task === 'video' ? Number(!!b.recording) - Number(!!a.recording) : 0))
                .map((p) => (
                  <button
                    className="va-item"
                    key={p.id}
                    onClick={() => (active ? go(task, active, p) : go(task, p))}
                  >
                    {task === 'video' && p.recording ? <CirclePlay size={20} /> : <Layers size={18} />}
                    <span>
                      {p.title}
                      {task === 'video' && !p.recording && <small>Live walkthrough by request</small>}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              {!visible.some((p) => p !== active) && (
                <p>No match. Try a product name, or ask a question below.</p>
              )}
            </div>
          )}
          {active && task === 'book' && <Booking key={active.id} item={active} lock={lock} />}
          {active && task === 'video' && (
            <div className="va-stack">
              <h2>{active.title}</h2>
              {open && <Recording key={active.id} item={active} />}
              <p>{active.summary}</p>
              <button className="va-primary" onClick={() => go('book', active)}>
                Book a live demo
              </button>
              <button onClick={() => go('roi', active)}>Calculate ROI</button>
            </div>
          )}
          {active && task === 'roi' && (
            <Estimate key={active.id} item={active} book={() => go('book', active)} />
          )}
          {active && task === 'explore' && (
            <div className="va-stack">
              {overview(active)}
              <button onClick={() => go('compare', active)}>Compare with another product</button>
            </div>
          )}
          {active && second && task === 'compare' && (
            <div className="va-stack">
              {overview(active)}
              {overview(second)}
            </div>
          )}
        </div>
        <form
          className="va-compose"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
        >
          <input
            aria-label="Ask VTAB"
            placeholder="Ask about a product or task…"
            maxLength={1500}
            value={input}
            onChange={(e) => type(e.target.value)}
            disabled={locked}
          />
          <button aria-label="Send question" disabled={!input.trim() || waiting || locked}>
            <ArrowUp size={19} />
          </button>
        </form>
      </div>
    </dialog>
  );
}
