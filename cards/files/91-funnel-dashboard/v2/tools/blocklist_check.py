#!/usr/bin/env python3
"""Hourly domain blocklist check for the Control Panel (runs on the engine server, cron /etc/cron.d/tantra-blocklists).

Spamhaus DBL and URIBL answer only their own nameservers over UDP and refuse public resolvers, so this asks those
nameservers directly with dig. Each list must first answer its own test entry as listed; if it does not, every domain is
reported "refused" for that list, never clean. Results go to https://dashboard.jointantra.com/api/bl/results (BL_PUSH_KEY).
"""
import json, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = 'https://dashboard.jointantra.com'
KEY = open('/opt/tantra-bl/key').read().strip()
LISTS = [
    {'key': 'dbl', 'name': 'Spamhaus DBL', 'zone': 'dbl.spamhaus.org', 'ns': 'a.gns.spamhaus.org', 'test': 'dbltest.com',
     'why': {'127.0.1.2': 'spam domain', '127.0.1.4': 'phishing', '127.0.1.5': 'malware', '127.0.1.6': 'botnet', '127.0.1.102': 'abused legit spam',
             '127.0.1.103': 'abused redirector', '127.0.1.104': 'abused phishing', '127.0.1.105': 'abused malware'},
     'listed': lambda ip: ip.startswith('127.0.1.'), 'refused': lambda ip: ip.startswith('127.255.255.')},
    {'key': 'uribl', 'name': 'URIBL', 'zone': 'multi.uribl.com', 'ns': 'aa.uribl.com', 'test': 'test.uribl.com',
     'listed': lambda ip: ip.startswith('127.0.0.') and int(ip.split('.')[3]) & 14 > 0, 'refused': lambda ip: ip in ('127.0.0.1', '127.0.0.255')},
]

def dig(server, name):
    try:
        out = subprocess.run(['dig', '+short', '+time=3', '+tries=2', f'@{server}', name, 'A'], capture_output=True, text=True, timeout=20).stdout
    except Exception:
        return None
    if 'communications error' in out or 'no servers' in out:
        return None
    return [l.strip() for l in out.splitlines() if l.strip() and l[0].isdigit()]

def why(L, ips):
    if L['key'] == 'uribl':
        v = 0
        for ip in ips: v |= int(ip.split('.')[3])
        return ', '.join(n for b, n in [(2, 'black'), (4, 'grey'), (8, 'red')] if v & b) or 'listed'
    return ', '.join(L['why'].get(ip, ip) for ip in ips)

def main():
    req = urllib.request.Request(BASE + '/api/bl/domains', headers={'x-bl-key': KEY, 'user-agent': 'tantra-blocklist-check'})
    domains = json.load(urllib.request.urlopen(req, timeout=30))['domains']
    names = sorted(set(domains))
    by = {d: {'hits': [], 'refused': []} for d in names}
    lists = []
    for L in LISTS:
        ips = dig('8.8.8.8', L['ns'])
        server = ips[0] if ips else None
        test = dig(server, f"{L['test']}.{L['zone']}") if server else None
        ok = bool(test) and any(L['listed'](ip) for ip in test)
        lists.append({'key': L['key'], 'name': L['name'], 'ok': ok})
        if not ok:
            for d in names: by[d]['refused'].append(L['name'])
            continue
        with ThreadPoolExecutor(12) as ex:
            res = dict(zip(names, ex.map(lambda d: dig(server, f"{d}.{L['zone']}"), names)))
        for d, ips in res.items():
            if ips is None or any(L['refused'](ip) for ip in ips): by[d]['refused'].append(L['name']); continue
            hit = [ip for ip in ips if L['listed'](ip)]
            if hit: by[d]['hits'].append({'list': L['name'], 'why': why(L, hit), 'on': d})
    # a subdomain carries its root's listing too
    for d in names:
        root = '.'.join(d.split('.')[-2:])
        if root != d and root in by:
            for h in by[root]['hits']:
                if not any(x['list'] == h['list'] for x in by[d]['hits']): by[d]['hits'].append({**h, 'on': root})
    body = json.dumps({'lists': lists, 'byDomain': by}).encode()
    req = urllib.request.Request(BASE + '/api/bl/results', data=body, method='POST', headers={'x-bl-key': KEY, 'content-type': 'application/json', 'user-agent': 'tantra-blocklist-check'})
    print(urllib.request.urlopen(req, timeout=30).read().decode(), lists, sum(1 for v in by.values() if v['hits']), 'listed')

if __name__ == '__main__':
    main()
