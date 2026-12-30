import json,re,sys,concurrent.futures as cf,urllib.request,urllib.error
notion=open('/workspace/scout-morning-1228/notion_all.txt').read().lower()
INC=re.compile(r'\b(intern|internship|co-op|coop)\b',re.I)
KW=re.compile(r'sales|solution|gtm|go-to-market|go to market|revenue|rev ?ops|operations|strategy|product manag|product owner|program manag|project manag|customer|client|consult|implementation|partner|business|analyst|analytics|marketing|growth|account|success|deploy|technical program|tpm|apm|pipeline|data analyst|business analyst|enablement|presales|pre-sales|onboarding|forward deployed|founding|bizops|biz ops|founder|chief of staff|ops\b|product ops',re.I)
EXC=re.compile(r'software engineer|swe\b|research|scientist|machine learning|hardware|mechanical|electrical|firmware|phd|legal|accounting|tax|audit|recruit|people|hr\b|finance intern|treasury|design(er)? intern|data engineer|security engineer|embedded|backend|frontend|full[- ]stack|india|canada|london|uk\b|toronto|singapore|dublin|germany|japan|mexico|brazil|poland|spain|paris|sydney|tokyo',re.I)
def get(url,data=None,hdr=None,t=25):
    h={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36','Accept':'application/json'}
    if hdr:h.update(hdr)
    req=urllib.request.Request(url,data=data,headers=h)
    with urllib.request.urlopen(req,timeout=t) as r: return json.loads(r.read().decode('utf-8','ignore'))
out=[];fails=[]
def keep(src,co,title,loc,url,jid,posted=''):
    if not INC.search(title) or not KW.search(title): return
    if EXC.search(title+' '+(loc or '')): return
    dup = (str(jid).lower() in notion) or (url.lower() in notion)
    out.append(dict(src=src,co=co,title=title,loc=loc,url=url,id=str(jid),posted=posted,dup=dup))
def gh(slug):
    try: d=get(f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs')
    except Exception as e: fails.append(('gh',slug,str(e)[:40]));return 0
    for j in d.get('jobs',[]): keep('Greenhouse',slug,j['title'],j['location']['name'],j['absolute_url'],j['id'],j.get('updated_at',''))
    return len(d.get('jobs',[]))
def ashby(slug):
    try: d=get(f'https://api.ashbyhq.com/posting-api/job-board/{slug}')
    except Exception as e: fails.append(('ashby',slug,str(e)[:40]));return 0
    for j in d.get('jobs',[]): keep('Ashby',slug,j['title'],j.get('location',''),j['jobUrl'],j['id'],j.get('publishedAt',''))
    return len(d.get('jobs',[]))
def lever(slug):
    try: d=get(f'https://api.lever.co/v0/postings/{slug}?mode=json')
    except Exception as e: fails.append(('lever',slug,str(e)[:40]));return 0
    for j in d: keep('Lever',slug,j['text'],j.get('categories',{}).get('location',''),j['hostedUrl'],j['id'],j.get('createdAt',''))
    return len(d)
def wd(spec):
    host,tenant,site=spec
    n=0
    for q in ['intern','internship 2027']:
      for off in (0,20,40):
        try: d=get(f'https://{host}/wday/cxs/{tenant}/{site}/jobs',data=json.dumps({"appliedFacets":{},"limit":20,"offset":off,"searchText":q}).encode(),hdr={'Content-Type':'application/json'})
        except Exception as e: fails.append(('wd',tenant,str(e)[:40]));return n
        ps=d.get('jobPostings',[])
        for j in ps:
            if 'title' not in j or 'externalPath' not in j: continue
            rid=(j.get('bulletFields') or [''])[0]
            keep('Workday',tenant,j['title'],j.get('locationsText',''),f"https://{host}/en-US/{site}{j['externalPath']}",rid,j.get('postedOn',''))
        n+=len(ps)
        if len(ps)<20: break
    return n
GH='stripe airbnb databricks datadog cloudflare figma asana gitlab mongodb twilio okta elastic samsara brex robinhood coinbase discord dropbox pinterest reddit lyft instacart affirm chime toast gusto rubrik purestorage servicetitan appian relaypro trace3 roblox squarespace duolingo vercel scaleai anthropic gleanwork gongio highspot clari amplitude mixpanel contentful sigmacomputing fivetran dbtlabs postman grammarly flexport verkada anduril zoominfo sproutsocial braze iterable klaviyo attentive yext datarobot alteryx c3iot celonis uipath newrelic pagerduty sumologic airtable webflow zapier calendly smartsheet qualtrics zscaler nutanix sofi marqeta carta checkr benchling veeva medallia momentive dynatrace splunk paloaltonetworks fortinet netskope arista axon cohesity tanium tenable wiz abnormalsecurity drata 6sense seismic outreach salesloft apollo gainsight pendo fullstory heap launchdarkly circleci jfrog harness snyk sourcegraph netlify tripactions navan monzo nerdwallet doordashusa wayfair etsy peloton block cashapp intercom zendesk freshworks hubspot docusign boxinc ringcentral 8x8 vonage bandwidth five9 talkdesk genesys sprinklr hootsuite later ziprecruiter indeed glassdoor handshake coursera udemy chegg quizlet nuro aurora waymo cruise zoox rivian lucid tesla spacex planet relativity hightouch census rudderstack segment mparticle tealium twitch riotgames epicgames unity niantic scopely wbgames ea activision'.split()
AS='openai notion ramp linear anysphere perplexity harvey sierra decagon clay hex writer cohere elevenlabs runway synthesia vanta deel rippling mercury plaid modal replit supabase posthog retool vercel baseten together-ai fireworks-ai pinecone weaviate langchain llamaindex crusoe lambda cognition glean gamma tome mintlify resend warp raycast loom pylon attio unify default common-room hightouch dbt-labs airbyte sardine persona alloy unit lithic moderntreasury method tabs rillet campfire numeric basis hebbia rogo legora eudia abridge ambience suki tennr cursor simular primordial-labs whale string assured partly'.split()
LV='palantir plaid kraken zoox outreach mistral spotify netflix atlassian canva lime nextdoor quora eventbrite yelp grammarly shieldai saronic'.split()
WD=[('nvidia.wd5.myworkdayjobs.com','nvidia','NVIDIAExternalCareerSite'),('salesforce.wd12.myworkdayjobs.com','salesforce','External_Career_Site'),('adobe.wd5.myworkdayjobs.com','adobe','external_experienced'),('workday.wd5.myworkdayjobs.com','workday','Workday'),('capitalone.wd12.myworkdayjobs.com','capitalone','Capital_One'),('motorolasolutions.wd5.myworkdayjobs.com','motorolasolutions','Careers'),('cadence.wd1.myworkdayjobs.com','cadence','External_Careers'),('dell.wd1.myworkdayjobs.com','dell','External'),('hp.wd5.myworkdayjobs.com','hp','ExternalCareerSite'),('crowdstrike.wd5.myworkdayjobs.com','crowdstrike','crowdstrikecareers'),('intel.wd1.myworkdayjobs.com','intel','External'),('amat.wd1.myworkdayjobs.com','amat','External'),('qtsdatacenters.wd5.myworkdayjobs.com','qtsdatacenters','qts'),('paypal.wd1.myworkdayjobs.com','paypal','jobs'),('mastercard.wd1.myworkdayjobs.com','mastercard','CorporateCareers'),('visa.wd1.myworkdayjobs.com','visa','Visa'),('autodesk.wd1.myworkdayjobs.com','autodesk','Ext'),('snowflake.wd1.myworkdayjobs.com','snowflake','Snowflake_Careers'),('zoom.wd5.myworkdayjobs.com','zoom','Zoom'),('vmware.wd1.myworkdayjobs.com','vmware','VMware'),('broadcom.wd1.myworkdayjobs.com','broadcom','External_Career'),('tmobile.wd1.myworkdayjobs.com','tmobile','External'),('verizon.wd12.myworkdayjobs.com','verizon','verizon-careers'),('att.wd1.myworkdayjobs.com','att','ATTGeneral'),('3m.wd1.myworkdayjobs.com','3m','Search'),('kla.wd1.myworkdayjobs.com','kla','Search'),('analogdevices.wd1.myworkdayjobs.com','analogdevices','External'),('micron.wd1.myworkdayjobs.com','micron','External'),('expedia.wd5.myworkdayjobs.com','expedia','search'),('disney.wd5.myworkdayjobs.com','disney','disneycareer'),('warnerbros.wd5.myworkdayjobs.com','warnerbros','global'),('fis.wd5.myworkdayjobs.com','fis','SearchJobs'),('fiserv.wd5.myworkdayjobs.com','fiserv','EXT'),('gen.wd1.myworkdayjobs.com','gen','careers'),('equinix.wd1.myworkdayjobs.com','equinix','External'),('lexisnexis.wd5.myworkdayjobs.com','relx','RELX'),('principal.wd5.myworkdayjobs.com','principal','Principal')]
stats={}
with cf.ThreadPoolExecutor(8) as ex:
    fs={ex.submit(gh,s):('gh',s) for s in GH}
    fs.update({ex.submit(ashby,s):('ashby',s) for s in AS})
    fs.update({ex.submit(lever,s):('lever',s) for s in LV})
    fs.update({ex.submit(wd,s):('wd',s[1]) for s in WD})
    for f in cf.as_completed(fs): 
        try: stats[fs[f]]=f.result()
        except Exception as e: fails.append((fs[f][0],fs[f][1],'EXC '+str(e)[:40])); stats[fs[f]]=0
json.dump(dict(out=out,fails=fails,stats={f'{a}:{b}':v for (a,b),v in stats.items()}),open('/workspace/scout-morning-1228/sweep.json','w'),indent=1)
ok=sum(1 for v in stats.values() if v)
print('sources',len(stats),'nonempty',ok,'fails',len(fails),'matches',len(out),'new',sum(1 for o in out if not o['dup']))
for o in out:
    if not o['dup']: print(o['src'],'|',o['co'],'|',o['title'],'|',o['loc'],'|',o['posted'],'|',o['id'],'|',o['url'])
