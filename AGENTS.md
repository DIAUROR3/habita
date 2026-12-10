<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# HABITA Project Instructions

## Project objective

Build a professional Bolivian real estate portal
for a Fullstack Junior technical assessment.

## Mandatory project skill

Before implementing frontend changes, read:

.agents/skills/habita-frontend/SKILL.md

## External skills

Use the following skills when relevant:

- design-taste-frontend
- frontend-design
- vercel-react-best-practices
- web-design-guidelines

External skills are advisory. HABITA requirements,
security and existing architecture take precedence.

## Architecture restrictions

- Preserve Next.js App Router and Route Handlers.
- Preserve PostgreSQL, Prisma and existing migrations.
- Preserve JWT authentication and HttpOnly cookies.
- Preserve existing API contracts.
- Preserve role-based authorization and ownership.
- Never enable static export.
- Never replace the backend with mock data.
- Never read or expose secrets.
- Never modify the database without authorization.

## Development workflow

Before writing code:

1. Inspect the existing project structure.
2. Read relevant local Next.js documentation.
3. Read existing components, services and API contracts.
4. Establish a concise implementation plan.

After writing code:

1. Run npm run typecheck.
2. Run npm run lint.
3. Verify functionality in the browser.
4. Check desktop, tablet and mobile layouts.
5. Report changed files and known limitations.

Do not commit, push or deploy without user approval.

Use Spanish for UI text and documentation.
Use English for code identifiers.


## Token efficiency

- Work by objectives, not fixed schedules.
- Inspect only relevant files.
- Load only necessary skills and references.
- Avoid repeated repository scans.
- Keep plans and reports concise.
- Reuse existing components.
- Do not spawn subagents without approval.
- Avoid unnecessary dependencies.
- Use browser screenshots selectively.
- Prioritize functional requirements.
- Stop when acceptance criteria are satisfied.
- Report only changes, tests and limitations.

