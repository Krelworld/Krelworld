"""PixelLab client. Scene art and sprites, cached by parameters."""
import base64, io, json, sys, time
from pathlib import Path
from PIL import Image
from . import net
API = 'https://api.pixellab.ai/v2'
ROOT = Path(__file__).resolve().parent.parent

def balance():
    return net.request('GET', f'{API}/balance')['credits']['usd']

def guard():
    floor = json.loads((ROOT / 'budget.json').read_text())['pixellab_usd_floor']
    b = balance()
    if b <= floor + .2: raise SystemExit(f'PixelLab budget reached: ${b:.2f} left, floor ${floor}')

def b64(im):
    b = io.BytesIO(); im.save(b, 'PNG')
    return {'type': 'base64', 'base64': base64.b64encode(b.getvalue()).decode(), 'format': 'png'}

def decode(x):
    s = x['base64'] if isinstance(x, dict) else x
    raw = base64.b64decode(s.split(',')[-1])
    if isinstance(x, dict) and x.get('type') == 'rgba_bytes':
        w = x['width']; return Image.frombytes('RGBA', (w, len(raw) // 4 // w), raw)
    return Image.open(io.BytesIO(raw)).convert('RGBA')

def wait(job):
    while True:
        r = net.request('GET', f'{API}/background-jobs/{job}')
        if r['status'] in ('completed', 'failed', 'cancelled'): return r
        time.sleep(5)

def make(ep, name, endpoint, params, images=None):
    """Generate <ep>/assets/raw/<name>_<i>.png. images: {param_path: PIL} inserted after hashing."""
    raw = Path(ep) / 'assets' / 'raw'; raw.mkdir(parents=True, exist_ok=True)
    images = images or {}
    sig = {'endpoint': endpoint, 'params': params, 'images': {k: net.hashlib.sha256(v.tobytes()).hexdigest()[:12] for k, v in images.items()}}
    meta = raw / f'{name}.json'
    if meta.exists() and json.loads(meta.read_text())['key'] == net.key(sig):
        return sorted(raw.glob(f'{name}_*.png'))
    guard()
    body = json.loads(json.dumps(params))
    for k, im in images.items():
        if k == 'style_image':
            body[k] = {'image': b64(im), 'size': {'width': im.width, 'height': im.height}}
        elif k.startswith('ref'):
            use = params.get('_use', {}).get(k, '')
            body.setdefault('reference_images', []).append({'image': b64(im), 'size': {'width': im.width, 'height': im.height}, 'usage_description': use})
        elif k == 'edit_images':
            body[k] = [{'image': b64(im), 'width': im.width, 'height': im.height}]
        else:
            body[k] = b64(im)
    body.pop('_use', None)
    pend = raw / f'{name}.pending'; old_job = json.loads(pend.read_text()) if pend.exists() else {}
    if old_job.get('key') == net.key(sig): job = old_job['job']; r = wait(job)                 # paid for already: collect it
    else:
        r = net.request('POST', f'{API}/{endpoint}', body); job = r.get('background_job_id')
        if job: pend.write_text(json.dumps({'key': net.key(sig), 'job': job})); r = wait(job)
    pend.unlink(missing_ok=True)
    if r.get('status') in ('failed', 'cancelled'):
        print(name, 'FAILED', json.dumps(r)[:600]); return []
    out = r.get('last_response') or r
    ims = out.get('images') or [out['image']]
    for old in raw.glob(f'{name}_*.png'): old.unlink()
    files = []
    for i, x in enumerate(ims):
        p = raw / f'{name}_{i:02d}.png'; decode(x).save(p); files.append(p)
    usage = r.get('usage') or out.get('usage')
    meta.write_text(json.dumps({'key': net.key(sig), **sig, 'usage': usage, 'job': job}, indent=1))
    net.ledger(ep, {'service': 'pixellab', 'what': name, 'endpoint': endpoint, 'usage': usage})
    print(name, len(files), files[0].name, Image.open(files[0]).size, usage)
    return files
