import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { chatTitle } from './chat-library';
import type { Chat } from './chat-library';

type ChatChanges = Partial<Pick<Chat, 'title' | 'pinned' | 'group'>>;

type Props = {
  chats: Chat[];
  activeId?: string;
  onOpen: (id: string) => void;
  onUpdate: (id: string, changes: ChatChanges) => void;
};

export function SidebarChats({ chats, activeId, onOpen, onUpdate }: Props) {
  const [menuId, setMenuId] = useState<string>();
  const pinned = chats.filter((chat) => chat.pinned);
  const groups = [...new Set(chats.flatMap((chat) => chat.group ? [chat.group] : []))]
    .sort((a, b) => a.localeCompare(b));
  const recent = chats.filter((chat) => !chat.pinned && !chat.group);
  const visibleRecent = recent.slice(0, 6);
  const activeRecent = recent.find((chat) => chat.id === activeId);
  if (activeRecent && !visibleRecent.includes(activeRecent)) visibleRecent.push(activeRecent);

  function renderChat(chat: Chat) {
    return <SidebarChatRow key={chat.id} chat={chat} current={chat.id === activeId}
      groups={groups} expanded={menuId === chat.id}
      onToggle={() => setMenuId((open) => open === chat.id ? undefined : chat.id)}
      onDismiss={() => setMenuId((open) => open === chat.id ? undefined : open)}
      onOpen={() => { setMenuId(undefined); onOpen(chat.id); }}
      onUpdate={(changes) => { onUpdate(chat.id, changes); setMenuId(undefined); }} />;
  }

  return (
    <div className="recents">
      {pinned.length > 0 && (
        <section className="sidebar-chat-section" aria-label="Pinned chats">
          <div className="recents-heading"><small>Pinned</small></div>
          {pinned.map(renderChat)}
        </section>
      )}
      {groups.map((group) => {
        const members = chats.filter((chat) => !chat.pinned && chat.group === group);
        return members.length > 0 && (
          <section className="sidebar-chat-section" key={group} aria-label={`${group} chats`}>
            <div className="recents-heading"><small title={group}>{group}</small></div>
            {members.map(renderChat)}
          </section>
        );
      })}
      <section className="sidebar-chat-section" aria-label="Recent chats">
        <div className="recents-heading">
          <span className="junimo" aria-hidden="true" />
          <small>Recents</small>
        </div>
        {visibleRecent.map(renderChat)}
      </section>
    </div>
  );
}

function SidebarChatRow({ chat, current, groups, expanded, onToggle, onDismiss, onOpen, onUpdate }: {
  chat: Chat;
  current: boolean;
  groups: string[];
  expanded: boolean;
  onToggle: () => void;
  onDismiss: () => void;
  onOpen: () => void;
  onUpdate: (changes: ChatChanges) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !row.current?.contains(event.target)) onDismiss();
    }

    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [expanded, onDismiss]);

  return (
    <div className="sidebar-chat" ref={row} onKeyDown={(event) => {
      if (expanded && event.key === 'Escape') {
        event.stopPropagation();
        onDismiss();
        toggle.current?.focus();
      }
    }}>
      <div className="sidebar-chat-row" data-current={current} data-expanded={expanded}>
        <button type="button" className="sidebar-chat-link" title={chatTitle(chat)}
          aria-current={current || undefined} onClick={onOpen}>{chatTitle(chat)}</button>
        <button type="button" className="sidebar-chat-more" ref={toggle}
          aria-label={`Options for ${chatTitle(chat)}`} aria-expanded={expanded}
          aria-controls={expanded ? `chat-options-${chat.id}` : undefined} onClick={onToggle}>…</button>
      </div>
      {expanded && <ChatOptions chat={chat} groups={groups} onUpdate={(changes) => {
        toggle.current?.focus();
        onUpdate(changes);
      }} />}
    </div>
  );
}

function ChatOptions({ chat, groups, onUpdate }: {
  chat: Chat;
  groups: string[];
  onUpdate: (changes: ChatChanges) => void;
}) {
  const [editing, setEditing] = useState<'title' | 'group'>();
  const [value, setValue] = useState('');
  const groupListId = `chat-groups-${chat.id}`;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = value.trim();
    if (!name) return;

    if (editing === 'title') {
      onUpdate({ title: name });
    } else {
      const existing = groups.find((group) => group.toLowerCase() === name.toLowerCase());
      onUpdate({ group: existing ?? name });
    }
  }

  return (
    <div className="chat-options" id={`chat-options-${chat.id}`}>
      {editing ? (
        <form onSubmit={save}>
          <label>
            {editing === 'title' ? 'Chat name' : 'Group name'}
            <input autoFocus value={value} maxLength={editing === 'title' ? 100 : 60}
              list={editing === 'group' ? groupListId : undefined} onChange={(event) => setValue(event.target.value)} />
          </label>
          {editing === 'group' && (
            <datalist id={groupListId}>{groups.map((group) => <option key={group} value={group} />)}</datalist>
          )}
          <div className="chat-options-actions">
            <button type="submit" disabled={!value.trim()}>Save</button>
            <button type="button" onClick={() => setEditing(undefined)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <button type="button" onClick={() => onUpdate({ pinned: !chat.pinned })}>{chat.pinned ? 'Unpin' : 'Pin chat'}</button>
          <button type="button" onClick={() => { setValue(chatTitle(chat).slice(0, 100)); setEditing('title'); }}>Rename</button>
          <button type="button" onClick={() => { setValue(chat.group ?? ''); setEditing('group'); }}>Move to group</button>
          {chat.group && <button type="button" onClick={() => onUpdate({ group: undefined })}>Remove from group</button>}
        </>
      )}
    </div>
  );
}
