# 📚 Documentation map

> Start here. Every question has **one** file that answers it. If two files disagree, the one marked ✅ wins and the other
> is fixed the same day. Updated 2026-11-02 (`site-v0.2.0`, `verilog-v0.1.0`).

## Non-technical (what and how to use)
| I want to… | Read |
|---|---|
| Understand the project in 5 minutes | [`USER_GUIDE.md`](USER_GUIDE.md) Part A |
| Install, run, use the simulator, deploy | [`USER_GUIDE.md`](USER_GUIDE.md) Part B ✅ commands |
| Know where the project stands and where to continue | [`../START_HERE.md`](../START_HERE.md) · [`log/STATUS.md`](log/STATUS.md) |
| Follow the project story (what / when / why) | [`JOURNAL.md`](JOURNAL.md) |

## Technical (how it is built)
| I want to… | Read |
|---|---|
| See all layers, languages, libraries, versions and interfaces | [`ARCHITECTURE.md`](ARCHITECTURE.md) ✅ structure |
| Every design decision and its status | [`knowledge/implementation-decisions.md`](knowledge/implementation-decisions.md) ✅ decisions |
| Every modelling assumption and its source | [`knowledge/assumptions.md`](knowledge/assumptions.md) ✅ assumptions |
| Which file does what (module map) | [`knowledge/README.md`](knowledge/README.md) |
| How an area works inside | [`how-site-works.md`](how-site-works.md) · [`how-simulator-works.md`](how-simulator-works.md) · [`how-api-works.md`](how-api-works.md) · [`how-designs-work.md`](how-designs-work.md) · [`how-ci-works.md`](how-ci-works.md) · [`how-containers-work.md`](how-containers-work.md) |
| Deploy to Cloudflare | [`how-site-works.md`](how-site-works.md#deploying-to-cloudflare) ✅ deploy |
| Which version is current, what each version changed, how to tag one | [`releases/README.md`](releases/README.md) ✅ versions · repo [`README.md`](../README.md) (current version + every directory) |
| Contribute a change | [`../CONTRIBUTING.md`](../CONTRIBUTING.md) |
| Report a vulnerability | [`../SECURITY.md`](../SECURITY.md) |
| Commit-level history | [`log/WORKLOG.md`](log/WORKLOG.md) |

## Who writes what, and when
| File | Written by | When |
|---|---|---|
| `JOURNAL.md` | a human, drafted by Claude if useful | end of each work session |
| `log/WORKLOG.md`, `log/STATUS.md` | whoever commits (or Claude Code) | every commit / end of session |
| `knowledge/implementation-decisions.md` | whoever makes the decision | in the same PR as the change |
| `ARCHITECTURE.md` | whoever adds a layer, language or library, or bumps a version | in the same PR |
| `USER_GUIDE.md` | whoever changes a command or a workflow | in the same PR |
| `releases/<tag>.md` + `releases/README.md` | whoever makes the release | in the release PR |
| every other `.md` that describes the changed code (`how-*-works.md`, READMEs) | whoever makes the change | in the same PR, every change (CI warns when an area changes without its doc) |

> [!TIP]
> **End-of-session ritual (5 min):** one `JOURNAL.md` entry → `log/STATUS.md` up to date → commit `docs: journal <date>`.
