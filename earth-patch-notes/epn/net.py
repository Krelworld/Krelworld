"""Shared HTTP + cache layer. Every paid call goes through cached(), which stores
the result, its exact parameters and its cost so nothing is ever bought twice.

Credentials: none live here. In the cloud session the proxy injects them. Locally,
set PIXELLAB_API_KEY / ELEVENLABS_API_KEY in the shell.
"""
import base64, hashlib, io, json, os, subprocess, time, urllib.request, urllib.error
from pathlib import Path

def _headers(host):
    h = {'Content-Type': 'application/json', 'User-Agent': 'earth-patch-notes/1'}
    if 'pixellab' in host and os.environ.get('PIXELLAB_API_KEY'):
        h['Authorization'] = 'Bearer ' + os.environ['PIXELLAB_API_KEY']
    if 'elevenlabs' in host and os.environ.get('ELEVENLABS_API_KEY'):
        h['xi-api-key'] = os.environ['ELEVENLABS_API_KEY']
    return h

def request(method, url, body=None, raw=False, tries=7):
    data = json.dumps(body).encode() if body is not None else None
    for k in range(tries):
        try:
            r = urllib.request.Request(url, data=data, method=method, headers=_headers(url))
            with urllib.request.urlopen(r, timeout=600) as f:
                b = f.read()
                return (b, dict(f.headers)) if raw else json.loads(b)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf8', 'replace')[:1200]
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(min(30, 4 * 2 ** k)); continue
            raise SystemExit(f'{method} {url} -> {e.code}: {msg}')
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if method != 'GET' or k == tries - 1: raise
            time.sleep(4 * 2 ** k)

def key(params):
    return hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()[:12]

def ledger(folder, row):
    """Append one line per paid call: <episode>/ledger.jsonl"""
    with open(Path(folder) / 'ledger.jsonl', 'a') as f:
        f.write(json.dumps({'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), **row}) + '\n')
