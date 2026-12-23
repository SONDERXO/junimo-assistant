import app from '../../../package.json' with { type: 'json' };

const subjects = { bug: 'Bug report', feature: 'Feature suggestion' };
let recentReports: number[] = [];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000 || (body.kind !== 'bug' && body.kind !== 'feature')) {
    return Response.json({ error: 'Write a message of up to 2,000 characters.' }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.FEEDBACK_EMAIL?.trim();
  if (!apiKey || !to) {
    return Response.json({ error: 'Sending isn’t set up on this copy of the app.' }, { status: 503 });
  }

  // shortcut: each server instance keeps its own count, use a shared limit if spam becomes a problem.
  const now = Date.now();
  recentReports = recentReports.filter(time => now - time < 60_000);
  if (recentReports.length >= 5) {
    return Response.json({ error: 'Too many messages right now. Try again in a minute.' }, { status: 429 });
  }
  recentReports.push(now);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Junimo Assistant <onboarding@resend.dev>',
      to,
      subject: `Junimo Assistant: ${subjects[body.kind as keyof typeof subjects]}`,
      text: `${message}\n\nApp version ${app.version}`,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!response?.ok) {
    console.error('Feedback email failed', response?.status ?? 'no response');
    return Response.json({ error: 'Your message couldn’t be sent. Try again later.' }, { status: 502 });
  }
  return Response.json({ sent: true });
}
