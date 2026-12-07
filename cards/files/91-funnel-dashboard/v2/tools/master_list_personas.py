"""Match the master prospect list against every active persona, counts only (no contact rows leave this script).

Usage: python3 -I tools/master_list_personas.py <master.csv> <snapshot.json> > worker/src/master_list.js
The master list (Added to Calendar consolidated, 2,752,479 rows) holds email, company, domain, email_type, bucket and
invite history. It has no job titles (6 rows) and no company size, so a persona is matched on what the list holds:
  industry  : the bucket column mapped to the persona's industries, or .edu/.ac.uk domains (Education), or company name words
  country   : the email domain ending (.co.uk, .ie, .ca ...); .com, .io and other global endings leave the country open
  excluded  : personal, role and junk addresses, and anyone who declined an invite before
Title and size are applied when the rows are enriched before a send.
"""
import csv, json, re, sys, collections, datetime

csv.field_size_limit(10 ** 8)
master, snap = sys.argv[1], sys.argv[2]
icps = [i for i in json.load(open(snap))['model']['prospects']['icps'] if i.get('active')]

# bucket label -> LinkedIn industries it stands for (labels like "General 1b" or "B2B 4a" are campaign batches, not industries)
BUCKET = [
    (r'^education|vocational', ['Education', 'E-Learning', 'E-Learning Providers', 'Higher Education']),
    (r'^staffing', ['Staffing and Recruiting']), (r'executive search', ['Executive Search', 'Staffing and Recruiting']),
    (r'career coaching', ['Professional Training and Coaching', 'Professional Training & Coaching']),
    (r'^accounting', ['Accounting']), (r'^insurance|risk management', ['Insurance']),
    (r'fintech', ['Financial Services', 'Fintech']), (r'^banking', ['Banking', 'Financial Services']),
    (r'^financial|wealth|venture capital', ['Financial Services', 'Investment Management']),
    (r'saas|b2b software|web & software|^crm', ['Software Development', 'Computer Software', 'Technology, Information and Internet']),
    (r'it services', ['IT Services and IT Consulting', 'Information Technology & Services']),
    (r'cybersecurity', ['Computer and Network Security']),
    (r'^management|^consulting|^strategy', ['Management Consulting', 'Business Consulting and Services']),
    (r'distribution', ['Wholesale']), (r'logistics', ['Logistics and Supply Chain', 'Transportation, Logistics, Supply Chain and Storage']),
    (r'field services', ['Facilities Services']), (r'energy', ['Renewable Energy', 'Environmental Services']),
    (r'environmental', ['Environmental Services']), (r'life sciences', ['Pharmaceutical Manufacturing', 'Hospitals and Health Care']),
    (r'digital publishing|media|production', ['Media Production', 'Online Audio and Video Media']),
    (r'real state', ['Real Estate']), (r'non-profit|advocacy', ['Non-profit Organizations']),
]
# company name words -> industries (used when the bucket says nothing about industry)
WORDS = [
    (r'\b(agency|digital|marketing|advertis|creative|branding|seo|media|studio|pr)\b', ['Marketing Services', 'Advertising Services', 'Marketing and Advertising']),
    (r'\b(consult|consulting|consultants|advisory|advisors|partners)\b', ['Management Consulting', 'Business Consulting and Services']),
    (r'\b(coach|coaching|training|academy|mentor)\b', ['Professional Training and Coaching', 'Professional Training & Coaching']),
    (r'\b(software|saas|cloud|labs|analytics|data|tech|technologies|systems|ai)\b', ['Software Development', 'IT Services and IT Consulting']),
    (r'\b(recruit|recruiting|recruitment|staffing|talent)\b', ['Staffing and Recruiting']),
    (r'\b(insurance|insure)\b', ['Insurance']), (r'\b(cpa|accounting|accountants)\b', ['Accounting']),
    (r'\b(law|legal|attorneys|solicitors)\b', ['Legal Services']), (r'\b(realty|properties|real estate)\b', ['Real Estate']),
    (r'\b(construction|builders)\b', ['Construction']), (r'\b(logistics|freight)\b', ['Logistics and Supply Chain']),
    (r'\b(capital|financial|finance|wealth|bank)\b', ['Financial Services']), (r'\b(events?)\b', ['Events Services']),
    (r'\b(health|medical|clinic|pharma)\b', ['Hospitals and Health Care']),
]
COUNTRY = {'uk': 'United Kingdom', 'co.uk': 'United Kingdom', 'org.uk': 'United Kingdom', 'ac.uk': 'United Kingdom', 'ie': 'Ireland',
           'ca': 'Canada', 'au': 'Australia', 'com.au': 'Australia', 'nz': 'New Zealand', 'co.nz': 'New Zealand', 'us': 'United States',
           'nl': 'Netherlands', 'be': 'Belgium', 'de': 'Germany', 'se': 'Nordics', 'dk': 'Nordics', 'fi': 'Nordics', 'no': 'Nordics', 'is': 'Nordics',
           'ae': 'United Arab Emirates', 'sg': 'Singapore', 'com.sg': 'Singapore', 'in': 'India', 'co.in': 'India', 'edu': 'United States', 'gov': 'United States'}
GLOBAL = {'com', 'net', 'org', 'io', 'co', 'ai', 'biz', 'tech', 'agency', 'app', 'me', 'info', 'global', 'solutions', 'digital', 'online', 'consulting', 'group', 'services', 'tv', 'vc', 'eu'}

def tld(d):
    p = d.split('.')
    two = '.'.join(p[-2:])
    return two if two in COUNTRY else p[-1]

def industries(bucket, domain, company):
    out = set()
    for part in [b.strip().lower() for b in bucket.split(';') if b.strip()]:
        for rx, ind in BUCKET:
            if re.search(rx, part): out.update(ind)
    if domain.endswith(('.edu', '.ac.uk')): out.update(['Education', 'Higher Education'])
    words = 'name' if not out else None
    if not out:
        for rx, ind in WORDS:
            if re.search(rx, company.lower()): out.update(ind)
    return out, ('list' if words is None else 'company name') if out else None

tot = collections.Counter(); per = {i['name']: collections.Counter() for i in icps}; anyp = collections.Counter()
with open(master, newline='', encoding='utf-8', errors='replace') as f:
    for r in csv.DictReader(f):
        tot['rows'] += 1
        if r['email_type'] != 'business': tot['ex_type'] += 1; continue
        if r['declined_series'].strip(): tot['ex_declined'] += 1; continue
        tot['usable'] += 1
        d = r['domain'].lower().strip(); t = tld(d); ctry = COUNTRY.get(t)
        ind, how = industries(r['bucket'], d, r['company'] or '')
        if ind: tot['with_industry'] += 1
        if ctry: tot['with_country'] += 1
        hit = False
        for i in icps:
            geos = set(i['geos'])
            if ctry and ctry not in geos: continue
            if not ctry and t not in GLOBAL: continue
            if not (ind & set(i['industries'])): continue
            c = per[i['name']]; c['match'] += 1; c['country_known' if ctry else 'country_open'] += 1; c['by_' + ('list' if how == 'list' else 'name')] += 1
            if r['accepted_yes_maybe_series'].strip(): c['said_yes_before'] += 1
            hit = True
        if hit: anyp['match'] += 1

res = {'name': 'Tantra master prospect list', 'file': 'Added_to_Calendar_Consolidated_2026-11-04.csv', 'drive': 'https://drive.google.com/drive/folders/1qoGk36dqDvE-PGNPS52-Og7ZBgRLSWoX',
       'built': '2026-11-04', 'matched_at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
       'rows': tot['rows'], 'usable': tot['usable'], 'excluded_type': tot['ex_type'], 'excluded_declined': tot['ex_declined'],
       'with_industry': tot['with_industry'], 'with_country': tot['with_country'], 'any_persona': anyp['match'],
       'personas': [{'name': i['name'], **{k: per[i['name']][k] for k in ('match', 'country_known', 'country_open', 'by_list', 'by_name', 'said_yes_before')}} for i in icps]}
print('// Generated by tools/master_list_personas.py: counts only, never contact rows.')
print('export default ' + json.dumps(res, indent=1) + ';')
