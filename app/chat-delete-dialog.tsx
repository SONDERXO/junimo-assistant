import { useEffect, useRef } from 'react';

export function ChatDeleteDialog({ title, onClose }: {
  title: string;
  onClose: (confirmed: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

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
        <h2 id="delete-chat-title">Delete chat?</h2>
        <p id="delete-chat-description">Delete <strong>{title}</strong> and its messages from this browser? This can’t be undone.</p>
        <div className="actions chat-dialog-actions">
          <button autoFocus type="button" className="chat-dialog-cancel" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" value="delete" className="chat-delete-confirm">Delete chat</button>
        </div>
      </form>
    </dialog>
  );
}
