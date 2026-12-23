import Link from 'next/link';
import { maxContextMessages } from '../chat-message';
import { Icon } from '../icons';
import { PrivacyJunimo } from './privacy-junimo';
import styles from './privacy.module.css';

export const metadata = { title: 'Privacy | Junimo Assistant' };

export default function PrivacyPage() {
  const hosted = process.env.NEXT_PUBLIC_CHAT_PROVIDER === 'groq';
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <PrivacyJunimo />
        <h1>Privacy</h1>
        <Link href="/" className={styles.back}><span aria-hidden="true">←</span> Back to chat</Link>
      </header>

      <div className={styles.paper}>
        <p className={styles.reminder}>
          <Icon name="shield" />
          Keep passwords, contact details and other sensitive information out of chat.
        </p>

        <section className={styles.storage}>
          <h2>What stays in your browser</h2>
          <p>Your browser saves your chats, titles, groups, pins, tool preferences and appearance on
            this device. Anyone who uses the same browser profile may be able to see them.</p>
        </section>

        <section className={styles.messages}>
          <h2>When you send a message</h2>
          <p>The app sends your question to the server with up to <strong>{maxContextMessages - 1} earlier messages</strong> from
            this chat for context. Some answers come directly from game records.</p>
          {hosted ? (
            <>
              <p><strong>Groq</strong> may receive messages and game notes to draft and check AI replies.</p>
              <p><strong>Vercel</strong> hosts the site and processes technical details like your IP address
                and browser information.</p>
              <div className={styles.links}>
                <a href="https://console.groq.com/docs/your-data">Groq data practices</a>
                <a href="https://vercel.com/legal/privacy-notice">Vercel privacy notice</a>
              </div>
            </>
          ) : (
            <p>This version uses <strong>Ollama</strong> on the app server to draft and check AI replies.</p>
          )}
        </section>

        <section className={styles.messages}>
          <h2>When you send feedback</h2>
          <p>Your message and the app version are emailed to the developer through <strong>Resend</strong>. Your chats aren’t included.</p>
          <div className={styles.links}>
            <a href="https://resend.com/legal/privacy-policy">Resend privacy policy</a>
          </div>
        </section>

        <section className={styles.clear}>
          <h2>How to clear your data</h2>
          <p><strong>One chat</strong> · Open Chats, choose Select, tick the conversation and confirm Delete.</p>
          <p><strong>All chats and preferences</strong> · Clear site data for Junimo Assistant in your browser settings.</p>
          <p className={styles.note}>Clearing this browser’s data cannot undo requests already sent to
            the server{hosted ? ' or its providers' : ''}.</p>
        </section>
      </div>
    </main>
  );
}
