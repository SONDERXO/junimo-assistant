import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from './icons';
import styles from './feedback.module.css';

const kinds = [
  { value: 'bug', label: 'Report a bug', icon: 'bug', prompt: 'What happened, and what did you expect?' },
  { value: 'feature', label: 'Suggest a feature', icon: 'idea', prompt: 'What would you like to see?' },
] as const;

export function Feedback() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<typeof kinds[number]>(kinds[0]);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent'>('editing');
  const [error, setError] = useState('');

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || status === 'sending') return;
    setStatus('sending');
    setError('');
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: kind.value, message }),
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error);
      }
      setMessage('');
      setStatus('sent');
    } catch (problem) {
      setError(problem instanceof Error && !(problem instanceof TypeError) && problem.message
        ? problem.message : 'Your message couldn’t be sent. Check your connection and try again.');
      setStatus('editing');
    }
  }

  return (
    <>
      <button type="button" className="nav-button" aria-haspopup="dialog" onClick={() => {
        if (status === 'sent') setStatus('editing');
        dialog.current?.showModal();
      }}>
        <Icon name="bug" />Feedback
      </button>
      {/* The dialog stays mounted so closing it keeps an unsent message. */}
      <dialog className={`chat-dialog ${styles.dialog}`} ref={dialog} aria-labelledby="feedback-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        <form onSubmit={send}>
          <h2 id="feedback-title">Send feedback</h2>
          <div role="status">
            {status === 'sent' && (
              <div className={styles.sent}>
                <span className="junimo" aria-hidden="true" />
                <p>Sent! Thanks for helping the farm grow.</p>
              </div>
            )}
          </div>
          {status === 'sent' ? (
            <div className="actions chat-dialog-actions">
              <button autoFocus type="button" onClick={() => dialog.current?.close()}>Done</button>
            </div>
          ) : (
            <>
              <fieldset className={styles.kinds}>
                <legend>What’s this about?</legend>
                {kinds.map((option) => (
                  <label key={option.value}>
                    <input type="radio" name="feedback-kind" checked={kind === option} onChange={() => setKind(option)} />
                    <Icon name={option.icon} />{option.label}
                  </label>
                ))}
              </fieldset>
              <label className={styles.message}>
                {kind.prompt}
                <textarea required rows={5} maxLength={2000} value={message}
                  onChange={(event) => setMessage(event.target.value)} />
              </label>
              <p className={styles.note}>This is emailed to the developer. Leave out personal details.</p>
              {error && <p className={styles.error} role="alert">{error}</p>}
              <div className="actions chat-dialog-actions">
                <button type="button" className="chat-dialog-cancel" onClick={() => dialog.current?.close()}>Cancel</button>
                <button type="submit" disabled={!message.trim() || status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send'}</button>
              </div>
            </>
          )}
        </form>
      </dialog>
    </>
  );
}
