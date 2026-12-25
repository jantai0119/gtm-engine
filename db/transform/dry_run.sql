-- Read-only checks to run after notion-sync and before 002_load_core.sql.
select
  (select count(*) from raw_notion_applications)                                    as raw_rows,
  (select count(*) from stg_notion_applications where archived)                     as archived,
  (select count(*) from stg_notion_applications where company_key is null)          as no_company,
  (select count(distinct company_raw) from stg_notion_applications)                 as raw_spellings,
  (select count(distinct company_key) from stg_notion_applications)                 as companies_to_create,
  (select count(*) from stg_notion_applications s
     where not exists (select 1 from track_stages t
                       where t.track = 'posted_role' and t.stage = s.status))      as unknown_status,
  (select count(*) from stg_notion_applications where posting_url is null)          as no_posting_url,
  (select count(*) from (select posting_url from stg_notion_applications
     where posting_url is not null group by posting_url having count(*) > 1) d)     as duplicated_posting_urls;
