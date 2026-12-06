// Minimal iCalendar (RFC 5545) reader shared by the iCal-feed adapters.
// Handles line folding, property parameters, text escapes and the three DTSTART forms
// (UTC "Z", TZID-local, all-day VALUE=DATE). Times are returned in Boston local time.

const TZ = 'America/New_York';

/** @returns {Array<Record<string, {value: string, params: Record<string,string>}>>} one object per VEVENT */
export function parseIcs(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const out = []; let cur = null; let depth = 0;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; depth = 0; continue; }
    if (!cur) continue;
    if (line.startsWith('BEGIN:')) { depth++; continue; } // nested VALARM etc.
    if (line.startsWith('END:') && depth) { depth--; continue; }
    if (line === 'END:VEVENT') { out.push(cur); cur = null; continue; }
    if (depth) continue;
    const m = line.match(/^([A-Za-z0-9-]+)((?:;[^:;]+=(?:"[^"]*"|[^:;]*))*):(.*)$/);
    if (!m) continue;
    const params = {};
    for (const p of m[2].split(';').filter(Boolean)) { const [k, ...v] = p.split('='); params[k.toUpperCase()] = v.join('=').replace(/^"|"$/g, ''); }
    const key = m[1].toUpperCase();
    if (!(key in cur)) cur[key] = { value: m[3], params };
  }
  return out;
}

export function icsText(prop) {
  if (!prop) return '';
  return String(prop.value ?? prop).replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}

/** DTSTART/DTEND → { date: 'YYYY-MM-DD', time: 'HH:MM'|null } in Boston local time. */
export function icsDateTime(prop) {
  if (!prop) return null;
  const v = String(prop.value || '').trim();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (prop.params?.VALUE === 'DATE' || !m[4]) return { date, time: null };
  if (m[7]) { // UTC → Boston
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map(p => [p.type, p.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
  }
  return { date, time: `${m[4]}:${m[5]}` }; // TZID (assumed America/New_York for these feeds) or floating
}
