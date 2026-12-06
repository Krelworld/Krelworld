// Command line: `node server/cli.js seed|refresh|evaluate [--no-research] [--budget N] [--only a,b]`
import { db } from './db.js';
import { seed } from './seed.js';
import { refresh, evaluateAll } from './pipeline.js';

const [cmd, ...rest] = process.argv.slice(2);
const flag = n => rest.includes(n);
const val = n => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
db(); seed();
if (cmd === 'seed') console.log('Seeded.');
else if (cmd === 'refresh') {
  const log = await refresh({ research: !flag('--no-research'), researchBudget: val('--budget') ? +val('--budget') : undefined, only: val('--only')?.split(','), full: flag('--full') });
  console.log(log.join('\n'));
} else if (cmd === 'evaluate') console.log(`Evaluated ${evaluateAll()} events`);
else console.log('Usage: node server/cli.js seed|refresh|evaluate [--no-research] [--budget N] [--only g2g,rockwell]');
