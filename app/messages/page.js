'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { api, money, timeAgo, clockTime, initials } from '@/lib/format';

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-ink-soft">Loading…</div>}>
      <MessagesInner />
    </Suspense>
  );
}

function MessagesInner() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const activeId = sp.get('c') ? Number(sp.get('c')) : null;
  const [conversations, setConversations] = useState(null);

  const loadList = useCallback(() => {
    api('GET', '/api/conversations').then((d) => setConversations(d.conversations)).catch(() => setConversations([]));
  }, []);

  useEffect(() => { if (ready && user) loadList(); }, [ready, user, loadList]);

  if (ready && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="font-semibold">Please log in to view your messages.</p>
        <Link href="/login" className="btn-primary mt-4 inline-flex">Log in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl">
      {/* Conversation list */}
      <aside className={`w-full border-r border-line md:w-80 md:shrink-0 ${activeId ? 'hidden md:block' : ''}`}>
        <h1 className="border-b border-line p-4 text-lg font-semibold">Messages</h1>
        <div className="overflow-y-auto">
          {conversations === null ? (
            <p className="p-4 text-sm text-ink-soft">Loading…</p>
          ) : conversations.length === 0 ? (
            <p className="p-4 text-sm text-ink-soft">No conversations yet. Contact a landlord on any listing to start one.</p>
          ) : (
            conversations.map((c) => {
              const otherName = user?.id === c.landlord_id ? c.tenant_name : c.landlord_name;
              return (
                <button key={c.id} onClick={() => router.push('/messages?c=' + c.id)}
                  className={`flex w-full gap-3 border-b border-line p-3 text-left hover:bg-bg-soft ${activeId === c.id ? 'bg-bg-soft' : ''}`}>
                  <img src={c.property_image || ''} alt=""
                    className="h-12 w-12 shrink-0 rounded-lg bg-bg-soft object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{otherName}</p>
                      <span className="shrink-0 text-[11px] text-ink-soft">{timeAgo(c.last_message_at || c.created_at)}</span>
                    </div>
                    <p className="truncate text-xs text-terracotta">{c.property_title}</p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-ink-soft">{c.last_message || 'No messages yet'}</p>
                      {c.unread_count > 0 && (
                        <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">{c.unread_count}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Thread */}
      <section className={`flex-1 ${activeId ? '' : 'hidden md:flex md:items-center md:justify-center'}`}>
        {activeId ? (
          <Thread key={activeId} convId={activeId} meId={user?.id} onSent={loadList} />
        ) : (
          <div className="text-center text-ink-soft">
            <p className="text-3xl">💬</p>
            <p className="mt-2 font-semibold text-ink">Your messages</p>
            <p className="text-sm">Select a conversation to start chatting.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function Thread({ convId, meId, onSent }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef();
  const countRef = useRef(0);

  const load = useCallback(async () => {
    try {
      const d = await api('GET', '/api/conversations/' + convId);
      setData(d);
      if (d.messages.length !== countRef.current) {
        countRef.current = d.messages.length;
        setTimeout(() => { boxRef.current && (boxRef.current.scrollTop = boxRef.current.scrollHeight); }, 50);
      }
    } catch {}
  }, [convId]);

  // Initial load + poll every 3s (serverless-friendly realtime)
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setBusy(true);
    try {
      if (file) {
        const fd = new FormData();
        if (text.trim()) fd.append('message', text.trim());
        fd.append('attachment', file);
        await api('POST', `/api/conversations/${convId}/messages`, fd, true);
      } else {
        await api('POST', `/api/conversations/${convId}/messages`, { message: text.trim() });
      }
      setText(''); setFile(null);
      await load();
      onSent?.();
    } catch (err) { alert(err.message); }
    setBusy(false);
  }

  if (!data) return <div className="flex h-full items-center justify-center text-ink-soft">Loading…</div>;
  const { property, other_user, messages } = data;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center gap-3 border-b border-line p-3">
        <button className="btn-ghost btn-sm md:hidden" onClick={() => router.push('/messages')}>←</button>
        {other_user.profile_picture ? (
          <img src={other_user.profile_picture} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta-light text-xs font-semibold">
            {initials(other_user.fullname)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold">{other_user.fullname}</p>
          <Link href={`/listing/${property.id}`} className="block truncate text-xs text-terracotta">
            {property.title} · {money(property.rent_price)}/mo
          </Link>
        </div>
      </div>

      <div ref={boxRef} className="flex-1 space-y-2 overflow-y-auto p-4">
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-bg-soft'}`}>
                {m.attachment_url && (
                  /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(m.attachment_url) ? (
                    <a href={m.attachment_url} target="_blank" rel="noreferrer">
                      <img src={m.attachment_url} alt="" className="mb-1 max-h-48 rounded-lg" />
                    </a>
                  ) : (
                    <a href={m.attachment_url} target="_blank" rel="noreferrer" className="underline">
                      📎 {m.attachment_name || 'Attachment'}
                    </a>
                  )
                )}
                {m.message && <p className="whitespace-pre-line">{m.message}</p>}
                <p className={`mt-0.5 text-right text-[10px] ${mine ? 'text-white/70' : 'text-ink-soft'}`}>
                  {clockTime(m.created_at)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {file && (
        <p className="flex items-center justify-between bg-bg-soft px-4 py-1.5 text-xs">
          <span>📎 {file.name}</span>
          <button onClick={() => setFile(null)}>✕</button>
        </p>
      )}

      <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
        <label className="btn-ghost btn-sm cursor-pointer">
          📎<input type="file" hidden accept="image/*,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        <input className="input flex-1 rounded-full" placeholder="Type a message…"
          value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary btn-sm rounded-full" disabled={busy}>Send</button>
      </form>
    </div>
  );
}
