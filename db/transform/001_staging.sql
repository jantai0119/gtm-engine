-- T of ELT, part 1: read the raw Notion page objects as typed columns.
-- Pure functions + a view: nothing here writes data.

-- Join a Notion rich_text / title array into plain text.
create or replace function notion_text(arr jsonb) returns text
language sql immutable as $$
  select nullif(string_agg(x->>'plain_text', '' order by ord), '')
  from jsonb_array_elements(coalesce(arr, '[]'::jsonb)) with ordinality as t(x, ord)
$$;

-- Company merge key. Mirrors the rule used in the dry run:
-- lowercase, & -> and, drop bracketed text, punctuation and legal suffixes.
create or replace function company_key(name text) returns text
language sql immutable as $$
  select nullif(trim(regexp_replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(replace(lower(coalesce(name, '')), '&', ' and '), '\(.*?\)', '', 'g'),
        '[^a-z0-9 ]', ' ', 'g'),
      '\m(inc|incorporated|llc|ltd|limited|corp|corporation|co|company|plc|gmbh|lp|holdings|group|the)\M', ' ', 'g'),
    '\s+', ' ', 'g')), '')
$$;

-- Spellings the rule can't catch. Reviewable: source/confirmed live in company_name_map.
create table if not exists company_key_overrides (
  raw_key       text primary key,
  canonical_key text not null,
  note          text
);
insert into company_key_overrides (raw_key, canonical_key, note) values
  ('anduril industries',    'anduril',        'same company'),
  ('jpmorganchase',         'jpmorgan chase', 'same company'),
  ('keysight technologies', 'keysight',       'same company'),
  ('marvell technology',    'marvell',        'same company'),
  ('rsm us',                'rsm',            'same company'),
  ('veeam software',        'veeam',          'same company')
on conflict (raw_key) do update set canonical_key = excluded.canonical_key, note = excluded.note;
alter table company_key_overrides enable row level security;

create or replace view stg_notion_applications with (security_invoker = true) as
with p as (
  select page_id, payload->'properties' as pr, payload->>'url' as notion_url,
         (payload->>'created_time')::timestamptz as created_at,
         (payload->>'last_edited_time')::timestamptz as updated_at,
         (payload->>'archived')::boolean as archived
  from raw_notion_applications
), f as (
  select
    page_id, notion_url, created_at, updated_at, archived,
    notion_text(pr->'Name'->'title')                       as title,
    -- one row has a blank Company: fall back to the text before the first dash in the title
    coalesce(notion_text(pr->'Company'->'rich_text'),
             trim(split_part(notion_text(pr->'Name'->'title'), ' – ', 1))) as company_raw,
    notion_text(pr->'Role'->'rich_text')                   as role,
    pr->'URL'->>'url'                                      as posting_url,
    pr->'Status'->'select'->>'name'                        as status,
    pr->'Fit'->'select'->>'name'                           as fit,
    notion_text(pr->'Why fit'->'rich_text')                as why_fit,
    pr->'Source'->'select'->>'name'                        as source,
    pr->'Location'->'select'->>'name'                      as location,
    pr->'Owner'->'select'->>'name'                         as pipeline_owner,
    pr->'Resume version'->'select'->>'name'                as resume_version,
    notion_text(pr->'Req ID'->'rich_text')                 as req_id,
    notion_text(pr->'Internship term'->'rich_text')        as internship_term,
    notion_text(pr->'Confirmation'->'rich_text')           as confirmation,
    notion_text(pr->'Work auth notes'->'rich_text')        as work_auth_notes,
    notion_text(pr->'Notes'->'rich_text')                  as notes,
    coalesce((pr->'High priority'->>'checkbox')::boolean, false) as high_priority,
    (pr->'Date applied'->'date'->>'start')::date           as date_applied,
    (pr->'Deadline'->'date'->>'start')::date               as deadline
  from p
)
select f.*,
       coalesce(o.canonical_key, company_key(f.company_raw)) as company_key,
       o.raw_key is not null                                   as key_overridden
from f
left join company_key_overrides o on o.raw_key = company_key(f.company_raw);
