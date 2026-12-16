'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { maxContextMessages, maxPromptLength } from './chat-message';
import type { ChatMessage } from './chat-message';
import { Icon } from './icons';
import { chatStorageKey, chatTitle, readChats } from './chat-library';
import type { Chat } from './chat-library';
import { SidebarChats } from './sidebar-chats';
import { cropSeasons, isCropSeason } from './crops';
import type { CropSeason } from './crops';
import { CropPlanner } from './crop-planner/planner';

const shortcuts = [
  ['Gift Tracker', 'Can you help me plan gifts for villagers?', 'mail'],
  ['Fishing Guide', 'Where should I fish this season?', null],
] as const;

const greetings = [
  'Good to see you, farmer!',
  'What’s on the farm today?',
  'Back in the valley?',
  'What are we growing?',
];

type WorkspaceView = 'chat' | 'history' | 'planner';

export function Workspace({ initialView = 'chat' }: { initialView?: WorkspaceView }) {
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarPreview, setSidebarPreview] = useState(false);
  const [view, setView] = useState<WorkspaceView>(initialView);
  const [chats, setChats] = useState<Chat[]>([]);
  const [chatsLoaded, setChatsLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [activeId, setActiveId] = useState<string>();
  const [prompt, setPrompt] = useState('');
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[] | null>(null);
  const [pending, setPending] = useState<{ chatId: string; text: string }>();
  const sending = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const sidebarMenu = useRef<HTMLButtonElement>(null);
  const sidebarClose = useRef<HTMLButtonElement>(null);
  const focusSidebarToggle = useRef(false);
  const previewCloseTimer = useRef<number | undefined>(undefined);
  const followLatest = useRef(true);
  const sidebarOpen = sidebarPinned || sidebarPreview;
  const activeChat = chats.find((chat) => chat.id === activeId);
  const conversationOpen = view === 'chat' && Boolean(activeChat);
  const pendingText = pending?.chatId === activeChat?.id ? pending?.text : undefined;
  const matches = chats.filter((chat) =>
    chatTitle(chat).toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    setChats(readChats());
    setChatsLoaded(true);
  }, []);

  useEffect(() => {
    if (!chatsLoaded) return;
    try {
      localStorage.setItem(chatStorageKey, JSON.stringify(chats));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [chats, chatsLoaded]);

  useEffect(() => {
    if (!conversationOpen) return;
    const page = document.documentElement;

    function trackScroll() {
      followLatest.current = page.scrollHeight - page.clientHeight - page.scrollTop < 24;
    }

    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => window.removeEventListener('scroll', trackScroll);
  }, [conversationOpen]);

  useLayoutEffect(() => {
    followLatest.current = true;
    if (view !== 'chat' || !activeId) window.scrollTo(0, 0);
  }, [activeId, view]);

  useLayoutEffect(() => {
    if (!conversationOpen || !followLatest.current) return;
    const page = document.documentElement;
    page.scrollTop = page.scrollHeight;
  }, [activeId, activeChat?.messages, activeChat?.error, conversationOpen, pendingText, sidebarPinned]);

  useLayoutEffect(() => {
    if (!focusSidebarToggle.current) return;
    focusSidebarToggle.current = false;
    (sidebarPinned ? sidebarClose : sidebarMenu).current?.focus({ preventScroll: true });
  }, [sidebarPinned]);

  useEffect(() => {
    if (!sidebarPreview) return;

    function dismissPreview(event: KeyboardEvent) {
      if (event.key !== 'Escape' || document.activeElement?.closest('dialog[open]')) return;
      if (document.activeElement?.closest('#navigation-drawer')) sidebarMenu.current?.focus({ preventScroll: true });
      setSidebarPreview(false);
    }

    window.addEventListener('keydown', dismissPreview);
    return () => {
      window.removeEventListener('keydown', dismissPreview);
      window.clearTimeout(previewCloseTimer.current);
    };
  }, [sidebarPreview]);

  function toggleSidebar() {
    focusSidebarToggle.current = true;
    setSidebarPreview(false);
    setSidebarPinned((pinned) => !pinned);
  }

  function openChat(id?: string) {
    followLatest.current = true;
    if (id === undefined) setGreetingIndex((current) => (current + 1) % greetings.length);
    setActiveId(id);
    setView('chat');
    setPrompt('');
    setSelected(null);
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || sending.current) return;

    followLatest.current = true;
    const chat: Chat = {
      ...activeChat,
      id: activeChat?.id ?? crypto.randomUUID(),
      messages: [...(activeChat?.messages ?? []), { role: 'user', content: message }],
      updatedAt: Date.now(),
    };
    setChats((previous) => [chat, ...previous.filter(({ id }) => id !== chat.id)]);
    setActiveId(chat.id);
    setPrompt('');
    void generateReply(chat);
  }

  async function generateReply(chat: Chat) {
    if (sending.current) return;
    sending.current = true;
    setPending({ chatId: chat.id, text: '' });
    setChats((previous) => previous.map((item) => item.id === chat.id ? { ...item, error: undefined } : item));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chat.messages.slice(-maxContextMessages) }),
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error ?? 'The chat server could not respond.');
      }
      if (!response.body) throw new Error('The chat server returned an empty response.');

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = '';
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        text += chunk.value;
        setPending({ chatId: chat.id, text });
      }
      if (!text.trim()) throw new Error('Ollama returned no reply. Check that the model can run, then retry.');

      const reply: ChatMessage = { role: 'assistant', content: text };
      const reference = response.headers.get('X-Junimo-Reference');
      if (isCropSeason(reference)) reply.reference = reference;
      setChats((previous) => previous.map((item) => item.id === chat.id
        ? { ...item, messages: [...item.messages, reply] }
        : item));
    } catch (error) {
      const message = error instanceof TypeError
        ? 'The connection was interrupted. Check that the app and Ollama are running, then retry.'
        : error instanceof Error ? error.message : 'The reply failed. Try again.';
      setChats((previous) => previous.map((item) => item.id === chat.id ? { ...item, error: message } : item));
    } finally {
      sending.current = false;
      setPending(undefined);
    }
  }

  function deleteSelected() {
    if (!selected?.length) return;
    setChats((previous) => previous.filter(({ id }) => !selected.includes(id)));
    if (activeId && selected.includes(activeId)) setActiveId(undefined);
    setSelected(null);
  }

  const composer = (
    <form className="composer" onSubmit={submitPrompt}>
      <input
        ref={input}
        aria-label="Message"
        value={prompt}
        maxLength={maxPromptLength}
        onChange={(event) => setPrompt(event.target.value)}
        placeholder={activeChat ? 'Ask something…' : 'What’s the best crop to plant in the Summer?'}
      />
      {prompt.trim() && (
        <button type="submit" className="send" aria-label="Send message" disabled={Boolean(pending)}><Icon name="send" /></button>
      )}
    </form>
  );

  return (
    <div className="workspace">
      {sidebarPinned && <button type="button" className="sidebar-backdrop" aria-label="Dismiss sidebar" onClick={toggleSidebar} />}
      <div className={sidebarPinned ? 'sidebar-pinned' : undefined}
        onPointerEnter={() => window.clearTimeout(previewCloseTimer.current)}
        onPointerLeave={() => {
          if (!sidebarPreview) return;
          previewCloseTimer.current = window.setTimeout(() => {
            if (document.activeElement?.closest('dialog[open]')) return;
            if (document.activeElement?.closest('#navigation-drawer')) sidebarMenu.current?.focus({ preventScroll: true });
            setSidebarPreview(false);
          }, 180);
        }}>
        <aside className="sidebar sidebar-rail" aria-label="Menu" inert={sidebarPinned}>
          <button type="button" className="nav-button" ref={sidebarMenu} aria-expanded={sidebarPreview}
            aria-controls="navigation-drawer" aria-label={sidebarPreview ? 'Keep sidebar open' : 'Open sidebar'} title="Menu"
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setSidebarPreview(true); }}
            onClick={toggleSidebar}><Icon name="menu" /></button>
        </aside>
        <aside id="navigation-drawer"
          className={`sidebar sidebar-drawer${sidebarOpen ? ' sidebar-open' : ''}${sidebarPreview ? ' sidebar-preview' : ''}`}
          aria-label="Navigation" inert={!sidebarOpen}>
          <div className="sidebar-header">
            <button type="button" className="sidebar-title" aria-label="Junimo Assistant — New chat" onClick={() => openChat()}>
              <span className="sidebar-title-accent">Junimo</span><br />Assistant
            </button>
            {sidebarPinned && <button type="button" className="nav-button" ref={sidebarClose} aria-label="Close sidebar"
              aria-controls="navigation-drawer" aria-expanded={true} onClick={toggleSidebar}><Icon name="collapse" /></button>}
          </div>
          <button type="button" className="nav-button" aria-label="New chat" aria-current={(view === 'chat' && !activeChat) || undefined}
            onClick={() => openChat()}>
            <Icon name="add" />New chat
          </button>
          <button type="button" className="nav-button" aria-label="Chats" aria-current={view === 'history' || undefined}
            onClick={() => {
              setView('history');
              setSearch('');
            }}><Icon name="chat" />Chats</button>
          <button type="button" className="nav-button" aria-label="Crop Planner" aria-current={view === 'planner' || undefined}
            onClick={() => setView('planner')}>
            <Icon name="calendar" />Crop Planner
          </button>
          <SidebarChats key={sidebarOpen ? 'open' : 'closed'} chats={chats}
            activeId={view === 'chat' ? activeId : undefined} onOpen={openChat}
            onUpdate={(id, changes) => setChats((previous) => previous.map((chat) => chat.id === id ? { ...chat, ...changes } : chat))} />
          {storageError && <p role="status">Chat changes could not be saved in this browser.</p>}
        </aside>
      </div>

      <CropPlanner hidden={view !== 'planner'} onBack={() => setView('chat')} />
      {view === 'planner' ? null : view === 'history' ? (
        <main className="history">
          <header className="history-header">
            <h1>Chats</h1>
            <div className="actions">
              {selected ? (
                <>
                  <span aria-live="polite">{selected.length} selected</span>
                  <button type="button" onClick={() => setSelected([...new Set([...selected, ...matches.map(({ id }) => id)])])} disabled={!matches.length}>Select All</button>
                  <button type="button" onClick={deleteSelected} disabled={!selected.length}>Delete</button>
                  <button type="button" onClick={() => setSelected(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setSelected([])} disabled={!chats.length}>Select</button>
                  <button type="button" onClick={() => openChat()}>New chat</button>
                </>
              )}
            </div>
          </header>
          <section className="history-panel" aria-label="Chat history">
            <label className="search"><Icon name="search" /><input type="search" aria-label="Search chats" placeholder="Search chats…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            {matches.length ? (
              <ul className="chat-list">
                {matches.map((chat) => (
                  <li key={chat.id}>
                    {selected ? (
                      <label><input type="checkbox" checked={selected.includes(chat.id)} onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected(checked ? [...selected, chat.id] : selected.filter((id) => id !== chat.id));
                      }} />{chatTitle(chat)}</label>
                    ) : <button type="button" onClick={() => openChat(chat.id)}>{chatTitle(chat)}</button>}
                    <time dateTime={new Date(chat.updatedAt).toISOString()}>{new Date(chat.updatedAt).toLocaleDateString('en-US', { dateStyle: 'long' })}</time>
                  </li>
                ))}
              </ul>
            ) : <p className="empty">{chats.length ? 'No chats match your search.' : 'Your chats will appear here.'}</p>}
          </section>
        </main>
      ) : activeChat ? (
        <main className="conversation" aria-labelledby="conversation-title">
          <header className="conversation-header">
            <h1 id="conversation-title" title={chatTitle(activeChat)}>
              {chatTitle(activeChat)}
            </h1>
            <div className="conversation-divider" aria-hidden="true">
              <span className="junimo" />
            </div>
          </header>
          <div className="messages" role="region" aria-label="Chat messages">
            {activeChat.messages.map((message, index) => {
              const season: CropSeason | undefined = message.reference === 'spring-crops' ? 'spring' : message.reference;
              const reference = isCropSeason(season) ? cropSeasons[season] : undefined;
              return (
                <div key={index} className={`bubble ${message.role === 'user' ? 'question' : 'answer'}`}>
                  {message.content}
                  {reference && (
                    <div><small>Reference: <a href={reference.reference} target="_blank" rel="noreferrer">Stardew Valley Wiki — {reference.label} crops</a></small></div>
                  )}
                </div>
              );
            })}
            {pendingText !== undefined && <p className="bubble answer">{pendingText || 'Waiting for Ollama…'}</p>}
            {activeChat.error && (
              <div className="bubble answer">
                <div role="alert">{activeChat.error}</div>
                <div className="actions"><button type="button" disabled={Boolean(pending)} onClick={() => void generateReply(activeChat)}>Retry</button></div>
              </div>
            )}
          </div>
          <div className="conversation-footer">
            {composer}
            <p className="chat-note">The AI can make mistakes. It’s important to double-check responses.</p>
          </div>
        </main>
      ) : (
        <main className="home">
          <h1>
            <span className="home-junimo" aria-hidden="true"><span className="junimo" /></span>
            <span className="home-greeting">{greetings[greetingIndex]}</span>
          </h1>
          {composer}
          <div className="actions shortcuts" aria-label="Suggested prompts">
            <button type="button" onClick={() => setView('planner')}><Icon name="calendar" />Crop Planner</button>
            {shortcuts.map(([label, suggestion, icon]) => (
              <button type="button" key={label} onClick={() => {
                setPrompt(suggestion);
                input.current?.focus();
              }}>{icon && <Icon name={icon} />}{label}</button>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
