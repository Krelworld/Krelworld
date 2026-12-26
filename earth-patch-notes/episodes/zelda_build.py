"""Build script.md from script.src.md by inserting exact quotations from research files.
Usage: python3 zelda_build.py <episode folder> <research.md> [<voices.md>]
{B11} becomes quotation B11 of the first file; {B11~2} becomes its first two sentences.
{V1.2} becomes entry 1.2 of the voices file (essayists, critics, modders, fans); {V1.2~1} its first sentence.
Words are never altered, only cut at a sentence end. In voices entries, a stray space left before punctuation by
the page reader is closed up."""
import re, sys, os
ep, research = sys.argv[1], sys.argv[2]
r = open(research).read()
Q = {m.group(1): m.group(2).strip() for m in re.finditer(r'\*\*([A-Z]\d+)\.[^\n]*\n+> ([^\n]+)', r)}
if len(sys.argv) > 3:
    v = open(sys.argv[3]).read()
    for m in re.finditer(r'\*\*(\d+\.\d+)(?: ★)?\*\*[^\n]*\n+> ([^\n]+)', v):
        Q['V' + m.group(1)] = re.sub(r'\s+([.,;:!?])', r'\1', m.group(2).strip())
KEY = r'\{([A-Z]\d+(?:\.\d+)?)(?:~(\d+))?\}'
s = open(os.path.join(ep, 'script.src.md')).read()
keys = [m.group(1) for m in re.finditer(KEY, s)]
missing = sorted({k for k in keys if k not in Q})
if missing: raise SystemExit('missing quotations: ' + ', '.join(missing))
bad = [k for k in set(keys) if re.search(r'[\u3040-\u30ff\u4e00-\u9fff]', Q[k])]
if bad: raise SystemExit('Japanese-language quotations must be paraphrased, not inserted: ' + ', '.join(sorted(bad)))
def put(m):
    q = Q[m.group(1)].strip('“”"')
    if m.group(2):
        parts = re.split(r'(?<=[.!?])\s+', q)
        q = ' '.join(parts[:int(m.group(2))])
    return '"' + q + '" (' + m.group(1) + ')'
out = re.sub(KEY, put, s)
open(os.path.join(ep, 'script.md'), 'w').write(out)
narr = re.sub(r'\[[^\]]*\]', '', out)
v = sum(1 for k in keys if k.startswith('V') and '.' in k)
print(ep, len(keys), 'quotations placed,', len(set(keys)), 'distinct,', v, 'from outside voices;', len(narr.split()), 'words')
