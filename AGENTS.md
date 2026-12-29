# FileLab development instructions

- Read ROADMAP.md and inspect the current branch before starting work.
- Work on feature/filelab-platform-v3; do not merge into main without explicit approval.
- User prefers ChatGPT Instant only, no Codex or automatic model switching.
- The user selects a numbered roadmap task. Implement it in the repository, not just in chat. Individual edits and commits are pre-authorized.
- Preserve Vue 3, TypeScript, existing Vite stack, authentication, subscriptions, Telegram Mini App and PWA. Use Nuxt-inspired green/graphite styling. Prefer local processing and avoid unnecessary paid infrastructure.
- Inspect existing implementation before adding features; reuse components and dependencies where appropriate.
- Provide real functionality, accessible responsive UI, error handling, cancellation and tests as applicable.
- Run available typecheck, build and tests. Never claim a check passed unless actually executed successfully. Record unavailable checks explicitly.
- After each task update ROADMAP.md: checkbox only for implemented scope, commit references, verification results, blockers, and next recommended task. Leave partially implemented tasks unchecked with a note.
- Commit changes to the development branch. Do not claim background work or automatic continuation after a chat ends.
- In a new chat, resume from ROADMAP.md and git history rather than relying on previous conversation context.
