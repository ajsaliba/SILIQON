# 📓 Project Journal: SILIQON

The project story, one entry per work session: what happened, why, what we learned. Written by a human (Claude can draft
it). Newest at the bottom. Technical detail lives in the linked files; this is the narrative.

---

### 2026-11-02 · From a first build to a deployable, documented site

**What.** The first build of the site came together: a simulator of the DE2-115 drawn on a real photo of the board, the
board's documentation, a pin explorer, an FPGA page, and an Express API over the System CD's pin list. The
`siliqon_test` bring-up design exercises every peripheral the simulator draws. Then a redesign: one typeface (Manrope),
a new logo, an idealworks-style header, a full-screen video hero, and motion that switches off for people who ask for
reduced motion. The hero video went through two versions: first a camera drift over the board photo, then five
generated stills (an engineer writing Verilog, hands typing, a simulation, the FPGA, a silicon die) cut into a 10-second
loop. A phone tester found the menu did not open; the cause was a CSS rule (D8).

**Why.** The site is the project's public face, so it has to look like a real product and work on phones; and it has to
be deployable and maintainable by the whole team, not only by the person who built it.

**How.** The API was reduced to one pure function so the same code answers on Node and on Cloudflare Workers. Eleven
GitHub workflows check, deploy, package and release it. Two version lines (site and Verilog) with notes and Releases.
Documentation in the same structure as our other project.

**Learned.** A `backdrop-filter` silently changes how `position: fixed` children are placed. Workers have no
filesystem. npm overrides look broken in `npm ls` inside workspaces even when they install correctly.

**Next.** Push, tag, add the Cloudflare secrets, replace the board photo, then start the game itself.

---

## Entry template (copy, paste at the bottom, fill in)

```markdown
### YYYY-MM-DD · <short title>

**What.** …

**Why.** …

**How.** …

**Learned.** …

**Next.** …
```
