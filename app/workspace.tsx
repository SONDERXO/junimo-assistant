'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent } from 'react';
import { version } from '../package.json';
import { maxContextMessages, maxPromptLength } from './chat-message';
import type { ChatMessage } from './chat-message';
import { createReplyProgress, readReply } from './chat-reply';
import type { ReplyProgress } from './chat-reply';
import { ReplyContent } from './reply-content';
import { Customization, useAppearance } from './customization';
import { Icon } from './icons';
import { chatStorageKey, chatTitle, readChats } from './chat-library';
import type { Chat } from './chat-library';
import { ChatDeleteDialog } from './chat-delete-dialog';
import { Feedback } from './feedback';
import { SidebarChats } from './sidebar-chats';
import { useOtherTabs } from './use-other-tabs';
import { GiftTracker } from './gift-tracker/tracker';
import { CropPlanner } from './crop-planner/planner';
import { FishingGuide } from './fishing-guide/guide';

const greetings = [
  'Good to see you, farmer!',
  'What’s on the farm today?',
  'Back in the valley?',
  'What are we growing?',
];

type WorkspaceView = 'chat' | 'history' | 'planner' | 'gifts' | 'fishing' | 'customize';
// Each tool has a page under app/ so its address still works after a refresh.
const toolPaths: Partial<Record<WorkspaceView, string>> = {
  planner: '/crop-planner', gifts: '/gift-tracker', fishing: '/fishing-guide',
};
const mobileLayout = '(max-width: 820px)';

const replyNotes = ['Looking for useful notes…', 'Putting a reply together…', 'Still working on your reply…'];

function scrollToLatest() {
  const page = document.documentElement;
  const end = page.scrollHeight - page.clientHeight;
  if (page.scrollTop < end) page.scrollTop = end;
}

function ReplyLoading() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const preparing = window.setTimeout(() => setStep(1), 1600);
    const waiting = window.setTimeout(() => setStep(2), 5500);
    return () => {
      window.clearTimeout(preparing);
      window.clearTimeout(waiting);
    };
  }, []);

  return (
    <p className="bubble answer reply-loading" role="status">
      <span className="reply-loading-dot" aria-hidden="true" />
      <span key={step} className="reply-loading-note">{replyNotes[step]}</span>
    </p>
  );
}

function LiveReply({ progress }: { progress: ReplyProgress }) {
  const text = useSyncExternalStore(progress.subscribe, progress.getSnapshot);
  return text ? <ReplyContent text={text} typing /> : <ReplyLoading />;
}

function DevelopmentNotice() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const key = 'junimo-assistant.development-notice';
    try {
      if (localStorage.getItem(key)) return;
      const returning = readChats().length > 0;
      localStorage.setItem(key, 'seen');
      if (!returning) {
        dialog.current?.showModal();
        dialog.current?.querySelector('h2')?.focus();
      }
    } catch {
      // Skip the notice if we can't remember that it was shown.
    }
  }, []);

  return (
    <dialog className="chat-dialog development-notice" ref={dialog}
      aria-labelledby="welcome-title" aria-describedby="welcome-description"
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <form method="dialog">
        <span className="junimo" aria-hidden="true" />
        <h2 id="welcome-title" tabIndex={-1}>Welcome, farmer!</h2>
        <p id="welcome-description">Junimo Chat is still in development. You may run into bugs or get incorrect answers.</p>
        <div className="actions">
          <button type="submit">Got it</button>
        </div>
        <button className="welcome-close" type="button" aria-label="Dismiss development notice"
          onClick={() => dialog.current?.close()}>
          <Icon name="close" />
        </button>
      </form>
    </dialog>
  );
}

export function Workspace({ initialView = 'chat' }: { initialView?: WorkspaceView }) {
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarPreview, setSidebarPreview] = useState(false);
  const appearance = useAppearance();
  const [view, setView] = useState<WorkspaceView>(initialView);
  const [chats, setChats] = useState<Chat[]>([]);
  const [chatsLoaded, setChatsLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [activeId, setActiveId] = useState<string>();
  const [prompt, setPrompt] = useState('');
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[] | null>(null);
  const [historyDeleteTargets, setHistoryDeleteTargets] = useState<Chat[]>();
  const [pending, setPending] = useState<ReplyProgress>();
  const replyRequest = useRef<{ chatId: string; controller: AbortController } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const historyTitle = useRef<HTMLHeadingElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const sidebarMenu = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const previewCloseTimer = useRef<number | undefined>(undefined);
  const followLatest = useRef(true);
  const sidebarOpen = sidebarPinned || sidebarPreview;
  const activeChat = chats.find((chat) => chat.id === activeId);
  const activeReply = pending?.chatId === activeChat?.id ? pending : undefined;
  const conversationOpen = view === 'chat' && Boolean(activeChat);
  const matches = chats.filter((chat) =>
    chatTitle(chat).toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    setChats(readChats());
    setChatsLoaded(true);
  }, []);
  useOtherTabs(() => setChats(readChats()));

  useEffect(() => {
    function followAddress() {
      const tool = Object.entries(toolPaths).find(([, path]) => path === window.location.pathname);
      setView(tool ? tool[0] as WorkspaceView : 'chat');
    }
    window.addEventListener('popstate', followAddress);
    return () => window.removeEventListener('popstate', followAddress);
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
    if (conversationOpen && followLatest.current) scrollToLatest();
  }, [activeId, activeChat?.messages, activeChat?.error, conversationOpen, sidebarPinned]);

  useEffect(() => {
    const list = messageList.current;
    if (!conversationOpen || !list) return;

    const observer = new ResizeObserver(() => {
      if (followLatest.current) scrollToLatest();
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [conversationOpen]);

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

  useEffect(() => {
    const layout = window.matchMedia(mobileLayout);
    function resetDrawer() {
      setSidebarPinned(false);
      setSidebarPreview(false);
    }
    layout.addEventListener('change', resetDrawer);
    return () => layout.removeEventListener('change', resetDrawer);
  }, []);

  useLayoutEffect(() => {
    if (!sidebarPinned || !window.matchMedia(mobileLayout).matches) return;
    drawer.current?.scrollTo(0, 0);
    drawer.current?.querySelector<HTMLButtonElement>('.sidebar-close')?.focus({ preventScroll: true });
  }, [sidebarPinned]);

  // Change the address without loading a page, so a pending reply keeps going.
  function showView(next: WorkspaceView) {
    setView(next);
    const path = toolPaths[next] ?? '/';
    if (path !== window.location.pathname) window.history.pushState(null, '', path);
  }

  function navigateFromSidebar(destination: WorkspaceView) {
    if (window.matchMedia(mobileLayout).matches || destination === 'customize') {
      setSidebarPinned(false);
      setSidebarPreview(false);
    }
    showView(destination);
  }

  function toggleSidebar() {
    window.clearTimeout(previewCloseTimer.current);
    sidebarMenu.current?.focus({ preventScroll: true });
    setSidebarPreview(false);
    setSidebarPinned((pinned) => !pinned);
  }

  function openChat(id?: string) {
    followLatest.current = true;
    if (id === undefined) setGreetingIndex((current) => (current + 1) % greetings.length);
    setActiveId(id);
    navigateFromSidebar('chat');
    setPrompt('');
    setSelected(null);
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || replyRequest.current) return;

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
    if (replyRequest.current) return;
    const controller = new AbortController();
    replyRequest.current = { chatId: chat.id, controller };
    const progress = createReplyProgress(chat.id);
    setPending(progress);
    setChats((previous) => previous.map((item) => item.id === chat.id ? { ...item, error: undefined } : item));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chat.messages.slice(-maxContextMessages) }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error ?? 'The chat server could not respond.');
      }
      if (!response.body) throw new Error('The chat server returned an empty response.');

      const text = await readReply(response.body, progress.show, controller.signal);
      if (!text.trim()) throw new Error('The model returned no reply. Please try again.');

      const reply: ChatMessage = { role: 'assistant', content: text };
      setChats((previous) => previous.map((item) => item.id === chat.id
        ? { ...item, messages: [...item.messages, reply] }
        : item));
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof TypeError
        ? 'The connection was interrupted. Please try again.'
        : error instanceof Error ? error.message : 'The reply failed. Try again.';
      setChats((previous) => previous.map((item) => item.id === chat.id ? { ...item, error: message } : item));
    } finally {
      if (replyRequest.current?.controller === controller) {
        replyRequest.current = null;
        setPending(undefined);
      }
    }
  }

  function stopReply() {
    const request = replyRequest.current;
    if (!request) return;
    replyRequest.current = null;
    request.controller.abort();
    setPending(undefined);
  }

  function deleteChats(ids: string[]) {
    const request = replyRequest.current;
    if (request && ids.includes(request.chatId)) stopReply();
    setChats((previous) => previous.filter(({ id }) => !ids.includes(id)));
    setSelected((previous) => previous?.filter((id) => !ids.includes(id)) ?? null);
    if (activeId && ids.includes(activeId)) {
      setActiveId(undefined);
      setPrompt('');
    }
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
      {pending ? (
        <button type="button" className="send" aria-label="Cancel reply" title="Cancel reply" onClick={() => {
          stopReply();
          input.current?.focus();
        }}><Icon name="stop" /></button>
      ) : prompt.trim() && <button type="submit" className="send" aria-label="Send message"><Icon name="send" /></button>}
    </form>
  );

  return (
    <div className="workspace">
      <button type="button" className="sidebar-backdrop" data-open={sidebarPinned} aria-label="Dismiss sidebar"
        inert={!sidebarPinned} onClick={toggleSidebar} />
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
        <button type="button" className="nav-button sidebar-toggle" ref={sidebarMenu} aria-expanded={sidebarOpen}
          aria-controls="navigation-drawer"
          aria-label={sidebarPinned ? 'Close sidebar' : sidebarPreview ? 'Keep sidebar open' : 'Open sidebar'}
          title={sidebarPinned ? 'Close' : sidebarPreview ? 'Keep open' : 'Menu'}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse' && !sidebarPinned && !window.matchMedia(mobileLayout).matches) {
              setSidebarPreview(true);
            }
          }}
          onClick={toggleSidebar}><Icon name={sidebarPinned ? 'collapse' : 'menu'} /></button>
        <aside id="navigation-drawer" ref={drawer}
          onKeyDown={event => {
            if (event.key === 'Escape' && window.matchMedia(mobileLayout).matches &&
                !event.currentTarget.querySelector('dialog[open]')) toggleSidebar();
          }}
          className={`sidebar-drawer${sidebarOpen ? ' sidebar-open' : ''}${sidebarPreview ? ' sidebar-preview' : ''}`}
          aria-label="Navigation" inert={!sidebarOpen}>
          <div className="sidebar-header">
            <button type="button" className="sidebar-title" aria-label="Junimo Assistant — New chat" onClick={() => openChat()}>
              <span className="junimo" aria-hidden="true" />
              <span className="sidebar-title-accent">Junimo</span><br />{' '}Assistant
            </button>
            <button type="button" className="sidebar-close" aria-label="Close sidebar" onClick={toggleSidebar}>
              <Icon name="close" />
            </button>
          </div>
          <button type="button" className="nav-button" aria-label="New chat" aria-current={(view === 'chat' && !activeChat) || undefined}
            onClick={() => openChat()}>
            <Icon name="add" />New chat
          </button>
          <button type="button" className="nav-button" aria-label="Chats" aria-current={view === 'history' || undefined}
            onClick={() => {
              navigateFromSidebar('history');
              setSearch('');
            }}><Icon name="chat" />Chats</button>
          <button type="button" className="nav-button" aria-label="Crop Planner" aria-current={view === 'planner' || undefined}
            onClick={() => navigateFromSidebar('planner')}>
            <Icon name="calendar" />Crop Planner
          </button>
          <button type="button" className="nav-button" aria-label="Gift Tracker" aria-current={view === 'gifts' || undefined}
            onClick={() => navigateFromSidebar('gifts')}>
            <Icon name="mail" />Gift Tracker
          </button>
          <button type="button" className="nav-button" aria-label="Fishing Guide" aria-current={view === 'fishing' || undefined}
            onClick={() => navigateFromSidebar('fishing')}>
            <Icon name="fish" />Fishing Guide
          </button>
          <button type="button" className="nav-button" aria-current={view === 'customize' || undefined}
            onClick={() => navigateFromSidebar('customize')}>
            <Icon name="palette" />Customization
          </button>
          <hr className="sidebar-divider" />
          <Feedback />
          <SidebarChats key={sidebarOpen ? 'open' : 'closed'} chats={chats}
            activeId={view === 'chat' ? activeId : undefined} onOpen={openChat}
            onUpdate={(id, changes) => setChats((previous) => previous.map((chat) => chat.id === id ? { ...chat, ...changes } : chat))}
            onDelete={(id) => {
              deleteChats([id]);
              sidebarMenu.current?.focus({ preventScroll: true });
            }} />
          {storageError && <p role="status">Chat changes could not be saved in this browser.</p>}
          <footer className="sidebar-footer">
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="nav-button sidebar-privacy"
              onClick={() => { if (window.matchMedia(mobileLayout).matches) setSidebarPinned(false); }}
              aria-label="Privacy (opens in a new tab)">
              <Icon name="shield" />Privacy
            </a>
            <small>v{version}</small>
          </footer>
        </aside>
      </div>

      {view === 'customize' ? <Customization {...appearance} onBack={() => showView('chat')} />
        // Tools read saved data as they mount, so skip them while prerendering.
        : view === 'fishing' ? chatsLoaded && <FishingGuide onBack={() => showView('chat')} />
        : view === 'gifts' ? chatsLoaded && <GiftTracker onBack={() => showView('chat')} />
        : view === 'planner' ? chatsLoaded && <CropPlanner onBack={() => showView('chat')} />
        : view === 'history' ? (
        <main className="history">
          <header className="history-header">
            <h1 ref={historyTitle} tabIndex={-1}>Chats</h1>
            <div className="actions">
              {selected ? (
                <>
                  <span aria-live="polite">{selected.length} selected</span>
                  <button type="button" onClick={() => setSelected([...new Set([...selected, ...matches.map(({ id }) => id)])])} disabled={!matches.length}>Select All</button>
                  <button type="button" disabled={!selected.length} onClick={() => {
                    setHistoryDeleteTargets(chats.filter(({ id }) => selected.includes(id)));
                  }}>Delete</button>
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
            <div className="search">
              <label htmlFor="chat-search"><Icon name="search" /></label>
              <input ref={searchInput} id="chat-search" type="search" aria-label="Search chats" placeholder="Search chats…" value={search}
                onChange={(event) => setSearch(event.target.value)} />
              {search && (
                <button type="button" className="search-clear" aria-label="Clear search" onClick={() => {
                  setSearch('');
                  searchInput.current?.focus();
                }}><Icon name="close" /></button>
              )}
            </div>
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
          {historyDeleteTargets && historyDeleteTargets.length > 0 && (
            <ChatDeleteDialog chats={historyDeleteTargets} onClose={(confirmed) => {
              setHistoryDeleteTargets(undefined);
              if (confirmed) {
                deleteChats(historyDeleteTargets.map(({ id }) => id));
                setSelected(null);
                historyTitle.current?.focus({ preventScroll: true });
              }
            }} />
          )}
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
          <div ref={messageList} className="messages" role="region" aria-label="Chat messages">
            {activeChat.messages.map((message, index) => message.role === 'assistant'
              ? <ReplyContent key={index} text={message.content} />
              : <div key={index} className="bubble question">{message.content}</div>,
            )}
            {activeReply && <LiveReply progress={activeReply} />}
            {!activeReply && (activeChat.error || activeChat.messages.at(-1)?.role === 'user') && (
              <div className="bubble answer">
                {activeChat.error ? <div role="alert">{activeChat.error}</div> : <div role="status">Reply stopped.</div>}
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
          <div className="actions shortcuts" aria-label="Tools">
            <button type="button" onClick={() => showView('planner')}><Icon name="calendar" />Crop Planner</button>
            <button type="button" onClick={() => showView('gifts')}><Icon name="mail" />Gift Tracker</button>
            <button type="button" onClick={() => showView('fishing')}><Icon name="fish" />Fishing Guide</button>
          </div>
          <DevelopmentNotice />
        </main>
      )}
    </div>
  );
}
