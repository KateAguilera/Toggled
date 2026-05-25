# Toggled Targeted Review Plan

Sequential execution. 3 cycles each. One at a time.

## Queue

1. [RUNNING] Supabase Edge Functions (job: 3b72afbd)
   - Auth, IDOR, SSRF, input validation, CORS, secrets, error handling
   - Reports: /tmp/toggled-edge-functions-{cycle-N,final}.md

2. [ ] Supabase Migrations & RLS
   - Schema integrity, RLS coverage, missing tables, policy bypass
   - Reports: /tmp/toggled-migrations-{cycle-N,final}.md

3. [ ] React Architecture
   - Component structure, state mgmt, re-renders, prop drilling, context
   - Reports: /tmp/toggled-react-{cycle-N,final}.md

4. [ ] TypeScript
   - Type safety, remaining any usage, interfaces, generics
   - Reports: /tmp/toggled-typescript-{cycle-N,final}.md

5. [ ] Vite + Build Config
   - Bundle optimisation, code splitting, env handling, lovable-tagger
   - Reports: /tmp/toggled-vite-{cycle-N,final}.md

6. [ ] Tailwind + Shadcn UI
   - Consistency, unused classes, theme config, a11y, responsive
   - Reports: /tmp/toggled-tailwind-{cycle-N,final}.md

7. [ ] Auth & Security (holistic)
   - Full auth flow, session handling, XSS, SSRF, IDOR end-to-end
   - Reports: /tmp/toggled-auth-security-{cycle-N,final}.md

8. [ ] Supabase Client Integration
   - Query patterns, real-time, storage, error handling
   - Reports: /tmp/toggled-supabase-client-{cycle-N,final}.md

## Completed

- [x] Broad 5-cycle review (job: c10fafcf) - 73 issues fixed
