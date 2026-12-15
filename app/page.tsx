'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

type Chat = { id: string; messages: string[]; updatedAt: number };

const shortcuts = [
  ['Crop Planner', 'What should I plant this season?'],
  ['Gift Tracker', 'Can you help me plan gifts for villagers?'],
  ['Fishing Guide', 'Where should I fish this season?'],
];

export default function HomePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string>();
  const [prompt, setPrompt] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const activeChat = chats.find((chat) => chat.id === activeId);
  const matches = chats.filter((chat) =>
    chat.messages[0].toLowerCase().includes(search.trim().toLowerCase()),
  );

  function openChat(id?: string) {
    setActiveId(id);
    setShowHistory(false);
    setPrompt('');
    setSelected(null);
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();
    if (!message) return;

    const chat = {
      id: activeChat?.id ?? crypto.randomUUID(),
      messages: [...(activeChat?.messages ?? []), message],
      updatedAt: Date.now(),
    };
    setChats((previous) => [chat, ...previous.filter(({ id }) => id !== chat.id)]);
    setActiveId(chat.id);
    setPrompt('');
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
        onChange={(event) => setPrompt(event.target.value)}
        placeholder={activeChat ? 'Ask something…' : 'What’s the best crop to plant in the Summer?'}
      />
      <button className="send" aria-label="Send message" disabled={!prompt.trim()}>→</button>
    </form>
  );

  return (
    <div className="workspace">
      <aside className={sidebarOpen ? 'sidebar sidebar-open' : 'sidebar'} aria-label="Navigation">
        <div className="sidebar-header">
          {sidebarOpen && <strong>Junimo<br />Assistant</strong>}
          <button type="button" className="nav-button" aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            onClick={() => setSidebarOpen(!sidebarOpen)}><span aria-hidden="true">☰</span></button>
        </div>
        <button type="button" className="nav-button" aria-label="New chat" onClick={() => openChat()}>
          <span aria-hidden="true">⊕</span>{sidebarOpen && 'New chat'}
        </button>
        <button type="button" className="nav-button" aria-label="Chats" onClick={() => {
          setShowHistory(true);
          setSidebarOpen(true);
          setSearch('');
        }}><span aria-hidden="true">□</span>{sidebarOpen && 'Chats'}</button>
        {sidebarOpen && (
          <>
            <div className="recents">
              <small>Recents</small>
              {chats.slice(0, 6).map((chat) => (
                <button type="button" key={chat.id} onClick={() => openChat(chat.id)}>{chat.messages[0]}</button>
              ))}
            </div>
            <div className="profile"><span aria-hidden="true">○</span> Guest</div>
          </>
        )}
      </aside>

      {showHistory ? (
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
            <label className="search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Search chats" placeholder="Search chats…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            {matches.length ? (
              <ul className="chat-list">
                {matches.map((chat) => (
                  <li key={chat.id}>
                    {selected ? (
                      <label><input type="checkbox" checked={selected.includes(chat.id)} onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected(checked ? [...selected, chat.id] : selected.filter((id) => id !== chat.id));
                      }} />{chat.messages[0]}</label>
                    ) : <button type="button" onClick={() => openChat(chat.id)}>{chat.messages[0]}</button>}
                    <time dateTime={new Date(chat.updatedAt).toISOString()}>{new Date(chat.updatedAt).toLocaleDateString('en-US', { dateStyle: 'long' })}</time>
                  </li>
                ))}
              </ul>
            ) : <p className="empty">{chats.length ? 'No chats match your search.' : 'Your chats will appear here.'}</p>}
          </section>
        </main>
      ) : activeChat ? (
        <main className="conversation" aria-label="Conversation">
          <div className="messages" aria-live="polite">
            {activeChat.messages.map((message, index) => (
              <p key={index} className="bubble question">{message}</p>
            ))}
            <p className="bubble answer">Your messages are ready. Local AI replies will appear here once Ollama is connected.</p>
          </div>
          {composer}
        </main>
      ) : (
        <main className="home">
          <h1><span className="sprout" aria-hidden="true">🌱</span> Welcome, farmer</h1>
          {composer}
          <div className="actions shortcuts" aria-label="Suggested prompts">
            {shortcuts.map(([label, suggestion]) => (
              <button type="button" key={label} onClick={() => {
                setPrompt(suggestion);
                input.current?.focus();
              }}>{label}</button>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
