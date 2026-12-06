// Seed data supplied by the band or verified during setup research (see source_url fields).
// Seeding only inserts missing rows — it never overwrites edits made in the app.

export const PROMOTERS = [
  { slug: 'get-to-the-gig', name: 'Get To The Gig Boston', aliases: ['Get To The Gig', 'G2G', 'Get2TheGig', 'NICE, an LLC', 'Get To The Gig Boston Presents'], website: 'https://www.get2thegigbos.com/', instagram: 'get2thegigbos', relationship: 'established',
    notes: 'Routing supplied directly by the band (Dec 2026): Crystal Ballroom → Jordan Prange; all other G2G shows → Annabeth Kelly. Alex Pickert no longer works for G2G. G2G co-presented Viruette at The Rockwell (2025-06-28).' },
  { slug: 'massconcerts', name: 'MassConcerts', aliases: ['Mass Concerts', 'MassConcerts presents'], website: 'https://www.massconcerts.com/', instagram: null, relationship: 'some',
    notes: 'Co-presented Viruette at The Rockwell on 2025-06-28 (with Get To The Gig). Confirm the relationship level and contact in Promoters & Contacts.' },
  { slug: 'middle-east', name: 'The Middle East (in-house)', aliases: ['The Middle East', 'The Middle East presents', 'Middle East', 'The Middle East & ZuZu', 'Sonia presents'], website: 'https://mideastclub.com/', instagram: 'mideastclub', relationship: 'some',
    notes: 'Presented the Himalayas / Viruette / Griffin Benton show, Middle East Upstairs, 2026-06-04.' },
  { slug: 'crossroads-presents', name: 'Crossroads Presents (Live Nation)', aliases: ['Crossroads Presents', 'Crossroads', 'Live Nation', 'Live Nation Boston', 'Crossroads Presents / Live Nation'], website: 'https://crossroadspresents.com/', instagram: null, relationship: 'none',
    notes: 'Books Brighton Music Hall and Paradise Rock Club. Published booking guidance indicates touring artists frequently bring their own support.' },
  { slug: 'bowery-boston', name: 'Bowery Boston (The Bowery Presents)', aliases: ['The Bowery Presents', 'Bowery Presents', 'Bowery Boston', 'AEG Presents'], website: 'https://bowerypresents.com/', instagram: null, relationship: 'none',
    notes: 'Books The Sinclair, Royale, Roadrunner. Public submission route: info@boweryboston.com (to be re-verified).' },
  { slug: 'rockwell', name: 'The Rockwell (in-house)', aliases: ['The Rockwell', 'Rockwell'], website: 'https://therockwell.org/', instagram: 'rockwellthtr', relationship: 'some', notes: 'Viruette has played The Rockwell (2025-06-28 headline, 2025-12-08 supporting Big Special).' },
  { slug: 'deep-cuts', name: 'Deep Cuts (in-house)', aliases: ['Deep Cuts'], website: 'https://www.deepcuts.rocks/', instagram: null, relationship: 'some', notes: 'Viruette has played Deep Cuts (2024-10-29, 2025-07-25).' },
  { slug: 'somerville-theatre', name: 'Somerville Theatre / Crystal Ballroom (in-house)', aliases: ['Somerville Theatre', 'Somerville Theatre presents', 'Crystal Ballroom presents'], website: 'https://www.somervilletheatre.com/', instagram: null, relationship: 'unknown', notes: '' },
  { slug: 'global-arts-live', name: 'Global Arts Live', aliases: ['Global Arts Live Presents', 'Global Arts Live'], website: 'https://globalartslive.org/', relationship: 'none', notes: 'World/jazz/arts presenter — rarely relevant.' },
  { slug: 'vivo-performing-arts', name: 'Vivo Performing Arts', aliases: ['Vivo Performing Arts presents', 'Vivo Performing Arts'], relationship: 'none', notes: '' },
];

// role: talent_buyer | promoter | booking_coordinator | venue_manager | management | agent | private_events | box_office | org_route
export const CONTACTS = [
  { key: 'jordan', name: 'Jordan Prange', role: 'promoter', org: 'Get To The Gig Boston', promoter_slug: 'get-to-the-gig', venue_slugs: ['crystal-ballroom'], email: 'jordan@get2thegigbos.com', status: 'user_supplied', relationship: 'established', verified_at: '2026-12-06', source_url: null, notes: 'Supplied by the band; listed as Lead Talent Buyer on the G2G contact page. Default recipient for G2G shows at Crystal Ballroom.', title: 'Lead Talent Buyer' },
  { key: 'annabeth', name: 'Annabeth Kelly', role: 'promoter', org: 'Get To The Gig Boston', promoter_slug: 'get-to-the-gig', email: 'annabeth@get2thegigbos.com', status: 'user_supplied', relationship: 'established', verified_at: '2026-12-06', source_url: null, notes: 'Supplied by the band; listed as Jr. Talent Buyer / Production Manager on the G2G contact page. Default recipient for all other G2G shows.', title: 'Jr. Talent Buyer / Production Manager' },
  { key: 'pickert', name: 'Alex Pickert', role: 'promoter', org: 'Get To The Gig Boston (former)', promoter_slug: 'get-to-the-gig', email: null, status: 'historic', active: 0, verified_at: '2026-12-06', notes: 'No longer works for Get To The Gig (per the band — takes precedence over the G2G contact page, which still lists him as founder). Excluded from outreach suggestions.' },
  { key: 'crossroads_line', name: 'Crossroads Presents — booking line', role: 'org_route', org: 'Crossroads Presents', promoter_slug: 'crossroads-presents', venue_slugs: ['brighton-music-hall', 'paradise-rock-club'], phone: '617-547-0620', status: 'verified', verified_at: '2026-12-06', url: 'https://crossroadspresents.com/pages/brighton-music-hall-inner', source_url: 'https://crossroadspresents.com/pages/brighton-music-hall-inner', notes: 'Published wording (Brighton Music Hall and Paradise pages): "Booking is handled by Crossroads Presents at 617-547-0620." Rooms are not open to outside promoters. No booking email is published.' },
  { key: 'bowery_info', name: 'Bowery Boston — submissions', role: 'org_route', org: 'Bowery Boston', promoter_slug: 'bowery-boston', venue_slugs: ['the-sinclair'], email: 'info@boweryboston.com', status: 'verified', verified_at: '2026-12-06', url: 'https://www.sinclaircambridge.com/more-info/frequently-asked-questions', source_url: 'https://www.sinclaircambridge.com/more-info/frequently-asked-questions', notes: 'Sinclair FAQ: "feel free to email info@boweryboston.com with information about your band."' },
];

export const ROUTING = [
  { promoter_slug: 'get-to-the-gig', venue_slug: 'crystal-ballroom', contact: 'jordan', priority: 1, note: 'G2G shows at Crystal Ballroom' },
  { promoter_slug: 'get-to-the-gig', venue_slug: null, contact: 'annabeth', priority: 5, note: 'All other G2G shows' },
];

// Musical fingerprint: tag → weight in [-1, 1]. Used against MusicBrainz / Last.fm / Ticketmaster
// genre tags and against words in bios and press. Editable in the Viruette Profile screen.
export const FINGERPRINT = {
  'art rock': 1.0, 'post-punk': 1.0, 'post punk': 1.0, 'post-punk revival': 0.9, 'art punk': 0.85, 'indie rock': 0.9,
  'britpop': 0.85, 'experimental rock': 0.75, 'angular': 0.8, 'math rock': 0.65, 'dance-punk': 0.6, 'noise pop': 0.6,
  'garage rock': 0.6, 'garage rock revival': 0.7, 'garage': 0.5, 'psychedelic rock': 0.5, 'neo-psychedelia': 0.55, 'psych': 0.5, 'psychedelic': 0.5,
  'dream pop': 0.45, 'jangle pop': 0.6, 'power pop': 0.45, 'indie pop': 0.5, 'indie': 0.7, 'alternative rock': 0.6, 'alternative': 0.55,
  'progressive rock': 0.45, 'prog': 0.45, 'art pop': 0.6, 'noise rock': 0.5, 'slacker rock': 0.65, 'lo-fi': 0.4, 'chamber pop': 0.45,
  'baroque pop': 0.4, 'jazz rock': 0.45, 'krautrock': 0.5, 'new wave': 0.55, 'shoegaze': 0.4, 'surf rock': 0.3, 'post-rock': 0.35,
  'rock': 0.35, 'guitar pop': 0.6, 'midwest emo': 0.3, 'emo': 0.2, 'punk': 0.3, 'post-hardcore': 0.2, 'sadcore': 0.3, 'slowcore': 0.3,
  'singer-songwriter': 0.05, 'folk': 0.0, 'indie folk': 0.15, 'jazz': 0.15, 'pop': -0.1, 'pop punk': -0.15, 'ska': -0.1, 'ska punk': -0.3,
  'electronic': -0.25, 'synthpop': 0.1, 'hardcore': -0.45, 'hardcore punk': -0.5, 'heavy metal': -0.55, 'metal': -0.55, 'metalcore': -0.85,
  'deathcore': -0.95, 'death metal': -0.95, 'black metal': -0.9, 'doom metal': -0.6, 'nu metal': -0.85, 'country': -0.6, 'americana': -0.2,
  'bluegrass': -0.55, 'hip hop': -0.7, 'hip-hop': -0.7, 'rap': -0.7, 'trap': -0.8, 'edm': -0.75, 'techno': -0.6, 'house': -0.6, 'dubstep': -0.8,
  'r&b': -0.4, 'soul': -0.15, 'funk': -0.2, 'reggae': -0.45, 'latin': -0.45, 'christian': -0.6, 'worship': -0.8, 'classical': -0.6,
  'comedy': -1.0, 'tribute': -1.0, 'cover band': -1.0, 'jam band': -0.45, 'blues rock': -0.3, 'hard rock': -0.4, 'children\'s music': -1.0,
};

// Seed reference families (from the band's brief). Countries are ISO-2 and only where well established.
export const REFERENCE_FAMILIES = {
  uk_artrock_postpunk: { label: 'British & Irish contemporary art rock / post-punk', artists: [['English Teacher', 'GB'], ['Everything Everything', 'GB'], ['Yard Act', 'GB'], ['Squid', 'GB'], ['shame', 'GB'], ['Dry Cleaning', 'GB'], ['The Last Dinner Party', 'GB'], ['black midi', 'GB'], ['Black Country, New Road', 'GB'], ['The Murder Capital', 'IE'], ['Gilla Band', 'IE'], ['Fat White Family', 'GB']] },
  uk_guitar_indie: { label: 'British guitar-driven indie', artists: [['Arctic Monkeys', 'GB'], ['The Cribs', 'GB'], ['The Futureheads', 'GB'], ['Bloc Party', 'GB'], ['Blur', 'GB'], ['The Maccabees', 'GB'], ['Maxïmo Park', 'GB'], ['Franz Ferdinand', 'GB'], ['We Are Scientists', 'US'], ['Kaiser Chiefs', 'GB']] },
  experimental_na_indie: { label: 'Experimental American & Canadian indie', artists: [['Cymbals Eat Guitars', 'US'], ['Ought', 'CA'], ['Deerhoof', 'US'], ['The Dismemberment Plan', 'US'], ['Women', 'CA'], ['Preoccupations', 'CA'], ['Mission of Burma', 'US'], ['Sparklehorse', 'US']] },
  melodic_us_alt: { label: 'Melodic American alternative', artists: [['Modest Mouse', 'US'], ['Built to Spill', 'US'], ['Dr. Dog', 'US'], ['The Walkmen', 'US'], ['The Districts', 'US'], ['Car Seat Headrest', 'US'], ['The Shins', 'US'], ['Pavement', 'US'], ['Guided by Voices', 'US']] },
  eccentric_prog_indie: { label: 'Eccentric & progressive indie', artists: [['Pom Poko', 'NO'], ['Dutch Uncles', 'GB'], ['Field Music', 'GB'], ['XTC', 'GB'], ['The Notwist', 'DE'], ['The Divine Comedy', 'GB'], ['The Lemon Twigs', 'US'], ['Dent May', 'US']] },
  psych_garage: { label: 'Psychedelic & garage-adjacent', artists: [['L.A. Witch', 'US'], ['DAIISTAR', null], ['Wand', 'US'], ['Dungen', 'SE'], ['The Black Angels', 'US'], ['The Brian Jonestown Massacre', 'US'], ['Thee Oh Sees', 'US']] },
  melodic_contemporary: { label: 'Melodic contemporary independent', artists: [['Turnover', 'US'], ['Crumb', 'US'], ['Wild Nothing', 'US'], ['The Beths', 'NZ'], ['Andy Shauf', 'CA'], ['Unknown Mortal Orchestra', 'NZ']] },
};

// Positive calibration: artists Viruette has verifiably supported or shared bills with.
// Assessment is left to the band ("unassessed") — the app never assumes a past gig was a good fit.
export const CALIBRATION = [
  ['Pom Poko', 'NO', 1.4, 'Viruette supported (Warehouse XI, 2025-01-23). Named positive calibration example.'],
  ['L.A. Witch', 'US', 1.4, 'Shared bill (Cambridge, 2025-05-07 — room to confirm). Named positive calibration example.'],
  ['Big Special', 'GB', 1.0, 'Viruette supported (The Rockwell, 2025-12-08). UK touring act.'],
  ['Himalayas', 'GB', 1.0, 'Viruette supported (Middle East Upstairs, 2026-06-04). UK touring act.'],
  ['The Sheila Divine', 'US', 0.9, 'Viruette special guest (Crystal Ballroom, 2025-09-05). Boston band.'],
  ['The Morning Herald', null, 0.7, 'Viruette supported (Crystal Ballroom, 2024-10-13).'],
  ['Today Junior', null, 0.7, 'Shared bill (Deep Cuts, 2024-10-29).'],
];

// Performances (from viruette_research.json; verified = found on venue/ticket listings).
export const PERFORMANCES = [
  { date: '2022-09-26', venue_name: "Charlie's Kitchen", billed_with: [], viruette_role: 'co_bill', verified: 0, notes: 'Early show (likely).' },
  { date: '2024-07-27', venue_name: 'NICE, a fest (Davis Square Plaza)', promoter_slug: 'get-to-the-gig', billed_with: ['Ian Sweet', 'Vundabar', 'Model/Actriz'], viruette_role: 'festival', verified: 1, notes: 'Same-day festival bill per JamBase.' },
  { date: '2024-08-24', venue_name: 'Cantab Lounge', billed_with: ['Lahnah', 'Editrix', 'Welley'], viruette_role: 'co_bill', verified: 0 },
  { date: '2024-10-13', venue_slug: 'crystal-ballroom', venue_name: 'Crystal Ballroom', billed_with: ['The Morning Herald', 'Foam Flower'], headliner: 'The Morning Herald', viruette_role: 'support', verified: 1 },
  { date: '2024-10-29', venue_slug: 'deep-cuts', venue_name: 'Deep Cuts', billed_with: ['Today Junior'], viruette_role: 'co_bill', verified: 1 },
  { date: '2025-01-23', venue_slug: 'warehouse-xi', venue_name: 'Warehouse XI', billed_with: ['Pom Poko', 'Big Bill'], headliner: 'Pom Poko', viruette_role: 'support', verified: 1 },
  { date: '2025-05-07', venue_slug: 'sonia', venue_name: 'Middle East / Sonia (room to confirm)', billed_with: ['L.A. Witch', 'DAIISTAR'], headliner: 'L.A. Witch', viruette_role: 'support', verified: 0, notes: 'Cambridge Day says Middle East; JamBase/High Road Touring list L.A. Witch at Sonia that night. Please confirm.' },
  { date: '2025-06-28', venue_slug: 'the-rockwell', venue_name: 'The Rockwell', promoter_slug: 'get-to-the-gig', billed_with: ['Dwelley', 'Spirit Ghost'], viruette_role: 'headliner', verified: 1, notes: 'Presented by Get To The Gig & MassConcerts. 21+.' },
  { date: '2025-07-25', venue_slug: 'deep-cuts', venue_name: 'Deep Cuts', billed_with: ['Bindy', 'Mingko'], viruette_role: 'co_bill', verified: 1 },
  { date: '2025-09-05', venue_slug: 'crystal-ballroom', venue_name: 'Crystal Ballroom', billed_with: ['The Sheila Divine'], headliner: 'The Sheila Divine', viruette_role: 'support', verified: 1, notes: 'Special guest. Live Nation ticketing.' },
  { date: '2025-12-08', venue_slug: 'the-rockwell', venue_name: 'The Rockwell', billed_with: ['Big Special'], headliner: 'Big Special', viruette_role: 'support', verified: 1, notes: 'UK duo headliner.' },
  { date: '2026-04-04', venue_name: 'The Lilypad', billed_with: ['Modern Ego', 'Golem'], viruette_role: 'co_bill', verified: 1 },
  { date: '2026-06-04', venue_slug: 'middle-east-upstairs', venue_name: 'Middle East Upstairs', promoter_slug: 'middle-east', billed_with: ['Himalayas', 'Griffin Benton'], headliner: 'Himalayas', viruette_role: 'support', verified: 1 },
  { date: '2026-06-20', venue_slug: 'warehouse-xi', venue_name: 'Warehouse XI', billed_with: ['The Rupert Selection', 'Sound Advice', 'literally/nobody'], viruette_role: 'headliner', verified: 1, notes: 'MERIDIAN album release show.' },
  { date: '2026-07-22', venue_name: 'The Prince Albert, Brighton (UK)', billed_with: ['Mestengo', 'Stereoglue'], viruette_role: 'headliner', verified: 0, notes: 'UK tour (likely).' },
  { date: '2026-07-23', venue_name: '93 Feet East, London (UK)', billed_with: ['Fat Salad', 'Chance For Good', 'Adult Nephew'], viruette_role: 'co_bill', verified: 0, notes: 'UK tour (likely).' },
];

export const DEFAULT_SETTINGS = {
  weights_main: { music: 40, slot: 20, promoter: 15, venue: 10, uk: 10, timing: 5 },
  weights_moonshot_booking: { openness: 30, scale: 20, party: 15, notice: 10, local_history: 10, credentials: 10, connections: 5 },
  nationality_bonus: { GB: 100, IE: 60, other: 0 },
  star_thresholds: [90, 75, 60, 40],
  main_horizon_months: 6,
  moonshot_horizon_months: 12,
  exclude_kinds: ['non_music', 'tribute', 'dj'],
  boston_area_towns: ['boston', 'cambridge', 'somerville', 'allston', 'brighton', 'medford', 'malden', 'quincy', 'brookline', 'newton', 'watertown', 'arlington', 'jamaica plain', 'dorchester', 'roxbury', 'chelsea', 'everett', 'waltham', 'lowell', 'worcester', 'salem', 'lynn', 'framingham', 'massachusetts', 'ma', 'providence', 'rhode island', 'new england'],
  refresh_hours: [7, 13, 19],
  ai_enabled: true,
  follow_up_days: 7,   // days after contacting before a follow-up is due
  max_follow_ups: 1,   // after this many follow-ups, suggest marking as no response
};
