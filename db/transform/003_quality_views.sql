-- Data-quality views over the core tables. Read-only.
create or replace view duplicate_postings with (security_invoker = true) as
select posting_url, count(*) copies, array_agg(stage order by created_at) stages,
       array_agg(id order by created_at) opportunity_ids
from opportunities
where posting_url is not null and posting_url not like '%joinhandshake.com/job-search%'
group by posting_url having count(*) > 1;
