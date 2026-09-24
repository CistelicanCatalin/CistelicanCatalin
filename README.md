<h1 align="center">Cătălin-Cristian Cistelican</h1>

<p align="center">
  <b>Full-stack web developer</b> · PHP · JavaScript / TypeScript · MySQL<br>
  I build custom business software — web platforms that companies run their operations on.
</p>

---

### About

I work end-to-end on web products: data modelling, backend, frontend, integrations,
deployment, and the unglamorous parts that keep a system alive in production —
scheduled jobs, imports, webhook retries, audit trails, error handling.

My work is client software delivered under NDA, so my repositories here are private.
What I can share is the kind of problems I solve.

**Open to:** freelance and contract work.

---

### What I build

**Multi-tenant SaaS platforms**

One codebase serving many organisations, each with its own data, users, branding and
plan. Tenant isolation enforced at the query layer, per-tenant configuration and
theming, role-based permissions that a non-technical admin can manage without calling
me, and subscription lifecycles — trials, upgrades, failed payments, cancellation.
Underneath runs the scheduled work nobody sees: reminders, recurring invoices, nightly
aggregation. The hard part is rarely the feature. It is guaranteeing that tenant A can
never see tenant B — including in exports, search results and error logs.

**Marketplaces and e-commerce**

Two-sided platforms where both supply and demand need software. Vendor onboarding and
verification, catalogue and inventory management with stock reservation, checkout,
orders split across several vendors, fulfilment states, commission calculation and
payouts, returns. I have built these both as server-rendered PHP and as modern
JavaScript stacks with one catalogue shared across multiple storefronts. The edge cases
are the work: partial stock, two customers buying the last item at the same moment, a
vendor editing a product mid-order.

**Internal business tools**

The unglamorous software a company actually runs on. Stock and document management,
approval workflows, barcode-driven data capture on phones and handheld scanners,
end-of-shift reconciliation, consumption and audit reporting, exports that the
accounting department will accept without complaint. These projects succeed or fail on
two things: whether someone on the floor can use the thing without training, and
whether every change is still traceable six months later when a number gets disputed.

**Learning and training platforms**

Course and lesson structure, question types and grading, progress tracking and streaks,
certificates, and a separate portal for each role — learner, instructor, administrator,
back office. Gamification where it measurably improves completion rates, not where it
looks good in a demo. Usually paired with organisation-wide reporting, because that is
what the person signing the contract actually wants to see.

**Integrations**

Making someone else's system talk to mine, reliably. Payment gateways with
signature-verified webhooks, idempotent handlers and reconciliation against the
provider's own records. Invoicing and accounting APIs. Two-way CRM synchronisation.
Chat-bot notifications. WordPress plugins that bridge third-party systems into an
existing site. I assume every external call eventually fails, so these ship with
retries, dead-letter handling and a log a human can actually read when a client asks
why an order did not sync.

---

### Stack

- **Backend** — PHP (custom MVC and WordPress), Node.js
- **Databases** — MySQL, MongoDB; relational schema design, query tuning
- **Frontend** — JavaScript, TypeScript, React, Next.js, Vite, HTML/CSS
- **Infrastructure** — Docker, Caddy, Nginx, Vercel, Netlify, VPS and shared hosting
- **Integrations** — REST APIs, webhooks, cron and scheduled jobs, payment and accounting providers
- **Also** — legacy refactoring, production support, Git

---

### A note on the empty repository list

Everything I ship is covered by client confidentiality agreements, so it stays private.
I do not publish client code, screenshots or architecture — including in interviews.
If you need to assess my work, I am glad to solve a problem with you live, or talk
through how I would approach yours.
