import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { chatTitle } from './chat-library';
import type { Chat } from './chat-library';
import { ChatGroupDialog } from './chat-group-dialog';
import { ChatDeleteDialog } from './chat-delete-dialog';

type ChatChanges = Partial<Pick<Chat, 'title' | 'pinned' | 'group'>>;
type GroupMode = 'create' | 'move';

type Props = {
  chats: Chat[];
  activeId?: string;
  onOpen: (id: string) => void;
  onUpdate: (id: string, changes: ChatChanges) => void;
  onDelete: (id: string) => void;
};

export function SidebarChats({ chats, activeId, onOpen, onUpdate, onDelete }: Props) {
  const [menuId, setMenuId] = useState<string>();
  const [groupAction, setGroupAction] = useState<{ id: string; mode: GroupMode }>();
  const [deleteId, setDeleteId] = useState<string>();
  const groupChat = chats.find((chat) => chat.id === groupAction?.id);
  const deleteChat = chats.find((chat) => chat.id === deleteId);
  const pinned = chats.filter((chat) => chat.pinned);
  const groups = [...new Set(chats.flatMap((chat) => chat.group ? [chat.group] : []))]
    .sort((a, b) => a.localeCompare(b));
  const recent = chats.filter((chat) => !chat.pinned && !chat.group);
  const visibleRecent = recent.slice(0, 6);
  const activeRecent = recent.find((chat) => chat.id === activeId);
  if (activeRecent && !visibleRecent.includes(activeRecent)) visibleRecent.push(activeRecent);

  function renderChat(chat: Chat) {
    return <SidebarChatRow key={chat.id} chat={chat} current={chat.id === activeId}
      canMove={groups.some((group) => group !== chat.group)} expanded={menuId === chat.id}
      onToggle={() => setMenuId((open) => open === chat.id ? undefined : chat.id)}
      onDismiss={() => setMenuId((open) => open === chat.id ? undefined : open)}
      onOpen={() => { setMenuId(undefined); onOpen(chat.id); }}
      onGroup={(mode) => {
        setMenuId(undefined);
        setGroupAction({ id: chat.id, mode });
      }}
      onDelete={() => {
        setMenuId(undefined);
        setDeleteId(chat.id);
      }}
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
      {groupAction && groupChat && (
        <ChatGroupDialog mode={groupAction.mode} groups={groups} currentGroup={groupChat.group}
          onSave={(group) => onUpdate(groupChat.id, { group })}
          onClose={() => {
            setGroupAction(undefined);
            document.getElementById(`chat-options-toggle-${groupChat.id}`)?.focus();
          }} />
      )}
      {deleteChat && (
        <ChatDeleteDialog title={chatTitle(deleteChat)} onClose={(confirmed) => {
          setDeleteId(undefined);
          if (confirmed) onDelete(deleteChat.id);
          else document.getElementById(`chat-options-toggle-${deleteChat.id}`)?.focus({ preventScroll: true });
        }} />
      )}
    </div>
  );
}

function SidebarChatRow({ chat, current, canMove, expanded, onToggle, onDismiss, onOpen, onUpdate, onGroup, onDelete }: {
  chat: Chat;
  current: boolean;
  canMove: boolean;
  expanded: boolean;
  onToggle: () => void;
  onDismiss: () => void;
  onOpen: () => void;
  onUpdate: (changes: ChatChanges) => void;
  onGroup: (mode: GroupMode) => void;
  onDelete: () => void;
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
        <button type="button" className="sidebar-chat-more" id={`chat-options-toggle-${chat.id}`} ref={toggle}
          aria-label={`Options for ${chatTitle(chat)}`} aria-expanded={expanded}
          aria-controls={expanded ? `chat-options-${chat.id}` : undefined} onClick={onToggle}>…</button>
      </div>
      {expanded && <ChatOptions anchor={toggle} chat={chat} canMove={canMove} onGroup={onGroup} onDelete={onDelete} onUpdate={(changes) => {
        toggle.current?.focus();
        onUpdate(changes);
      }} />}
    </div>
  );
}

function ChatOptions({ anchor, chat, canMove, onGroup, onUpdate, onDelete }: {
  anchor: RefObject<HTMLButtonElement | null>;
  chat: Chat;
  canMove: boolean;
  onGroup: (mode: GroupMode) => void;
  onUpdate: (changes: ChatChanges) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const dropdown = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = dropdown.current;
    const trigger = anchor.current;
    if (!menu?.showPopover || !trigger) return;

    const positionMenu = () => {
      const edge = 8;
      const gap = 4;
      const { top, bottom, right } = trigger.getBoundingClientRect();
      const { width, height } = menu.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      const spaceBelow = clientHeight - bottom - gap - edge;
      const spaceAbove = top - gap - edge;
      const opensAbove = height > spaceBelow && spaceAbove > spaceBelow;
      const preferredTop = opensAbove ? top - gap - height : bottom + gap;
      menu.style.top = `${Math.max(edge, Math.min(preferredTop, clientHeight - height - edge))}px`;
      menu.style.left = `${Math.max(edge, Math.min(right - width, clientWidth - width - edge))}px`;
    };

    menu.showPopover();
    positionMenu();

    const sizeObserver = new ResizeObserver(positionMenu);
    sizeObserver.observe(menu);
    sizeObserver.observe(trigger);
    const drawer = trigger.closest('.sidebar-drawer');
    drawer?.addEventListener('transitionend', positionMenu);
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', positionMenu, true);
    return () => {
      sizeObserver.disconnect();
      drawer?.removeEventListener('transitionend', positionMenu);
      window.removeEventListener('resize', positionMenu);
      window.removeEventListener('scroll', positionMenu, true);
      if (menu.matches(':popover-open')) menu.hidePopover();
    };
  }, [anchor]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = value.trim();
    if (name) onUpdate({ title: name });
  }

  return (
    <div className="chat-options" id={`chat-options-${chat.id}`} ref={dropdown} popover="manual">
      {editing ? (
        <form onSubmit={save}>
          <label>
            Chat name
            <input autoFocus value={value} maxLength={100} onChange={(event) => setValue(event.target.value)} />
          </label>
          <div className="chat-options-actions">
            <button type="submit" disabled={!value.trim()}>Save</button>
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <button type="button" onClick={() => onUpdate({ pinned: !chat.pinned })}>{chat.pinned ? 'Unpin' : 'Pin chat'}</button>
          <button type="button" onClick={() => { setValue(chatTitle(chat).slice(0, 100)); setEditing(true); }}>Rename</button>
          <button type="button" onClick={() => onGroup('create')}>New group</button>
          {canMove && <button type="button" onClick={() => onGroup('move')}>Move to group</button>}
          {chat.group && <button type="button" onClick={() => onUpdate({ group: undefined })}>Remove from group</button>}
          <button type="button" className="chat-delete-option" onClick={onDelete}>Delete chat</button>
        </>
      )}
    </div>
  );
}
