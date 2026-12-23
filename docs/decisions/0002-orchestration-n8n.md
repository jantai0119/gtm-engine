# ADR 0002: n8n for orchestration instead of agents running every step

- **Status:** proposed
- **Date:** 2026-12-23

## Context
Repeatable steps (pull job posts, enrich, clean, score, write back) need to run on a schedule or on webhooks, the same way every time. Today these run through several agent chat windows by hand.

## Options considered
| Option | Cost | Pros | Cons |
|---|---|---|---|
| Agents run each step (chat windows / MCP) | Model tokens on every step | Flexible | Inconsistent, expensive per run, rules can be skipped |
| Zapier | Charged per task (each step) | Easy | Gets expensive as steps multiply |
| n8n Cloud | Charged per workflow run, not per step | Visual, HubSpot / Postgres / Anthropic nodes, webhooks and cron | Monthly fee |
| n8n self-hosted | Server cost only | Unlimited runs | Server upkeep |
| Python scripts on a host | Hosting only | Full control | Harder for others to follow |

## Decision
n8n. Fixed steps run deterministically; Claude is called only at judgment steps.

## Evidence
To add: n8n pricing page checked at setup; measured runs per month and Claude cost per run once live.

## Revisit when
A step needs logic n8n handles poorly, in which case move that step to a script called from n8n.
