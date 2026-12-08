// Amos: a retired railroad telegrapher you chat with in Morse.
// Pure conversation logic, no DOM. reply() returns what he sends back and how he feels about it.
window.Amos = (() => {
  'use strict';
  const BORN = 1940;

  // Operator shorthand Amos uses, explained under his messages.
  const GLOSS = {
    K: 'over to you', SK: 'end of contact', UR: 'your', U: 'you', R: 'received / are', HR: 'here',
    FB: 'fine business (great)', TNX: 'thanks', TU: 'thank you', PSE: 'please', AGN: 'again',
    CUL: 'see you later', '73': 'best regards', QTH: 'location', WX: 'weather', HRU: 'how are you',
    ES: 'and', GM: 'good morning', GA: 'good afternoon', GE: 'good evening', GN: 'good night',
    SRI: 'sorry', QRS: 'send slower', QRQ: 'send faster', OM: 'old man (friend)', RST: 'signal report',
    CW: 'Morse code', OP: 'operator', NW: 'now', FER: 'for', YRS: 'years', GUD: 'good', '599': 'perfect signal report'
  };

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const words = t => t.split(' ').filter(Boolean);
  const any = (t, list) => { const w = ' ' + t + ' '; return list.some(x => w.includes(' ' + x + ' ')); };

  const NOT_NAMES = new Set(['MY','NAME','IS','I','AM','IM','THIS','DE','OP','HR','THE','A','IN','FROM','QTH','HI','HELLO','HEY','K','KN','AR','ITS','IT','OK','R','YES','NO','GOOD','FINE','FB','GREAT','TIRED','SAD','BAD','HAPPY','BUSY','NEW','HERE','BACK','WELL','COOL','AMOS','U','UR','AND','ES','TNX','TU','GM','GA','GE','GN','CQ','HRU','LEARNING','SO','VERY','NOT','JUST']);
  const MOOD_GOOD = ['GOOD','FINE','FB','GREAT','OK','WELL','HAPPY','GUD','EXCELLENT','AWESOME','COOL'];
  const MOOD_BAD = ['BAD','TIRED','SAD','SICK','BUSY','STRESSED','BORED','MEH','NOT'];

  const STORIES = [
    'IN 1956 I SENT TRAIN ORDERS ON THE RAILROAD WIRE',
    'MY FIRST KEY WAS A GIFT FROM MY DAD',
    'ONCE I COPIED A MESSAGE BY CANDLE IN A STORM',
    'MY WIFE ES I SENT NOTES IN CW. SHE WAS FASTER',
    'THE OLD DEPOT SOUNDER CLICKED ALL NIGHT. I MISS IT'
  ];
  const JOKES = [
    'I TOLD A DIT JOKE. IT WAS SHORT',
    'WHY IS CW SO CALM? IT NEVER RAISES ITS VOICE',
    'MY CAT KNOWS CW. SHE ONLY SENDS MEOW'
  ];
  // Not in the hints: for anyone who asks after his friend next door.
  const BARNABY = [
    'BARNABY? MY OLD FRIEND THE GEOGRAPHER. HE KEEPS A MAP ROOM DOWN THE STREET',
    'BARNABY SENDS ME POSTCARDS FROM ALL OVER. LAST ONE WAS FROM PERU',
    'EVERY MORNING I SEND BARNABY THE WX. I ALWAYS SAY FINE. I DONT LOOK OUTSIDE HI HI',
    'BETWEEN U ES ME, I DONT THINK BARNABY CAN READ CW. HE JUST NODS HI HI'
  ];
  const EGG_WORDS = ['BARNABY', 'GLOBENAUT', 'MAP', 'MAPS', 'ATLAS', 'GEOGRAPHY', 'GEOGRAPHER', 'GLOBE', 'LLAMA', 'LLAMAS', 'PERU', 'COFFEE', 'CUPPA'];
  const WX = ['WX HR IS RAINY', 'WX HR IS SUNNY ES COLD', 'WX HR IS WINDY', 'WX HR IS FOGGY'];

  // Questions he works through to keep the chat going. Each needs a way to tell it is answered.
  const QUESTIONS = [
    { k: 'name', ask: ['UR NAME?', 'WHO AM I TALKING TO?'], need: m => !m.name },
    { k: 'qth', ask: ['UR QTH?', 'WHERE ARE U?'], need: m => !m.qth },
    { k: 'mood', ask: ['HRU?', 'HOW ARE U TODAY?'] },
    { k: 'learn', ask: ['HOW LONG HAVE U BEEN LEARNING CW?'] },
    { k: 'fav', ask: ['UR FAVORITE LETTER?'] },
    { k: 'wxq', ask: ['WX THERE?'] },
    { k: 'why', ask: ['WHY DO U WANT TO LEARN CW?'] },
    { k: 'radio', ask: ['DO U HAVE A RADIO?'] }
  ];

  const HINTS = {
    name: ['NAME + your name', 'MY NAME IS + name'],
    qth: ['QTH + your town', 'I AM IN + place'],
    mood: ['FB', 'GOOD', 'TIRED', 'HRU'],
    learn: ['NEW', 'TODAY', '2 WEEKS'],
    fav: ['K', 'Q', 'any letter'],
    wxq: ['SUN', 'RAIN', 'COLD'],
    why: ['FUN', 'RADIO', 'SECRET'],
    radio: ['YES', 'NO'],
    none: ['STORY', 'WX?', 'AGE?', 'JOKE', '73']
  };

  function clean(s) {
    return s.toUpperCase().replace(/[^A-Z0-9?\/., *]/g, '').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/( (K|KN|AR|BK))+$/, '').trim();
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'GM' : h < 18 ? 'GA' : 'GE';
  }
  const nm = m => (m.name ? ' ' + m.name : '');

  function nextQuestion(m) {
    // Ask again (up to twice) if the last question still has no answer.
    const prev = QUESTIONS.find(q => q.k === m.lastQ);
    if (prev && prev.need && prev.need(m) && (m.retry = (m.retry || 0) + 1) <= 2) return pick(prev.ask);
    m.retry = 0;
    for (const q of QUESTIONS) {
      if (m.asked[q.k] || (q.need && !q.need(m))) continue;
      m.asked[q.k] = true; m.lastQ = q.k;
      return pick(q.ask);
    }
    m.lastQ = 'none';
    if (!m.offered) { m.offered = true; return 'ASK ME FER A STORY, A JOKE OR MY WX'; }
    return '';
  }

  function nameFrom(t, expecting) {
    const m = t.match(/(?:^| )(?:MY NAME IS|NAME IS|NAME HR IS|NAME HR|NAME|OP IS|OP|THIS IS|DE|I AM|IM|CALL ME)\s+([A-Z]{2,12})(?= |$)/);
    if (m && !NOT_NAMES.has(m[1])) return m[1];
    if (expecting) {
      const w = words(t).filter(x => /^[A-Z]{2,12}$/.test(x) && !NOT_NAMES.has(x));
      if (w.length && words(t).length <= 4) return w[w.length - 1];
    }
    return null;
  }
  function placeFrom(t, expecting) {
    const m = t.match(/(?:^| )(?:QTH IS|QTH HR IS|QTH|I AM IN|IM IN|I LIVE IN|LIVE IN|FROM)\s+([A-Z0-9 ]{2,30})$/);
    if (m) return m[1].split(' ').slice(0, 3).join(' ');
    if (any(t, MOOD_GOOD.concat(MOOD_BAD, ['YES', 'NO', 'R', 'HRU', 'HI', 'HELLO', 'HEY', 'AGN', 'WHAT']))) return null;
    if (expecting && words(t).length <= 3 && /[A-Z]{2}/.test(t)) return words(t).slice(0, 3).join(' ');
    return null;
  }

  // m is the conversation memory; it is updated in place.
  // 27 April: Samuel Morse's birthday (1791). Amos never forgets it.
  const special = () => { const d = new Date(); return d.getMonth() === 3 && d.getDate() === 27 ? ' TODAY IS SAMUEL MORSE BDAY.' : ''; };

  function start(m) {
    m.asked = {}; m.lastQ = null; m.offered = false; m.turns = 0; m.wx = m.wx || pick(WX);
    if (m.name) { m.asked.name = true; m.lastQ = 'mood'; m.asked.mood = true; return `${greeting()} ${m.name}, GUD TO HEAR U AGN.${special()} HRU? K`; }
    m.asked.name = true; m.lastQ = 'name';
    return `${greeting()}. I AM AMOS.${special()} UR NAME? K`;
  }

  function reply(raw, m) {
    const t0 = clean(raw);
    if (!t0) return null;
    m.turns++;
    const letters = t0.replace(/ /g, '');
    const bad = (t0.match(/\*/g) || []).length;
    if (bad && bad / letters.length > 0.34) {
      return { mood: 'puzzled', text: pick(['SRI, UR FIST IS A BIT SHAKY. PSE AGN K', 'HMM, I CANT COPY THAT. PSE AGN SLOWER K']) };
    }
    const t = t0.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    const q = m.lastQ;
    let parts = [], mood = 'happy', end = false, wpm = 0, asked = false;

    // Requests about the sending itself
    if (t === '?' || any(t, ['AGN', 'RPT', 'REPEAT']) || t === 'WHAT') return { repeat: true, mood: 'neutral' };
    if (any(t, ['QRS', 'SLOWER', 'SLOW'])) return { mood: 'happy', wpm: -3, text: 'QRS, R. SENDING SLOWER NW K' };
    if (any(t, ['QRQ', 'FASTER', 'FAST'])) return { mood: 'happy', wpm: 3, text: 'QRQ, R. FASTER NW K' };

    // Goodbye
    if (any(t, ['73', 'BYE', 'GOODBYE', 'GN', 'CUL', 'SK', 'CIAO']) || /SEE (U|YOU)/.test(t)) {
      return { mood: 'happy', end: true, text: `TNX FER THE CHAT${nm(m)}. 73 ES CUL SK` };
    }

    // Things he picks up from the message
    const isGreeting = any(t, ['HI', 'HELLO', 'HEY', 'GM', 'GA', 'GE', 'HOWDY', 'CQ', 'YO', 'HIYA']);
    // Easter-egg words win over reading a name or a town out of the message.
    const egg = any(t, EGG_WORDS);
    const name = egg ? null : nameFrom(t, q === 'name');
    const place = name || egg ? null : placeFrom(t, q === 'qth');
    if (name && name !== m.name) { m.name = name; parts.push(pick([`NICE TO MEET U ${name}`, `HELLO ${name}, FB NAME`])); }
    else if (place) { m.qth = place; parts.push(pick([`${place}, FB. NEVER BEEN THERE`, `AH ${place}. SOUNDS NICE`])); }

    if (!parts.length) {
      if (any(t, EGG_WORDS.slice(0, 8))) {
        parts.push(BARNABY[(m.barn = ((m.barn ?? -1) + 1)) % BARNABY.length]);
      } else if (any(t, ['LLAMA', 'LLAMAS', 'PERU'])) {
        parts.push('BARNABY SAYS THE LLAMAS IN PERU WERE RUDE. I SAY HE WAS RUDE FIRST HI HI');
      } else if (any(t, ['COFFEE', 'CUPPA'])) {
        parts.push('COFFEE IS ALWAYS HOT HR. I HAVE NOT LET IT GO COLD IN 40 YRS');
      } else if (any(t, ['HRU', 'HW', 'HOW R U', 'HOW ARE U', 'HOW ARE YOU', 'HOW R YOU'])) {
        parts.push(pick(['FB HR. OLD BONES BUT A STEADY FIST', 'I AM FB, TNX. COFFEE IS HOT'])); m.asked.mood = true;
      } else if (any(t, ['THANKS', 'TNX', 'TU', 'TY', 'THANK'])) {
        parts.push('UR WELCOME' + nm(m));
      } else if (/HOW OLD|UR AGE|AGE|OLD ARE/.test(t)) {
        parts.push(`I AM ${new Date().getFullYear() - BORN}. FIRST KEY IN 1956`);
      } else if (/WHO ARE U|WHO R U|UR NAME|WHO IS THIS/.test(t)) {
        parts.push('I AM AMOS. RETIRED RAILROAD OP');
      } else if (/WHERE ARE U|UR QTH|WHERE R U/.test(t)) {
        parts.push('QTH IS A SMALL TOWN BY THE TRACKS');
      } else if (/WHAT IS QTH|QTH\?|MEANS/.test(t)) {
        parts.push('QTH MEANS LOCATION. WX MEANS WEATHER');
      } else if (any(t, ['WX', 'WEATHER', 'WX?'])) {
        parts.push(m.wx);
      } else if (any(t, ['STORY', 'STORIES', 'TELL'])) {
        parts.push(STORIES[(m.story = ((m.story ?? -1) + 1)) % STORIES.length]);
      } else if (any(t, ['JOKE', 'FUNNY', 'LOL', 'HAHA', 'HI HI'])) {
        parts.push(any(t, ['LOL', 'HAHA', 'HI HI']) ? 'HI HI' : pick(JOKES));
      } else if (any(t, ['SOS'])) {
        parts.push('SOS IS DIDIDIT DAHDAHDAH DIDIDIT. HOPE U ARE OK');
      } else if (any(t, ['RST', 'TEST', 'RPRT', 'REPORT'])) {
        parts.push('UR RST IS 599. GUD SIGS');
      } else if (any(t, ['HELP', 'HOW'])) {
        parts.push('JUST SEND SLOW. ASK ME HRU, WX OR A STORY');
      } else if (any(t, MOOD_GOOD.concat(MOOD_BAD)) || (q === 'mood' && !isGreeting)) {
        if (any(t, MOOD_BAD)) { parts.push(pick(['SRI TO HEAR. CW CALMS THE MIND', 'HANG IN THERE OM'])); mood = 'concern'; }
        else if (any(t, MOOD_GOOD)) parts.push(pick(['FB, GLAD TO HEAR', 'GUD TO HEAR']));
        else parts.push('R R');
      } else if (q === 'learn') {
        if (any(t, ['NEW', 'TODAY', 'JUST', '1 DAY', 'DAY'])) parts.push('FB, EVERY OP STARTS WITH ONE DIT');
        else if (any(t, ['WEEK', 'WEEKS'])) parts.push('FB, UR FIST IS COMING ALONG');
        else if (any(t, ['MONTH', 'MONTHS', 'YEAR', 'YEARS', 'YRS'])) parts.push('FB, U ARE A REAL OP NW');
        else parts.push('FB, KEEP AT IT');
      } else if (q === 'fav' && letters.length <= 2 && /^[A-Z0-9]/.test(letters)) {
        const c = letters[0];
        parts.push(`${c}, FB CHOICE. MINE IS K`);
      } else if (q === 'wxq') {
        if (any(t, ['SUN', 'SUNNY', 'HOT', 'WARM', 'NICE', 'CLEAR'])) parts.push('FB, ENJOY THE SUN');
        else if (any(t, ['RAIN', 'RAINY', 'SNOW', 'COLD', 'STORM', 'WIND', 'WINDY', 'CLOUDY', 'FOG'])) parts.push('STAY WARM ES DRY');
        else parts.push('R, ' + m.wx);
      } else if (q === 'why') {
        parts.push(pick(['FB REASON', 'GUD REASON. CW IS A FINE SKILL']));
      } else if (q === 'radio') {
        parts.push(any(t, ['YES', 'Y', 'YEP', 'YEAH', 'R']) ? 'FB, HOPE TO HEAR U ON THE AIR' : 'NO MATTER. A KEY IS ENOUGH TO START');
      } else if (any(t, ['YES', 'YEP', 'YEAH', 'Y', 'R', 'OK', 'ROGER', 'SURE'])) {
        parts.push('FB');
      } else if (any(t, ['NO', 'NOPE', 'N'])) {
        parts.push('OK OM');
      } else if (isGreeting) {
        parts.push(`HELLO${nm(m)}`);
      } else {
        mood = 'neutral';
        parts.push(`R R, I COPIED ${words(t).slice(0, 4).join(' ')}`);
      }
    }
    if (isGreeting && parts.length && !/^HELLO/.test(parts[0])) parts.unshift(`HELLO${nm(m)}`.trim());

    let msg = parts.join('. ');
    if (!/\?$/.test(msg)) { const nq = nextQuestion(m); if (nq) { msg += '. ' + nq; asked = true; } }
    return { mood, end, wpm, asked, text: msg + ' K' };
  }

  function hints(m) { return HINTS[m.lastQ] || HINTS.none; }

  return { start, reply, hints, GLOSS };
})();
