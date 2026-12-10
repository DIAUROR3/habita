---
name: habita-frontend
description: Design and implement the HABITA real estate portal while preserving its architecture, security, business rules and visual identity.
---

# HABITA Frontend Engineering

## Project context

HABITA is a Bolivian real estate management and publication
platform developed for a Fullstack Junior technical assessment.

The application has three experiences:

- Public real estate portal.
- Private agent workspace.
- Private supervisor workspace.

The existing backend is the source of truth.

## Instruction priority

Project requirements, security and business rules take
precedence over external design skills.

Use external skills as guidance, not as permission to
replace the existing architecture.

## Technology

- Next.js App Router.
- React and TypeScript.
- Tailwind CSS.
- PostgreSQL and Prisma.
- Zod validation.
- JWT authentication using HttpOnly cookies.

Never enable static export.
Never replace the existing backend.
Never introduce a second authentication system.
Never modify the database schema without authorization.
Never install unnecessary dependencies.

## Visual identity

Brand: HABITA.

Design direction:
Premium architectural editorial design inspired by
contemporary real estate and architecture publications.

The interface must feel professional, elegant, calm,
trustworthy and specifically designed for real estate.

Core palette:

- Forest: #173D32
- Deep forest: #102B23
- Ivory: #F7F6F2
- White: #FFFFFF
- Stone: #DADDD6
- Graphite: #202722
- Bronze: #A68759

Use bronze sparingly and verify text contrast.

Use expressive editorial typography for public headings
and highly readable typography for operational interfaces.

Avoid generic SaaS templates, excessive rounded cards,
decorative gradients, glassmorphism, neon colors,
unnecessary animations and excessive shadows.

## Public portal

The public experience must prioritize:

- Property discovery.
- High-quality property imagery.
- Search and filtering.
- Clear property information.
- USD and BOB prices.
- Responsive layouts.
- Accessible navigation.

Only approved properties may be displayed.

Never fabricate property information, statistics,
customer reviews or company credentials.

Demo images must be identified as illustrative
and their sources documented.

## Agent workspace

Agents may:

- Consult their own properties.
- Create properties.
- Edit draft and returned properties.
- Delete their own draft properties.
- Submit draft and returned properties for review.
- Consult review observations and history.

Agents cannot approve properties.
Agents cannot access another agent's private properties.
Agents cannot edit properties under review or approved.

## Supervisor workspace

Supervisors may:

- Consult submitted properties.
- Consult reviewed properties.
- Approve properties under review.
- Return properties with observations.
- Consult review history.

Supervisors cannot create or edit agent properties.

## Property workflow

DRAFT -> IN_REVIEW
IN_REVIEW -> RETURNED
RETURNED -> IN_REVIEW
IN_REVIEW -> APPROVED

Publication dates are assigned by the backend
only when a property is approved.

Never bypass state transitions.

## Security

Never expose environment variables or secrets.
Never read or print .env files.
Never store JWT tokens in localStorage.
Never expose password hashes.
Never trust client-side role or ownership checks.
Never calculate authoritative property prices in the client.
Never call the external exchange-rate provider from the client.
Never weaken origin validation.
Never bypass server-side authorization.
Never use dangerouslySetInnerHTML with user content.
Never proxy arbitrary property image URLs through the server.

Preserve existing API contracts.

## Engineering

Prefer Server Components by default.

Use Client Components only for interaction,
forms and browser-specific behavior.

Reuse existing services and validation schemas.
Keep components modular and strongly typed.
Do not use any to silence TypeScript errors.
Serialize Decimal and Date values before passing
them to Client Components.

Use Spanish for visible interface text.
Use English for code identifiers.
Use Spanish conventional commit messages.

## User experience

Every interactive control must work.

Provide:

- Loading states.
- Empty states.
- Error states.
- Success feedback after confirmed operations.
- Visible form labels.
- Keyboard navigation.
- Visible focus indicators.
- Reduced motion support.
- Confirmation before destructive operations.

Test at desktop, tablet and mobile widths.

## Verification

Before completing each mission:

1. Review changed files.
2. Run npm run typecheck.
3. Run npm run lint.
4. Test the implemented functionality.
5. Review browser screenshots when available.
6. Report known limitations.
7. Explain important architectural decisions.

Never claim a test passed unless it was executed.

Do not commit, push, deploy or perform destructive
database operations without explicit user authorization.

