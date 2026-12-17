import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

export function ChatGroupDialog({ mode, groups, currentGroup, onSave, onClose }: {
  mode: 'create' | 'move';
  groups: string[];
  currentGroup?: string;
  onSave: (group: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState('');
  const creating = mode === 'create';
  const name = value.trim();
  const duplicate = creating && groups.some((group) => group.toLowerCase() === name.toLowerCase());

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name || duplicate) return;
    onSave(name);
    dialog.current?.close();
  }

  return (
    <dialog className="chat-dialog group-dialog" ref={dialog} aria-labelledby="group-dialog-title" onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <form onSubmit={save}>
        <h2 id="group-dialog-title">{creating ? 'New group' : 'Move to group'}</h2>
        {creating ? (
          <label>
            Group name
            <input autoFocus required maxLength={60} value={value}
              aria-invalid={duplicate || undefined}
              aria-describedby={duplicate ? 'group-name-error' : undefined}
              onChange={(event) => setValue(event.target.value)} />
          </label>
        ) : (
          <label>
            Group
            <select autoFocus required value={value} onChange={(event) => setValue(event.target.value)}>
              <option value="" disabled>Choose a group</option>
              {groups.filter((group) => group !== currentGroup).map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </label>
        )}
        {duplicate && <p id="group-name-error" role="status">A group with that name already exists.</p>}
        <div className="actions chat-dialog-actions">
          <button type="button" className="chat-dialog-cancel" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={!name || duplicate}>{creating ? 'Create' : 'Move'}</button>
        </div>
      </form>
    </dialog>
  );
}
