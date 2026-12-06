// Eligibility rules (Main Opportunities) and lineup classification (Moonshots).
// Missing information never silently becomes a fact: unknowns route to "investigate".
import { get, all, getSetting } from './db.js';
import { norm, todayBoston, addMonths } from './util.js';
import { tourCrossRef } from './artists.js';

export function loadEventContext(eventId) {
  const ev = get('SELECT * FROM events WHERE id = ?', eventId);
  const venue = ev.venue_slug ? get('SELECT * FROM venues WHERE slug = ?', ev.venue_slug) : null;
  const performers = all(`SELECT ep.*, a.name, a.norm, a.locality, a.country, a.links, a.tags, a.similar, a.descriptors, a.manual, a.identity_confidence,
      a.research_confidence, a.scale_tier, a.mbid, a.aliases, a.locality_evidence, a.base, a.hometown, a.compat, a.instagram_status, a.management, a.agents, a.label
    FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.removed = 0 ORDER BY ep.billing_order`, eventId);
  const sources = all('SELECT * FROM event_sources WHERE event_id = ?', eventId);
  const changes = all('SELECT * FROM event_changes WHERE event_id = ? ORDER BY id DESC LIMIT 50', eventId);
  return { ev, venue, performers, sources, changes };
}

const isHead = p => p.role === 'headliner' || p.role === 'co_headliner';

/** Locality of a performer in the context of this bill (touring with headliner beats generic locality). */
export function performerLocality(p, ev, headliner) {
  if (p.manual?.locality) return { locality: p.manual.locality, basis: 'manual' };
  if (!isHead(p) && headliner) {
    const x = tourCrossRef(p.artist_id, ev.date, headliner.artist_id);
    if (x?.withHeadliner?.length) return { locality: 'touring', basis: `also on ${headliner.name}'s bills in ${x.withHeadliner.slice(0, 3).join(', ')}` };
  }
  if (p.locality === 'local') return { locality: 'local', basis: (p.locality_evidence || []).filter(e => e.value === 'local').map(e => e.note).join('; ') || 'local evidence' };
  if (p.locality === 'touring') return { locality: 'touring', basis: (p.locality_evidence || []).filter(e => e.value === 'touring').map(e => e.note).slice(0, 2).join('; ') || 'touring evidence' };
  return { locality: 'unknown', basis: 'no reliable evidence of base or tour role yet' };
}

export function classify(ctx) {
  const { ev, venue, performers, sources } = ctx;
  const today = todayBoston();
  const reasons = []; const review = [];
  const ov = ev.override || {};
  const settings = { exclude: getSetting('exclude_kinds', ['non_music', 'tribute', 'dj']), mainH: getSetting('main_horizon_months', 6), moonH: getSetting('moonshot_horizon_months', 12) };

  // ---- category / horizon
  let category = 'none';
  if (venue?.category === 'main' && ev.date <= addMonths(today, venue.horizon_months || settings.mainH)) category = 'main';
  if (venue?.category === 'moonshot' && ev.date <= addMonths(today, venue.horizon_months || settings.moonH)) category = 'moonshot';
  if (ov.category) category = ov.category;

  // ---- lineup status
  const supportTBA = sources.some(s => s.extra?.supportTBA && !s.missing_since) || !!ov.support_tba;
  const heads = performers.filter(isHead);
  const headliner = heads[0] || performers[0] || null;
  const supports = performers.filter(p => p !== headliner && !heads.includes(p));
  const withLoc = performers.map(p => ({ ...p, loc: performerLocality(p, ev, headliner) }));
  // Compare by artist id: withLoc holds copies, so object identity would never match.
  const headIds = new Set([...heads, headliner].filter(Boolean).map(p => p.artist_id));
  const supportLoc = withLoc.filter(p => !headIds.has(p.artist_id));
  const localSupports = supportLoc.filter(p => p.loc.locality === 'local');
  const unknownSupports = supportLoc.filter(p => p.loc.locality === 'unknown');
  const touringSupports = supportLoc.filter(p => p.loc.locality === 'touring');
  const conflicts = ctx.changes.filter(c => c.kind === 'lineup_conflict' || c.kind === 'lineup_dropped_by_source').length > 0;
  let lineupStatus;
  if (ov.lineup_status) lineupStatus = ov.lineup_status;
  else if (!performers.length) lineupStatus = 'unknown';
  else if (conflicts) lineupStatus = 'conflicting';
  else if (localSupports.length) lineupStatus = 'local_support_confirmed';
  else if (supportTBA) lineupStatus = 'support_tba';
  else if (performers.length === 1) lineupStatus = 'headliner_only';
  else lineupStatus = 'complete';

  // ---- bill type: who is the central attraction?
  const headLocs = (heads.length ? withLoc.filter(p => heads.some(h => h.artist_id === p.artist_id)) : withLoc.slice(0, 1)).map(p => p.loc.locality);
  let billType = headLocs.includes('touring') ? 'touring' : headLocs.length && headLocs.every(l => l === 'local') ? 'local' : 'unknown';
  if (ov.bill_type) billType = ov.bill_type;

  // ---- hard exclusions
  let status = 'eligible';
  const viruetteOnBill = performers.some(p => norm(p.name) === 'viruette');
  if (ev.date < today) { status = 'excluded'; reasons.push('Date has passed'); }
  if (ev.status === 'cancelled') { status = 'excluded'; reasons.push('Cancelled'); }
  if (viruetteOnBill) { status = 'excluded'; reasons.push('Viruette already on this bill'); }
  if (settings.exclude.includes(ev.kind)) { status = 'excluded'; reasons.push(`Not a suitable event type (${ev.kind.replace('_', ' ')})`); }
  if (/open mic/i.test(ev.title)) { status = 'excluded'; reasons.push('Open mic'); }
  const blackout = (getSetting('profile', {})?.availability?.blackout || []).find(b => b.from && ev.date >= b.from && ev.date <= (b.to || b.from));
  if (blackout) { status = 'excluded'; reasons.push(`Viruette unavailable (${blackout.from}${blackout.to && blackout.to !== blackout.from ? ' → ' + blackout.to : ''}${blackout.note ? ': ' + blackout.note : ''})`); }
  if (venue?.category === 'excluded') { status = 'excluded'; reasons.push(`${venue.name} is on the excluded list`); }
  if (!venue) { reasons.push(`Venue "${ev.venue_raw}" is not in the directory`); }

  // ---- Main Opportunities rules
  if (status !== 'excluded' && category === 'main') {
    if (billType === 'touring') {
      if (localSupports.length) { status = 'excluded'; reasons.push(`Local support already confirmed: ${localSupports.map(p => `${p.name} (${p.loc.basis})`).join(', ')}`); }
      else if (unknownSupports.length) { status = 'investigate'; reasons.push(`Support status unclear: ${unknownSupports.map(p => p.name).join(', ')} — could be local or travelling`); review.push('support act locality unknown'); }
      else {
        reasons.push(touringSupports.length ? `Touring bill — support acts appear to be travelling (${touringSupports.map(p => p.name).join(', ')}); no local opener identified` : 'Touring headliner; no local opener named in any listing checked (one may still be booked unannounced)');
        if (supportTBA) reasons.push('Support TBA announced');
        if (touringSupports.length >= 2) reasons.push('Crowded touring bill reduces booking potential');
      }
    } else if (billType === 'local') {
      if (performers.length >= 3) { status = 'excluded'; reasons.push(`Local show already has ${performers.length} announced artists`); }
      else reasons.push(`Local show with ${performers.length} announced artist${performers.length === 1 ? '' : 's'}`);
    } else {
      status = 'investigate';
      reasons.push(heads.length || headliner ? `Can't yet tell whether ${headliner?.name || 'the headliner'} is touring or local` : 'No performers identified from listings');
      review.push('headliner locality unknown');
    }
    if (performers.length === 0) { status = status === 'excluded' ? status : 'investigate'; review.push('no lineup extracted'); }
  }

  // ---- Moonshot classification (informative, not hard filters)
  let moonshot = null;
  if (category === 'moonshot') {
    let cls;
    if (!performers.length) cls = 'unknown_lineup';
    else if (localSupports.length) cls = 'existing_local_support';
    else if (supportTBA) cls = 'support_tba';
    else if (supports.length === 0) cls = 'no_local_announced';
    else if (unknownSupports.length) cls = 'unknown_lineup';
    else if (touringSupports.length >= 2) cls = 'apparently_complete';
    else cls = 'touring_support_only';
    const actionable = !['existing_local_support', 'apparently_complete'].includes(cls) && status !== 'excluded';
    moonshot = { class: cls, actionable, list: actionable ? 'shortlist' : 'watchlist' };
    if (status !== 'excluded') status = actionable ? 'eligible' : 'watchlist';
    if (unknownSupports.length) review.push('moonshot support locality unknown');
  }

  if (ov.eligibility) { reasons.unshift(`Manual override: ${ov.eligibility}${ov.reason ? ' — ' + ov.reason : ''}`); status = ov.eligibility; }
  if (lineupStatus === 'conflicting') review.push('conflicting lineup information between sources');
  if ((ev.review_reasons || []).some(r => r.startsWith('auto:'))) review.push(...ev.review_reasons.filter(r => r.startsWith('auto:')).map(r => r.slice(5)));
  for (const p of performers) if (p.identity_confidence === 'ambiguous') review.push(`identity of "${p.name}" is ambiguous`);
  const hints = [];
  if (category !== 'none' && status !== 'excluded' && (lineupStatus === 'headliner_only' || lineupStatus === 'unknown')) hints.push('Check the venue/promoter Instagram or poster for unannounced support');

  return {
    category, status, reasons, review: [...new Set(review)], hints, billType, lineupStatus, supportTBA, moonshot,
    headliner: headliner ? { artist_id: headliner.artist_id, name: headliner.name, country: headliner.country, locality: headliner.locality } : null,
    performers: withLoc.map(p => ({ artist_id: p.artist_id, name: p.name, role: p.role, locality: p.loc.locality, basis: p.loc.basis, country: p.country })),
    override: !!ov.eligibility,
  };
}
