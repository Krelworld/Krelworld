"""Build script.md from script.src.md by inserting exact quotations from a research file.
Usage: python3 zelda_build.py <episode folder> <research.md>
{B11} becomes quotation B11; {B11~2} becomes its first two sentences. Text is never altered, only cut at a
sentence end."""
import re, sys, os
ep, research = sys.argv[1], sys.argv[2]
r = open(research).read()
Q = {m.group(1): m.group(2).strip() for m in re.finditer(r'\*\*([A-Z]\d+)\.[^\n]*\n+> ([^\n]+)', r)}
s = open(os.path.join(ep, 'script.src.md')).read()
keys = re.findall(r'\{([A-Z]\d+)(?:~\d+)?\}', s)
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
out = re.sub(r'\{([A-Z]\d+)(?:~(\d+))?\}', put, s)
open(os.path.join(ep, 'script.md'), 'w').write(out)
narr = re.sub(r'\[[^\]]*\]', '', out)
print(ep, len(keys), 'quotations placed,', len(set(keys)), 'distinct;', len(narr.split()), 'words')
