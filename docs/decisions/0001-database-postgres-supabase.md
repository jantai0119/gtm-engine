# ADR 0001: Own CRM on Postgres (Supabase) instead of HubSpot or Notion

- **Status:** proposed
- **Date:** 2026-12-23

## Context
The current setup is a Notion database filled by AI agents, with rules kept in Notion docs that the agents do not always follow. The project needs a data model with enforced rules (fixed value lists, unique keys, relationships), an API for automations, and full control over scoring and audit fields.

## Options considered
| Option | Cost | Pros | Cons |
|---|---|---|---|
| Notion database | Existing | Already in use | Weak constraints, rules are suggestions, limited relational modelling |
| HubSpot free CRM | Free tier | Industry standard, strong API and MCP connector | Custom objects and workflow automation sit behind paid tiers; less control over schema |
| Postgres on Supabase | Free tier to start | Full relational model, enforced enums and keys, SQL, built-in API and auth | Interface has to be built |

## Decision
Postgres on Supabase. Enforced constraints replace rules that agents can ignore, and building the data model is a core skill this project is meant to show.

## Evidence
To add: Supabase free-tier limits checked on the pricing page at setup time.

## Revisit when
The interface work starts to outweigh the benefit, in which case mirror the data into HubSpot.
