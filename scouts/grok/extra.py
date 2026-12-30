import json,re,urllib.request,concurrent.futures as cf
exec(open('sweep.py').read().split("GH='")[0].replace("open('/workspace/scout-morning-1228/notion_all.txt')","open('/workspace/scout-morning-1228/notion_all.txt')"))
slugs='n8n clay attio lovable granola vapi mercor cartesia tavus browserbase 11x artisan rox regie writer jasper typeface captions descript framer secureframe watershed persefoni arcadia tempus hippocratic-ai nabla commure stackai moveworks observe chronosphere cribl grafana temporal clickhouse motherduck neon planetscale render railway replicate huggingface anyscale coreweave cerebras groq sambanova etched character ideogram suno luma pika mindtickle lattice cultureamp motive flock flocksafety verkada rillet ironclad spotdraft vercel sentry posthog statsig launchdarkly amplitude heap fullstory braze iterable customerio hightouch census segment rudderstack fivetran airbyte dbtlabs sigma hex mode thoughtspot looker tableau domo alation collibra atlan monte-carlo bigeye anomalo great-expectations dagster prefect astronomer databricks snowflake starburst dremio tecton weightsandbiases wandb scaleai labelbox snorkel surge-ai invisible turing deepgram assemblyai speechmatics elevenlabs heygen synthesia d-id runway openai anthropic cohere ai21 adept inflection perplexity you glean hebbia harvey eudia spellbook evenup supio finch casetext ironcladapp docusign pandadoc loopio responsive qwilt gong chorus clari people-ai outreach salesloft apollo zoominfo seamless lusha cognism 6sense demandbase bombora g2 trustradius capterra gartner forrester'.split()
slugs=list(dict.fromkeys(slugs))
with cf.ThreadPoolExecutor(32) as ex:
    res=list(ex.map(lambda s:(s,gh(s),ashby(s),lever(s)),slugs))
ok=[r for r in res if any(r[1:])]
print('slugs',len(slugs),'nonempty',len(ok))
for o in out:
    if not o['dup']: print(o['src'],'|',o['co'],'|',o['title'],'|',o['loc'],'|',str(o['posted'])[:10],'|',o['id'],'|',o['url'])
json.dump(dict(out=out,res=res),open('extra.json','w'))
