"""Build script.md from script.src.md by inserting exact quotations from a research file.
Usage: python3 build.py <research.md>. A {B11} in the source becomes the quotation numbered B11 there."""
import re, sys
r = open(sys.argv[1]).read()
Q = {m.group(1): m.group(2).strip() for m in re.finditer(r'\*\*([A-Z]\d+)\.\*\*[^\n]*\n+> ([^\n]+)', r)}
s = open('script.src.md').read()
missing = sorted({k for k in re.findall(r'\{([A-Z]\d+)\}', s) if k not in Q})
if missing: raise SystemExit('missing quotations: ' + ', '.join(missing))
used = re.findall(r'\{([A-Z]\d+)\}', s)
out = re.sub(r'\{([A-Z]\d+)\}', lambda m: '"' + Q[m.group(1)] + '" (' + m.group(1) + ')', s)
open('script.md', 'w').write(out)
narr = re.sub(r'\[[^\]]*\]', '', out)
print(len(used), 'quotations placed,', len(set(used)), 'distinct;', len(narr.split()), 'words')
