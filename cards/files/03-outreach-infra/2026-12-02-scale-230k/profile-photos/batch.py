import json, subprocess, time, random, os, sys, csv
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from compose import compose
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); W=os.path.join(D,'work'); OUT=os.path.join(D,'branded')
K=open(os.path.expanduser('~/.config/tantra/keys/kie-adi.env')).read().split('KIE_API_KEY=')[1].split()[0]
def api(method,path,body=None):
    cmd=['curl','-s','-X',method,'-H','Authorization: Bearer '+K,'-H','content-type: application/json','https://api.kie.ai'+path]
    if body: cmd+=['-d',json.dumps(body)]
    for _ in range(5):
        try: return json.loads(subprocess.run(cmd,capture_output=True,text=True,timeout=60).stdout)
        except Exception: time.sleep(3)
def run(model,inp):
    t=api('POST','/api/v1/jobs/createTask',{'model':model,'input':inp})['data']['taskId']
    for _ in range(90):
        time.sleep(4); d=(api('GET',f'/api/v1/jobs/recordInfo?taskId={t}') or {}).get('data') or {}
        if d.get('state')=='success': return json.loads(d['resultJson'])['resultUrls'][0], d.get('creditsConsumed') or 0
        if d.get('state')=='fail': raise RuntimeError(d.get('failMsg'))
    raise RuntimeError('timeout')
roster=list(csv.DictReader(open(os.path.join(D,'..','personas.csv'))))
def describe(p):
    rnd=random.Random(p['subdomain'])
    age=rnd.choice(['late 20s','early 30s','mid 30s','late 30s','early 40s','mid 40s'])
    eth=rnd.choice(['white British','white British','white British','British South Asian','Black British','British East Asian','white Irish','mixed race British'])
    if p['gender']=='F':
        hair=rnd.choice(['shoulder length brown hair','long dark hair','a sleek blonde bob','long auburn hair','dark hair tied back','curly dark hair','short blonde hair'])
        wear=rnd.choice(['a navy blazer over a white top','a black blazer over a cream blouse','a charcoal blazer over a light blue blouse','a camel blazer over a white top','a dark green blazer over a black top'])
        who=f'a {eth} woman in her {age} with {hair}, wearing {wear}'
    else:
        hair=rnd.choice(['short dark hair','short brown hair with light stubble','neatly styled black hair','short fair hair','close cropped hair and a trimmed beard','wavy brown hair'])
        wear=rnd.choice(['a charcoal blazer over a light blue open collar shirt','a navy suit jacket over a white shirt','a grey blazer over a black crew neck','a navy blazer over a light pink shirt','a dark blazer over a white open collar shirt'])
        who=f'a {eth} man in his {age} with {hair}, wearing {wear}'
    return ('Professional corporate headshot photo of '+who+', friendly confident natural smile, looking at camera, head and shoulders centred, soft studio lighting, '
            'plain deep violet studio background, shallow depth of field, photorealistic, sharp focus, LinkedIn profile photo, no text, no logos')
def one(p):
    name=f"{p['subdomain']}.jpg"; out=os.path.join(OUT,name)
    if os.path.exists(out): return name,0,'exists'
    try:
        u,c1=run('z-image',{'prompt':describe(p),'aspect_ratio':'1:1'})
        raw=os.path.join(W,p['subdomain']+'-raw.png'); subprocess.run(['curl','-s','-o',raw,u],check=True)
        cu,c2=run('recraft/remove-background',{'image':u})
        cut=os.path.join(W,p['subdomain']+'-cut.png'); subprocess.run(['curl','-s','-o',cut,cu],check=True)
        compose(Image.open(raw).convert('RGB'),Image.open(cut).convert('RGBA'),out)
        return name,c1+c2,'ok'
    except Exception as e: return name,0,'FAIL '+str(e)[:80]
only=sys.argv[1:] 
todo=[p for p in roster if not only or p['subdomain'] in only]
tot=0
with ThreadPoolExecutor(8) as ex:
    for name,c,st in ex.map(one,todo):
        tot+=c; print(name,st,c,flush=True)
print('TOTAL credits',tot)
