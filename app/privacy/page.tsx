import styles from './privacy.module.css';

export const metadata = { title: 'Privacy | Junimo Assistant' };

export default function PrivacyPage() {
  const hosted = process.env.NEXT_PUBLIC_CHAT_PROVIDER === 'groq';
  return (
    <main className={styles.page}>
      <a href="/">← Junimo Assistant</a>
      <h1>Privacy</h1>
      <p>Keep passwords, contact details and other sensitive information out of chat.</p>

      <h2>What stays in your browser</h2>
      <p>This browser saves your chat history, titles, groups, pins, tool preferences and appearance
        on this device. Anyone using the same browser profile may be able to see them.</p>

      <h2>When you send a message</h2>
      <p>The app sends your question and up to 15 earlier messages from this chat to the app server
        so it can understand follow-ups. Some questions get an answer directly from game records.</p>
      {hosted ? (
        <>
          <p>For AI replies, the server may send recent messages and selected game notes to Groq
            to draft and check an answer. See <a href="https://console.groq.com/docs/your-data">how Groq handles data</a>.</p>
          <p>Vercel hosts this site and processes technical details such as your IP address and
            browser information. Read the <a href="https://vercel.com/legal/privacy-notice">Vercel privacy notice</a>.</p>
        </>
      ) : (
        <p>This version uses Ollama on the app server to draft and check AI replies.</p>
      )}

      <h2>How to clear your data</h2>
      <p>Open Chats and delete a conversation to remove it from this browser. To remove all saved
        chats and reset preferences, clear site data for this site in your browser settings.</p>
      <p>Clearing browser data cannot undo requests already sent to the server{hosted ? ' or its providers' : ''}.</p>
    </main>
  );
}
