# Deploy Junimo Assistant

[Project overview](../README.md) · [Local setup](local-setup.md) · [Testing](../CONTRIBUTING.md#run-the-checks)

The [public beta](https://junimo-assistant.vercel.app) runs on Vercel. The hosted configuration uses Groq for AI replies and searches the [bundled wiki index](../data/README.md) on the server.

## Configure a deployment

Import the repository into Vercel as a Next.js project. Set the following variables in each environment you plan to use, such as Preview and Production.

| Variable | Value | Visibility |
| --- | --- | --- |
| `NEXT_PUBLIC_CHAT_PROVIDER` | `groq` | Public provider selection |
| `GROQ_API_KEY` | A [Groq API key](https://console.groq.com/keys) | Server only, mark sensitive |
| `RESEND_API_KEY` | A [Resend API key](https://resend.com/api-keys) with sending access | Server only, mark sensitive |
| `FEEDBACK_EMAIL` | The address that receives reports and suggestions | Server only, mark sensitive |

Feedback uses Resend’s shared test sender, which can only email the address on your Resend account. Sign up with the address you set in `FEEDBACK_EMAIL`. Without both values, chat and the tools still work, and **Feedback** says that sending isn’t set up.

Keep the key out of Git, screenshots, issue reports, and public variables. [Redeploy after changing environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables).

## Verify the deployment

1. Open the deployed site and check that Crop Planner, Gift Tracker, and Fishing Guide load.
2. Open Privacy from the sidebar. The hosted page should describe Groq and Vercel.
3. Ask “What do I need for a Deluxe Coop?” to check archive retrieval.
4. Ask “What does Abigail love? And what does she hate?” to exercise the model path. Built-in answers can work even if the key is missing.

## How hosted chat works

The browser sends the current question and up to 15 preceding messages to `/api/chat`. The server can answer from game records or send selected notes and conversation context to Groq. The configured model is `qwen/qwen3.8-27b`. Drafting, checking, and retrying a reply can use several calls.

Each server instance limits model calls to ten per rolling minute. Multiple instances can share one provider quota. Monitor [Groq account limits](https://console.groq.com/docs/rate-limits) before increasing traffic.

| Symptom | Check |
| --- | --- |
| Hosted site asks for Ollama | Confirm the public provider variable was set to `groq` when this deployment was built. |
| Hosted chat is unconfigured | Check the private key in the matching deployment environment, then redeploy. |
| HTTP 429 | Wait before retrying and check provider usage. |
| Archive questions return vague replies | Verify that `data/wiki-index.json.gz` is tracked and included in the chat route through [next.config.ts](../next.config.ts). |
