<h1 align="center">Cătălin-Cristian Cistelican</h1>

<p align="center">
  <b>Full-stack web developer</b> · PHP · JavaScript / TypeScript · MySQL<br>
  The person behind <a href="https://horizen.ro"><b>Horizen</b></a>: websites and custom software built to fit the business.
</p>

<p align="center">
  <a href="https://horizen.ro"><img alt="horizen.ro" src="https://img.shields.io/badge/horizen.ro-portfolio-111?style=flat-square"></a>
  <a href="https://www.linkedin.com/in/cistelican-catalin-cristian-ab56b2162/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-connect-0A66C2?style=flat-square&logo=linkedin&logoColor=white"></a>
  <a href="mailto:hello@horizen.ro"><img alt="Email" src="https://img.shields.io/badge/hello%40horizen.ro-email-EA4335?style=flat-square&logo=gmail&logoColor=white"></a>
  <img alt="Available" src="https://img.shields.io/badge/status-available%20for%20new%20projects-2ea44f?style=flat-square">
</p>

---

### About

Horizen is not an agency. It is me: a freelance developer who takes a project from the
first conversation to well after launch. You work directly with the person who writes
the code, and you get the source code and every access at the end.

I work end-to-end on web products: data modelling, backend, frontend, integrations,
deployment, and the unglamorous parts that keep a system alive in production:
scheduled jobs, imports, webhook retries, audit trails, error handling. Most of my
clients are Romanian companies that need more than a website.

**Open to:** freelance and contract work.

---

### Selected work

My own products are named. Client work is described without naming the client; the
case studies are on [horizen.ro/proiecte](https://horizen.ro/proiecte).

| Project | What it is | Stack |
|---|---|---|
| **Rebs Custom Connection** · own product | WordPress plugin that syncs properties and agents from the REBS CRM into agency sites. 167 shortcodes, licensing, automatic updates. | PHP, WordPress, WP-Cron, REST API, WP-CLI |
| **Chat Bot Asistent** · own product | Salon chatbot that answers questions and books appointments in EvoBeauty, with no external AI and no per-message cost. | PHP, Python, MySQL, GitHub Actions |
| **Warehouse management app** · client work | Stock, material requests and handover reports, with barcode scanning from a phone. | PHP, MySQL, JavaScript |
| **Video course platform** · client work | Approved accounts, video and PDF lessons, saved progress, YouTube import. | PHP, MySQL, JavaScript, YouTube Data API |
| **Online training course** · client work | Lessons, decision quizzes and a verifiable diploma for a European training project. | PHP 8, SQLite, MySQL, JavaScript |

---

### What I build

**Multi-tenant SaaS platforms.** One codebase serving many organisations, each with its
own data, users, branding and plan. Tenant isolation enforced at the query layer, roles a
non-technical admin can manage, and subscription lifecycles: trials, upgrades, failed
payments, cancellation. The hard part is rarely the feature. It is guaranteeing that
tenant A never sees tenant B, including in exports, search results and error logs.

**Marketplaces and e-commerce.** Vendor onboarding, catalogue and stock reservation,
orders split across vendors, commissions and payouts, returns. The edge cases are the
work: partial stock, two customers buying the last item at once, a vendor editing a
product mid-order.

**Internal business tools.** Stock and document management, approval workflows,
barcode capture on phones and handheld scanners, audit reporting, exports the accounting
department accepts. They succeed when someone on the floor can use them without
training, and every change is still traceable six months later.

**Learning platforms.** Courses, question types and grading, progress tracking,
certificates, and a separate portal for each role. Gamification only where it measurably
improves completion.

**Integrations.** Payment gateways with signature-verified webhooks and idempotent
handlers, accounting and CRM sync, chatbot notifications, WordPress plugins that bridge
third-party systems. I assume every external call eventually fails, so these ship with
retries, dead-letter handling and a log a human can read.

**Audits, maintenance and hosting.** Performance, security and code-quality audits with
prioritised fixes; taking over projects started by others; updates, backups, deploys and
migrations off slow hosting.

---

### Stack

- **Backend:** PHP 8 (custom MVC and WordPress), Node.js, Python
- **Databases:** MySQL, MongoDB, SQLite; relational schema design, query tuning
- **Frontend:** JavaScript, TypeScript, React, Next.js, Astro, Vite, HTML/CSS
- **WordPress:** custom plugins, WooCommerce, Elementor Pro, WP-Cron, WP-CLI
- **Infrastructure:** Docker, Caddy, Nginx, GitHub Actions, Vercel, Netlify, VPS
- **Integrations:** REST APIs, webhooks, payment and accounting providers, Google Maps, Leaflet, YouTube Data API

---

### Why most repositories here are private

Client code stays private, and I do not publish client code, names or architecture
here. If you need to assess my work,
I am glad to solve a problem with you live, or talk through how I would approach yours.

**Get in touch:** [hello@horizen.ro](mailto:hello@horizen.ro) · [horizen.ro/contact](https://horizen.ro/contact)
