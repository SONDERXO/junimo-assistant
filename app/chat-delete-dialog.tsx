import { useEffect, useRef } from 'react';
import { chatTitle } from './chat-library';
import type { Chat } from './chat-library';

export function ChatDeleteDialog({ chats, onClose }: {
  chats: readonly Chat[];
  onClose: (confirmed: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const single = chats.length === 1;
  const action = single ? 'Delete chat' : 'Delete chats';

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog className="chat-dialog chat-delete-dialog" ref={dialog} aria-labelledby="delete-chat-title"
      aria-describedby="delete-chat-description"
      onClose={(event) => onClose(event.currentTarget.returnValue === 'delete')}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <form method="dialog">
        <h2 id="delete-chat-title">{action}?</h2>
        <p id="delete-chat-description">
          {single
            ? <>Delete <strong>{chatTitle(chats[0])}</strong> and its messages from this browser?</>
            : <>Delete <strong>{chats.length} selected chats</strong> and their messages from this browser?</>}
          {' This can’t be undone.'}
        </p>
        <div className="actions chat-dialog-actions">
          <button autoFocus type="button" className="chat-dialog-cancel" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" value="delete">{action}</button>
        </div>
      </form>
    </dialog>
  );
}
