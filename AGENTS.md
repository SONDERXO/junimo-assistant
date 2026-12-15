# Junimo Assistant

## Project purpose

Junimo Assistant is a conversational AI guide for Stardew Valley players. Players can ask questions about the game and follow up for advice tailored to their goals and in-game progress.

## Player guidance

- Carry relevant context across follow-up questions. Consider the player's goals, season, progress, game version, platform, and installed mods when those details affect the answer.
- Ask one focused follow-up when a missing detail would change the recommendation, or state the assumption and give conditional guidance.
- Verify specific game mechanics against reliable Stardew Valley references. Label advice that depends on a particular version or mod, and say when a detail is uncertain.
- Give players an actionable next step. Flag major spoilers before revealing them unless the player has asked for those details.

## Agent skills

- **Superpowers** guides the development workflow. Start with `superpowers:using-superpowers` and select the skills that fit the task. Use brainstorming for new features, systematic debugging for bugs, and verification before completing work.
- **Context7** provides current technical documentation. Use `context7:context7-mcp` before writing code that uses a library, framework, SDK, API, CLI, or cloud service, or answering questions about its behavior. Query the relevant API and use the version pinned by the project when available.
- **Caveman** keeps agent communication concise. Use `caveman` for work updates and summaries, and `caveman-commit` for commit messages. Lead with the result and preserve technical details, commands, and caveats. Write repository documentation, code comments, and player-facing chatbot copy in clear, natural language.

## Project status

The project has no application source or tooling yet. Document the layout, setup, and build, test, lint, and format commands here as they are established. Give commands that contributors can run from the repository root.

## MVP stack

- Build the web app and server endpoints with Next.js and TypeScript. Use the AI SDK for streaming chat.
- Run model inference locally with Ollama. Choose a model that fits the development machine. Keep paid model APIs, hosted databases, and paid hosting out of the MVP requirements.
- Store guest chat history in the browser and keep source-linked Stardew Valley reference notes in the repository.

## Working in this repository

- Keep changes focused on the requested work and preserve unrelated edits.
- Follow the conventions in nearby code and reuse existing modules where they fit.
- Keep credentials and machine-specific configuration out of version control. Provide examples with placeholder values when configuration needs documentation.

## Verification and commits

1. Run checks relevant to the change. For documentation edits, read the final text and check the diff for whitespace errors.
2. Stage only the files or hunks for the completed change. Review the staged diff before committing.
3. Create a local Git commit after every completed change, including documentation changes, before moving on to the next change or handing the work back. Group related edits that fulfill one change in the same commit. Use a concise Conventional Commits message. Push only when the user asks.
4. Verify the commit and check the working tree. Report the commit hash, the checks you ran, and anything still pending.
