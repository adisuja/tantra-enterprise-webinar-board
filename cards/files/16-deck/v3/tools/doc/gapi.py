import json, sys, urllib.request, urllib.parse, certifi, ssl
CTX = ssl.create_default_context(cafile=certifi.where())
TOK = '/Users/adithyamurali/CEO/.secrets/token.json'
def token():
    t = json.load(open(TOK))
    data = urllib.parse.urlencode({'client_id': t['client_id'], 'client_secret': t['client_secret'], 'refresh_token': t['refresh_token'], 'grant_type': 'refresh_token'}).encode()
    r = json.load(urllib.request.urlopen(urllib.request.Request(t.get('token_uri','https://oauth2.googleapis.com/token'), data=data), context=CTX))
    return r['access_token']
AT = None
def call(url, body=None, method=None):
    global AT
    AT = AT or token()
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method or ('POST' if body is not None else 'GET'), headers={'Authorization': 'Bearer '+AT, 'Content-Type': 'application/json'})
    try:
        return json.load(urllib.request.urlopen(req, context=CTX))
    except urllib.error.HTTPError as e:
        print(e.code, e.read().decode()[:2000]); raise

def upload(path, name, parent=None):
    import uuid
    global AT
    AT = AT or token()
    meta = {'name': name}
    if parent: meta['parents'] = [parent]
    b = uuid.uuid4().hex
    body = (f'--{b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(meta)}\r\n--{b}\r\nContent-Type: image/jpeg\r\n\r\n').encode() + open(path, 'rb').read() + f'\r\n--{b}--'.encode()
    req = urllib.request.Request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', data=body, method='POST',
        headers={'Authorization': 'Bearer ' + AT, 'Content-Type': f'multipart/related; boundary={b}'})
    return json.load(urllib.request.urlopen(req, context=CTX))['id']
