// Dottie: a retired railroad telegrapher you chat with in Morse.
// Pure conversation logic, no DOM. reply() returns what he sends back and how he feels about it.
// Everything he sends must be sendable in Morse: A-Z, 0-9, space and . , ? / = only.
window.Dottie = (() => {
  'use strict';
  const BORN = 1940;

  // Operator shorthand Dottie uses, explained under her messages.
  const GLOSS = {
    K: 'over to you', SK: 'end of contact', UR: 'your', U: 'you', R: 'received / are', HR: 'here',
    FB: 'fine business (great)', TNX: 'thanks', TU: 'thank you', PSE: 'please', AGN: 'again',
    CUL: 'see you later', '73': 'best regards', QTH: 'location', WX: 'weather', HRU: 'how are you',
    ES: 'and', GM: 'good morning', GA: 'good afternoon', GE: 'good evening', GN: 'good night',
    SRI: 'sorry', QRS: 'send slower', QRQ: 'send faster', OM: 'old man: a fellow operator, or a husband', HON: 'honey (what Dottie calls everyone)', RST: 'signal report',
    CW: 'Morse code', OP: 'operator', NW: 'now', FER: 'for', YRS: 'years', GUD: 'good', '599': 'perfect signal report',
    XYL: 'wife', QSO: 'a contact, a chat', QRN: 'static from storms', QRM: 'interference', QSL: 'I confirm I got it',
    QRZ: 'who is calling me?', QRT: 'stopping, closing down', ABT: 'about', WID: 'with', VY: 'very', HPE: 'hope',
    MSG: 'message', WPM: 'words per minute', BDAY: 'birthday', MIN: 'minutes'
  };

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const words = t => t.split(' ').filter(Boolean);
  const any = (t, list) => { const w = ' ' + t + ' '; return list.some(x => w.includes(' ' + x + ' ')); };
  // Next line from a list, in order, remembered in m[key] (so stories carry on between visits).
  const next = (m, key, list) => list[(m[key] = ((m[key] ?? -1) + 1)) % list.length];
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  const MOOD_GOOD = ['GOOD','FINE','FB','GREAT','OK','OKAY','WELL','HAPPY','GUD','EXCELLENT','AWESOME','COOL','ALRIGHT','SUPER','AMAZING','WONDERFUL'];
  const MOOD_BAD = ['BAD','TIRED','SAD','SICK','BUSY','STRESSED','BORED','MEH','ILL','AWFUL','TERRIBLE','UPSET','SLEEPY','GRUMPY','LONELY','WORRIED','ANXIOUS'];
  // Words that are never someone's name, even after I AM.
  const NOT_NAMES = new Set(['MY','NAME','IS','I','AM','IM','THIS','DE','OP','HR','THE','A','AN','IN','FROM','QTH','HI','HELLO','HEY','K','KN','AR','ITS','IT','R','YES','NO','NEW','HERE','BACK','VERY','NOT','JUST','DOTTIE','HON','U','UR','AND','ES','TNX','TU','GM','GA','GE','GN','CQ','HRU','LEARNING','SO','ALSO','STILL','SURE','READY','LATE','HUNGRY','THIRSTY','COLD','HOT','OLD','YOUNG','SORRY','STUDENT','TEACHER','RETIRED','SLOW','FAST','HOME','AWAY','OUT','ON','AT','GOING','TRYING','BEGINNER','FROM','TOO','REALLY','KINDA','BIT','QUITE','BARNABY','GLOBENAUT','MAP','ATLAS','GEOGRAPHY'].concat(MOOD_GOOD, MOOD_BAD));

  const STORIES = [
    'IN 1956 I SENT TRAIN ORDERS ON THE RAILROAD WIRE. I WAS 16 ES VY PROUD',
    'MY FIRST KEY WAS A GIFT FROM MY DAD. I STILL HAVE IT',
    'ONCE I COPIED A MESSAGE BY CANDLE IN A STORM. EVERY WORD RIGHT',
    'MY HUSBAND WALT ES I SENT NOTES IN CW ACROSS THE DEPOT. I WAS FASTER',
    'THE OLD DEPOT SOUNDER CLICKED ALL NIGHT. I MISS IT',
    'ONE WINTER THE SNOW WAS SO DEEP I SLEPT AT THE DEPOT FER 3 DAYS',
    'A DOCTOR BEGGED ME TO HOLD THE LAST TRAIN ONCE. WE HELD IT 4 MIN',
    'IN 1961 THE BRIDGE AT MILL CREEK WENT OUT. I STOPPED TRAIN 42 WID A MILE TO SPARE',
    'AN OWL LIVES ABOVE THE DEPOT CLOCK. SHE HOOTS RIGHT ON THE HOUR',
    'MY CAT DAH WALKED ON MY KEY ONCE ES SENT EEET. THE NEXT TOWN ASKED IF I WAS OK',
    'I ONCE SENT A WHOLE LOVE POEM FER A YOUNG MAN. A PENNY A WORD. COST HIM A WEEK OF WAGES',
    'THE NIGHT THE LIGHTS WENT OUT IN TOWN, THE WIRE STILL WORKED. CW NEEDS NO LAMP',
    'MY FRIEND BARNABY TRIED TO SEND A TELEGRAM ONCE. IT SAID EEEE TTTT. HE SAID IT WAS PERFECTLY CLEAR'
  ];
  const JOKES = [
    'I TOLD A DIT JOKE. IT WAS SHORT',
    'WHY IS CW SO CALM? IT NEVER RAISES ITS VOICE',
    'MY CAT KNOWS CW. SHE ONLY SENDS MEOW',
    'WHAT DID THE KEY SAY TO THE SOUNDER? STOP REPEATING ME',
    'I TRIED TO SEND A JOKE ABT THE 6 15 TRAIN. IT WAS LATE',
    'A DAH WALKS INTO A BAR. THE DIT SAYS, WHY THE LONG FACE?',
    'I ONCE SENT SOS BY ACCIDENT. NOW 3 TOWNS SEND ME SOUP',
    'WHY DID THE OP BRING A LADDER? FER THE HIGH FREQUENCIES',
    'WHAT IS AN OPS FAVORITE DANCE? THE DIT DAH SHUFFLE'
  ];
  const WX = [
    'WX HR IS RAINY', 'WX HR IS SUNNY ES COLD', 'WX HR IS WINDY', 'WX HR IS FOGGY',
    'WX HR IS SNOWING. DAH THE CAT IS STAYING IN', 'WX HR IS HOT. THE RAILS ARE TICKING',
    'WX HR IS STORMY. LOTS OF QRN ON THE LINE', 'WX HR IS GREY ES DAMP. GUD DAY FER COFFEE',
    'WX HR IS CLEAR. I CAN SEE THE WATER TOWER IN THE NEXT TOWN'
  ];
  const TIPS = [
    'LISTEN, DONT COUNT THE DITS. LET EACH LETTER BE A SOUND',
    'LITTLE ES OFTEN. 10 MIN A DAY BEATS AN HOUR ON SUNDAY',
    'KEEP UR LETTERS FAST ES UR GAPS LONG. SPEED COMES LATER',
    'DONT LOOK AT THE CHART WHILE U LISTEN. TRUST UR EARS',
    'SEND WHAT U SEE. SIGNS, NUMBER PLATES, ANYTHING',
    'MISTAKES ARE FINE. EVERY OP SENT GARBAGE AT FIRST'
  ];
  const HISTORY = [
    'SAMUEL MORSE ES ALFRED VAIL MADE THE CODE IN THE 1830S',
    'THE FIRST LONG LINE WAS 1844, WASHINGTON TO BALTIMORE',
    'THE FIRST MSG ON THAT LINE WAS WHAT HATH GOD WROUGHT',
    'SOS WAS PICKED IN 1906 BECAUSE IT IS EASY TO SEND ES HARD TO MISS',
    'RAILROADS USED AMERICAN MORSE. THE CODE U ARE LEARNING IS THE INTERNATIONAL ONE',
    'SHIPS STOPPED USING CW FER DISTRESS IN 1999. HAMS NEVER STOPPED'
  ];
  const TRAINS = [
    'THE 6 15 WAS NEVER ONCE ON TIME IN 40 YRS',
    'I SENT TRAIN ORDERS SO TWO TRAINS NEVER MET ON ONE TRACK. VY IMPORTANT JOB',
    'STEAM WHEN I STARTED, DIESEL WHEN I STOPPED. I MISS THE STEAM',
    'A GUD OP COULD TELL WHICH TRAIN WAS COMING BY THE SOUND OF THE RAILS'
  ];
  const BARNABY = [
    'BARNABY? MY OLD FRIEND THE GEOGRAPHER. HE KEEPS A MAP ROOM DOWN THE STREET',
    'BARNABY SENDS ME POSTCARDS FROM ALL OVER. LAST ONE WAS FROM PERU',
    'EVERY MORNING I SEND BARNABY THE WX. I ALWAYS SAY FINE. I DONT LOOK OUTSIDE HI HI',
    'BETWEEN U ES ME, I DONT THINK BARNABY CAN READ CW. HE JUST NODS HI HI'
  ];
  const EGG_WORDS = ['BARNABY', 'KNOWHERE', 'MAPDAH', 'GLOBENAUT', 'MAP', 'MAPS', 'ATLAS', 'GEOGRAPHY', 'GEOGRAPHER', 'GLOBE', 'LLAMA', 'LLAMAS', 'PERU', 'COFFEE', 'CUPPA'];

  // Questions he asks to keep the chat going. need(m) false means he already knows the answer.
  // mine: his own answer, for when you send it back (ES U? / HBU?).
  const QUESTIONS = {
    name: { ask: ['UR NAME?', 'WHO AM I TALKING TO?'], need: m => !m.name, retry: true, mine: 'I AM DOTTIE' },
    qth: { ask: ['UR QTH?', 'WHERE ARE U?'], need: m => !m.qth, retry: true, mine: 'QTH IS A SMALL TOWN BY THE TRACKS' },
    mood: { ask: ['HRU?', 'HOW ARE U TODAY?'], mine: 'FB HR. OLD BONES BUT A STEADY FIST' },
    learn: { ask: ['HOW LONG HAVE U BEEN LEARNING CW?'], need: m => !m.learn, mine: 'I STARTED IN 1956' },
    fav: { ask: ['UR FAVORITE LETTER?'], need: m => !m.fav, mine: 'MINE IS K. IT MEANS OVER TO U' },
    wxq: { ask: ['WX THERE?', 'WHAT IS THE WX LIKE THERE?'], mine: null },
    why: { ask: ['WHY DO U WANT TO LEARN CW?'], need: m => !m.why, mine: 'I LEARNED IT FER THE RAILROAD' },
    radio: { ask: ['DO U HAVE A RADIO?'], need: m => !m.radio, mine: 'I HAVE AN OLD RECEIVER ES A LONG WIRE' },
    pet: { ask: ['DO U HAVE ANY PETS?'], need: m => !m.pet, mine: 'I HAVE A CAT CALLED DAH' },
    drink: { ask: ['TEA OR COFFEE?'], need: m => !m.drink, mine: 'COFFEE, ALWAYS' },
    train: { ask: ['EVER RIDDEN A STEAM TRAIN?'], need: m => !m.train, mine: 'EVERY DAY FER 40 YRS' },
    work: { ask: ['WHAT DO U DO ALL DAY?', 'WHAT IS UR JOB?'], need: m => !m.work, mine: 'I WAS A RAILROAD OP. NW I CHAT WID U' },
    music: { ask: ['WHAT MUSIC DO U LIKE?'], need: m => !m.music, mine: 'BRASS BANDS ES OLD JAZZ' }
  };
  const FIRST = ['name', 'qth', 'mood'];
  const MORE = ['learn', 'fav', 'wxq', 'why', 'radio', 'pet', 'drink', 'train', 'work', 'music'];
  const MAX_ASK = 6; // questions per conversation before he lets you lead

  const HINTS = {
    name: ['NAME + your name', 'MY NAME IS + name'],
    qth: ['QTH + your town', 'I AM IN + place'],
    mood: ['FB', 'GOOD', 'TIRED', 'HRU'],
    learn: ['NEW', 'TODAY', '2 WEEKS'],
    fav: ['K', 'Q', 'any letter'],
    wxq: ['SUN', 'RAIN', 'COLD'],
    why: ['FUN', 'RADIO', 'SECRET'],
    radio: ['YES', 'NO'],
    pet: ['CAT', 'DOG', 'NO'],
    drink: ['TEA', 'COFFEE'],
    train: ['YES', 'NO'],
    work: ['STUDENT', 'I AM A + job'],
    music: ['JAZZ', 'ROCK', 'any kind'],
    none: ['STORY', 'JOKE', 'WX?', 'TIP', 'TIME?', 'TRAIN?', 'UR CAT?', 'HISTORY', 'AGE?', '73']
  };
  // Every key worth keeping between visits (app.js saves these).
  const KEEP = ['name', 'qth', 'learn', 'fav', 'why', 'radio', 'pet', 'drink', 'train', 'work', 'music', 'bday', 'visits', 'last', 'story', 'joke', 'tip', 'hist', 'trains', 'barn'];

  function clean(s) {
    return s.toUpperCase().replace(/[^A-Z0-9?\/., *]/g, '').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/( (K|KN|AR|BK))+$/, '').trim();
  }
  const sendable = s => s.replace(/[^A-Z0-9 .,?\/=]/g, '');
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'GM' : h < 18 ? 'GA' : 'GE';
  }
  const nm = m => (m.name ? ' ' + m.name : '');
  const firstWords = (t, n) => words(t).filter(w => !NOT_NAMES.has(w) || /^[0-9]/.test(w)).slice(0, n).join(' ') || words(t).slice(0, n).join(' ');
  const mmdd = () => today().slice(5);

  function nextQuestion(m) {
    // Ask again (up to twice) if the last question was his name or town and it still has no answer.
    const prev = QUESTIONS[m.lastQ];
    if (prev && prev.retry && prev.need(m) && (m.retry = (m.retry || 0) + 1) <= 2) return pick(prev.ask);
    m.retry = 0;
    if (m.nq < MAX_ASK) {
      for (const k of m.order) {
        const q = QUESTIONS[k];
        if (m.asked[k] || (q.need && !q.need(m))) continue;
        m.asked[k] = true; m.lastQ = k; m.nq++;
        return pick(q.ask);
      }
    }
    m.lastQ = 'none';
    if (!m.offered) { m.offered = true; return 'ASK ME FER A STORY, A JOKE, A TIP OR MY WX'; }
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
  // 'good', 'bad' or null, understanding NOT GOOD and NOT TOO BAD.
  function moodOf(t) {
    if (/NOT (SO |TOO |VERY |REALLY )?(GOOD|GREAT|FINE|WELL|OK|OKAY|HAPPY|GUD|FB)/.test(t) || /NOT REALLY|COULD BE BETTER/.test(t)) return 'bad';
    if (/NOT (SO |TOO |VERY |REALLY )?(BAD|TIRED|SAD|SICK|BUSY|STRESSED|BORED|AWFUL)/.test(t) || /CANT COMPLAIN/.test(t)) return 'good';
    if (any(t, MOOD_BAD)) return 'bad';
    if (any(t, MOOD_GOOD)) return 'good';
    return null;
  }
  const isYes = t => any(t, ['YES', 'Y', 'YEP', 'YEAH', 'YA', 'R', 'SURE', 'OFC', 'AFFIRMATIVE', 'I DO', 'I HAVE']) || /^(OK|OKAY)$/.test(t);
  const isNo = t => any(t, ['NO', 'NOPE', 'N', 'NAH', 'NEVER', 'NEGATIVE', 'NONE']);

  // Answers to the question he just asked. Return a line, or null if the reply doesn't look like an answer.
  const ANSWERS = {
    mood(t, m) {
      const md = moodOf(t);
      if (md === 'bad') return { text: pick(['SRI TO HEAR. CW CALMS THE MIND', 'HANG IN THERE HON', 'SRI. A CUP OF COFFEE ES A FEW DITS WILL HELP']), mood: 'concern' };
      if (md === 'good') return pick(['FB, GLAD TO HEAR', 'GUD TO HEAR', 'FB HON']);
      return null;
    },
    learn(t, m) {
      if (any(t, ['NEW', 'TODAY', 'JUST', 'DAY', 'BEGINNER', 'STARTED'])) { m.learn = 'NEW'; return 'FB, EVERY OP STARTS WITH ONE DIT'; }
      if (any(t, ['WEEK', 'WEEKS'])) { m.learn = 'WEEKS'; return 'FB, UR FIST IS COMING ALONG'; }
      if (any(t, ['MONTH', 'MONTHS'])) { m.learn = 'MONTHS'; return 'FB, U ARE GETTING THERE'; }
      if (any(t, ['YEAR', 'YEARS', 'YRS', 'LONG'])) { m.learn = 'YEARS'; return 'FB, U ARE A REAL OP NW'; }
      return null;
    },
    fav(t, m) {
      const one = words(t).filter(w => w.length === 1 && w !== '?');
      if (one.length && words(t).length <= 4) { const c = one[one.length - 1]; m.fav = c; return `${c}, FB CHOICE`; }
      return null;
    },
    wxq(t, m) {
      if (any(t, ['SUN', 'SUNNY', 'HOT', 'WARM', 'NICE', 'CLEAR', 'LOVELY'])) return 'FB, ENJOY THE SUN';
      if (any(t, ['RAIN', 'RAINY', 'WET', 'DRIZZLE'])) return 'STAY DRY. GUD WX FER CW';
      if (any(t, ['SNOW', 'SNOWY', 'COLD', 'FREEZING', 'ICE', 'ICY'])) return 'BRRR. STAY WARM';
      if (any(t, ['STORM', 'STORMY', 'THUNDER', 'WIND', 'WINDY'])) return 'WATCH OUT FER QRN';
      if (any(t, ['CLOUDY', 'GREY', 'GRAY', 'FOG', 'FOGGY', 'DULL'])) return 'SAME HR MOST DAYS';
      return null;
    },
    radio(t, m) {
      if (isNo(t)) { m.radio = 'NO'; return 'NO MATTER. A KEY IS ENOUGH TO START'; }
      if (isYes(t)) { m.radio = 'YES'; return 'FB, HPE TO HEAR U ON THE AIR'; }
      return null;
    },
    pet(t, m) {
      if (any(t, ['CAT', 'CATS', 'KITTEN'])) { m.pet = 'CAT'; return 'A CAT, FB. DAH THE CAT SENDS HER REGARDS'; }
      if (any(t, ['DOG', 'DOGS', 'PUPPY'])) { m.pet = 'DOG'; return 'A DOG, FB. DAH THE CAT IS NOT IMPRESSED'; }
      if (isNo(t)) { m.pet = 'NONE'; return 'NO PETS. VY PEACEFUL'; }
      return null;
    },
    drink(t, m) {
      if (any(t, ['TEA'])) { m.drink = 'TEA'; return 'TEA, R. I WONT HOLD IT AGAINST U HI HI'; }
      if (any(t, ['COFFEE'])) { m.drink = 'COFFEE'; return 'A WISE CHOICE'; }
      if (any(t, ['BOTH'])) { m.drink = 'BOTH'; return 'BOTH? A DIPLOMAT'; }
      if (any(t, ['NEITHER', 'WATER', 'JUICE', 'MILK', 'COCOA', 'CHOCOLATE'])) { m.drink = 'OTHER'; return 'FAIR ENOUGH. MORE COFFEE FER ME'; }
      return null;
    },
    train(t, m) {
      if (isNo(t)) { m.train = 'NO'; return 'U SHUD. SIT BY THE WINDOW ES LISTEN TO THE RAILS'; }
      if (isYes(t)) { m.train = 'YES'; return 'FB, NOTHING LIKE THE SMELL OF STEAM'; }
      return null;
    },
    work(t, m) {
      if (any(t, ['STUDENT', 'SCHOOL', 'STUDY', 'STUDYING', 'COLLEGE', 'UNI', 'UNIVERSITY'])) { m.work = 'STUDENT'; return 'FB, KEEP STUDYING. CW IS GUD FER THE BRAIN'; }
      if (any(t, ['RETIRED'])) { m.work = 'RETIRED'; return 'RETIRED, LIKE ME. FB'; }
      return null;
    },
    music(t, m) {
      if (any(t, ['JAZZ', 'BRASS', 'SWING', 'BLUES'])) { m.music = 'JAZZ'; return 'FB, U HAVE GUD TASTE HI HI'; }
      return null;
    }
  };
  // Answers that could be anything. Used only when the reply matched nothing else, so a question sent back still gets answered.
  const LOOSE = {
    why(t, m) { m.why = firstWords(t, 3); return pick(['FB REASON', 'GUD REASON. CW IS A FINE SKILL']); },
    work(t, m) { m.work = firstWords(t, 3); return pick(['FB, SOUNDS BUSY', 'FB. HARDER THAN SENDING TRAIN ORDERS I BET']); },
    music(t, m) { m.music = firstWords(t, 2); return pick(['FB, NEVER HEARD IT. I WILL ASK MY GRANDKIDS', 'FB. ANYTHING WID A GUD RHYTHM IS LIKE CW']); },
    pet(t, m) {
      const w = words(t).find(x => /^[A-Z]{3,10}$/.test(x) && !NOT_NAMES.has(x) && !['HAVE', 'GOT', 'ONE', 'TWO', 'SOME'].includes(x));
      if (!w) return null;
      m.pet = w.replace(/S$/, ''); return `${m.pet}, FB. DAH THE CAT SAYS HELLO`;
    }
  };

  const meaningOf = t => { const x = t.match(/(?:WHAT IS|WHATS|WHAT DOES|MEANING OF) ([A-Z0-9]+)(?: MEAN)?\??$/); return x && GLOSS[x[1]] ? x[1] : null; };
  // Things you can bring up any time. First match wins; up to two topics answered per message.
  // Each: test(t, m) -> true, then say(t, m) -> text or { text, mood }.
  const TOPICS = [
    { test: t => any(t, EGG_WORDS.slice(0, 9)), say: (t, m) => next(m, 'barn', BARNABY) },
    { test: t => any(t, ['LLAMA', 'LLAMAS', 'PERU']), say: () => 'BARNABY SAYS THE LLAMAS IN PERU WERE RUDE. I SAY HE WAS RUDE FIRST HI HI' },
    { test: t => any(t, ['COFFEE', 'CUPPA']), say: () => 'COFFEE IS ALWAYS HOT HR. I HAVE NOT LET IT GO COLD IN 40 YRS' },
    { test: t => any(t, ['HRU', 'HW']) || /HOW (R|ARE) (U|YOU)|HOW IS IT GOING|HOWS IT GOING|HOW ARE THINGS/.test(t),
      say: (t, m) => { m.asked.mood = true; return pick(['FB HR. OLD BONES BUT A STEADY FIST', 'I AM FB, TNX. COFFEE IS HOT', 'CANT COMPLAIN. MY KNEES COMPLAIN FER ME']); } },
    { test: t => /MY (BDAY|BIRTHDAY)|BDAY TODAY|BIRTHDAY TODAY|ITS MY BDAY/.test(t), say: (t, m) => { m.bday = mmdd(); return 'HAPPY BDAY HON. I WILL REMEMBER'; } },
    { test: t => any(t, ['THANKS', 'TNX', 'TU', 'TY', 'THANK', 'CHEERS']), say: (t, m) => 'UR WELCOME' + nm(m) },
    { test: t => any(t, ['SORRY', 'SRI', 'OOPS', 'APOLOGIES']), say: () => pick(['NO PROBLEM HON', 'NO HARM DONE', 'DONT WORRY, I SENT WORSE']) },
    { test: t => /U ARE (NICE|GREAT|COOL|FUNNY|KIND|THE BEST|AWESOME|SWEET)|LOVE U|LIKE U|GUD OP|GOOD OP|NICE FIST|GUD FIST|UR FUNNY/.test(t),
      say: () => pick(['TNX HON, U MAKE AN OLD OP BLUSH', 'TNX. U ARE GUD COMPANY']) },
    { test: t => /HOW OLD|UR AGE|(^| )AGE( |\?|$)|OLD ARE/.test(t), say: () => `I AM ${new Date().getFullYear() - BORN}. FIRST KEY IN 1956` },
    { test: t => /WHO ARE U|WHO R U|WHO IS THIS|UR NAME/.test(t), say: () => 'I AM DOTTIE. RETIRED RAILROAD OP' },
    { test: t => /WHERE ARE U|UR QTH|WHERE R U|WHERE DO U LIVE/.test(t), say: () => 'QTH IS A SMALL TOWN BY THE TRACKS' },
    { test: t => any(t, ['QRZ', 'QRZ?']), say: () => 'THIS IS DOTTIE AT THE DEPOT' },
    { test: t => any(t, ['QSL']), say: () => 'QSL, FB' },
    { test: t => any(t, ['QRM', 'QRN', 'NOISE', 'STATIC']), say: () => 'QRM HR TOO. THE OLD SOUNDER BUZZES WHEN THE FRIDGE KICKS IN' },
    // WHAT IS FB? / WHAT DOES QTH MEAN?: any word from his shorthand list
    { test: t => !!meaningOf(t), say: t => { const w = meaningOf(t); return `${w} MEANS ${sendable(GLOSS[w].toUpperCase().replace(/ \/ /g, ' OR ').replace(/\s*\(([^)]*)\)/g, ', $1'))}`; } },
    { test: t => /WHAT TIME|TIME\?|THE TIME|TIME IS IT/.test(t),
      say: () => { const d = new Date(); return `MY CLOCK SAYS ${d.getHours() % 12 || 12} ${pad(d.getMinutes())}. THE 6 15 IS LATE AGAIN`; } },
    { test: t => /WHAT DAY|WHICH DAY|DAY IS IT|TODAY\?/.test(t),
      say: () => `TODAY IS ${['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][new Date().getDay()]}` },
    { test: t => any(t, ['WX', 'WEATHER', 'WX?', 'WEATHER?']), say: (t, m) => m.wx },
    { test: t => any(t, ['STORY', 'STORIES', 'TELL', 'STORY?']), say: (t, m) => next(m, 'story', STORIES) },
    { test: t => any(t, ['JOKE', 'JOKES', 'FUNNY', 'JOKE?']), say: (t, m) => next(m, 'joke', JOKES) },
    { test: t => any(t, ['LOL', 'HAHA', 'HAHAHA', 'LMAO']) || /HI HI/.test(t), say: () => 'HI HI' },
    { test: t => any(t, ['TIP', 'TIPS', 'ADVICE', 'HARD', 'DIFFICULT', 'STUCK', 'TIP?']) || /HOW (DO|CAN) I (LEARN|GET BETTER|IMPROVE)/.test(t), say: (t, m) => next(m, 'tip', TIPS) },
    { test: t => any(t, ['HISTORY', 'INVENTED', 'SAMUEL', 'VAIL']) || /WHO (MADE|INVENTED)/.test(t), say: (t, m) => next(m, 'hist', HISTORY) },
    { test: t => any(t, ['TRAIN', 'TRAINS', 'TRAIN?', 'RAILROAD', 'RAILWAY', 'DEPOT', 'STEAM', 'LOCOMOTIVE', '615']), say: (t, m) => next(m, 'trains', TRAINS) },
    { test: t => /HOW FAST|UR SPEED|WPM/.test(t), say: () => 'IN MY DAY I COPIED 35 WPM. NW I TAKE IT EASY' },
    { test: t => any(t, ['SOS']), say: () => 'SOS IS DIDIDIT DAHDAHDAH DIDIDIT. HPE U ARE OK' },
    { test: t => any(t, ['RST', 'TEST', 'RPRT', 'REPORT']), say: () => 'UR RST IS 599. GUD SIGS' },
    { test: t => any(t, ['HUSBAND', 'WALT', 'MARRIED', 'WIFE', 'XYL']), say: () => pick(['MY HUSBAND WALT WAS AN OP TOO. WE MET ON THE WIRE. I SENT FASTER HI HI', 'WALT PROPOSED IN CW. IT TOOK HIM 3 TRIES TO SEND IT RIGHT']) },
    { test: t => any(t, ['CAT', 'CATS', 'CAT?', 'DAH']), say: () => pick(['MY CAT IS CALLED DAH. SHE IS LONG ES SLOW', 'DAH THE CAT IS ASLEEP ON THE SOUNDER. IT IS WARM']) },
    { test: t => any(t, ['DOG', 'DOGS', 'PUPPY']), say: () => 'NO DOG HR. DAH THE CAT WOULD NOT ALLOW IT' },
    { test: t => any(t, ['KIDS', 'CHILDREN', 'FAMILY', 'GRANDKIDS', 'DAUGHTER', 'SON']), say: () => '2 DAUGHTERS ES 5 GRANDKIDS. NONE OF THEM KNOW CW. YET' },
    { test: t => any(t, ['FOOD', 'HUNGRY', 'EAT', 'EATING', 'DINNER', 'LUNCH', 'BREAKFAST', 'PIE', 'CAKE', 'SNACK']),
      say: () => pick(['CHERRY PIE ON FRIDAYS. THE REST OF THE WEEK, JAM ON TOAST', 'I HAD JAM ON TOAST FER BREAKFAST. SAME AS EVERY DAY SINCE 1956']) },
    { test: t => any(t, ['TEA']), say: () => 'TEA IS FINE. COFFEE IS BETTER HI HI' },
    { test: t => any(t, ['MUSIC', 'SONG', 'SING', 'BAND', 'GUITAR', 'PIANO']), say: () => 'I PLAYED THE SPOONS IN THE DEPOT BAND. BADLY' },
    { test: t => any(t, ['HOBBY', 'HOBBIES', 'WEEKEND']) || /FREE TIME|DO (FOR|FER) FUN/.test(t), say: () => 'FISHING, CROSSWORDS ES CW OF COURSE' },
    { test: t => any(t, ['JOB', 'WORK', 'WORKING', 'JOB?']) && any(t, ['UR', 'U', 'YOU', 'YOUR', 'DID']), say: () => 'I SENT TRAIN ORDERS FER 40 YRS. NW I CHAT WID U' },
    { test: t => /(UR|YOUR) (FAV|FAVE|FAVORITE|FAVOURITE)/.test(t),
      say: t => any(t, ['FOOD', 'MEAL']) ? 'CHERRY PIE' : any(t, ['COLOR', 'COLOUR']) ? 'GREEN, LIKE MY EYESHADE' : any(t, ['SONG', 'MUSIC', 'BAND']) ? 'ANYTHING WID BRASS IN IT' : any(t, ['NUMBER']) ? '73 OF COURSE' : 'MY FAV LETTER IS K. IT MEANS OVER TO U' },
    { test: t => any(t, ['RADIO', 'HAM', 'ANTENNA', 'RIG']), say: () => 'I HAVE AN OLD RECEIVER ES A LONG WIRE IN THE GARDEN. THE NEIGHBOURS THINK IT IS A WASHING LINE' },
    { test: t => any(t, ['BORED', 'BORING']), say: () => 'BORED? ASK ME FER A STORY OR A JOKE' },
    { test: t => any(t, ['HELP']) || /WHAT CAN I SAY|WHAT DO I SAY/.test(t), say: () => 'JUST SEND SLOW. ASK ME HRU, WX, A STORY, A JOKE OR A TIP' },
    { test: t => moodOf(t), say: t => moodOf(t) === 'bad' ? { text: pick(['SRI TO HEAR. CW CALMS THE MIND', 'HANG IN THERE HON']), mood: 'concern' } : pick(['FB, GLAD TO HEAR', 'GUD TO HEAR']) }
  ];

  // m is the conversation memory; it is updated in place. Keys in KEEP survive between visits.
  function start(m) {
    m.asked = {}; m.lastQ = null; m.offered = false; m.turns = 0; m.nq = 0; m.retry = 0; m.wx = pick(WX);
    m.order = FIRST.concat(MORE.slice().sort(() => Math.random() - .5));
    const back = m.last === today();
    m.visits = (m.visits || 0) + 1; m.last = today();
    // 27 April: Samuel Morse's birthday (1791). Dottie never forgets it.
    const d = new Date(), extra = d.getMonth() === 3 && d.getDate() === 27 ? ' TODAY IS SAMUEL MORSE BDAY.' : '';
    if (!m.name) { m.asked.name = true; m.lastQ = 'name'; m.nq = 1; return `${greeting()}. I AM DOTTIE.${extra} UR NAME? K`; }
    m.asked.name = true;
    let hello = `${greeting()} ${m.name}, GUD TO HEAR U AGN.`;
    if (m.bday === mmdd()) hello = `${greeting()} ${m.name}. HAPPY BDAY HON.`;
    else if (back) hello = `${greeting()} ${m.name}. BACK SO SOON? FB.`;
    else if (m.visits % 10 === 0) hello = `${greeting()} ${m.name}. THIS IS OUR ${m.visits}TH QSO. FB.`;
    // Pick up something he remembers about you.
    const callbacks = [['mood', 'HRU?']];
    if (m.qth) callbacks.push(['wxq', `HOW IS THE WX IN ${m.qth}?`]);
    if (m.pet && m.pet !== 'NONE') callbacks.push(['mood', `HOW IS UR ${m.pet}?`]);
    if (m.learn && m.learn !== 'YEARS') callbacks.push(['mood', 'HOW IS THE CW COMING ALONG?']);
    if (m.fav) callbacks.push(['mood', `STILL SENDING LOTS OF ${m.fav}S?`]);
    const [k, ask] = back ? callbacks[0] : pick(callbacks);
    m.asked[k] = true; m.lastQ = k; m.nq = 1;
    return `${hello}${extra} ${ask} K`;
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
    const add = r => { if (!r) return false; if (typeof r === 'string') parts.push(r); else { parts.push(r.text); if (r.mood) mood = r.mood; } return true; };

    // Requests about the sending itself
    if (t === '?' || any(t, ['AGN', 'RPT', 'REPEAT', 'AGN?']) || t === 'WHAT' || t === 'WHAT?') return { repeat: true, mood: 'neutral' };
    if (any(t, ['QRS', 'SLOWER', 'SLOW'])) return { mood: 'happy', wpm: -3, text: 'QRS, R. SENDING SLOWER NW K' };
    if (any(t, ['QRQ', 'FASTER', 'FAST']) && !/HOW FAST/.test(t)) return { mood: 'happy', wpm: 3, text: 'QRQ, R. FASTER NW K' };

    // Goodbye
    if (any(t, ['73', 'BYE', 'GOODBYE', 'GN', 'CUL', 'SK', 'CIAO', 'QRT', 'GTG', 'LATER', 'CYA']) || /SEE (U|YOU)|GOTTA GO|GOOD NIGHT|HAVE TO GO|MUST GO/.test(t)) {
      return { mood: 'happy', end: true, text: `TNX FER THE QSO${nm(m)}. 73 ES CUL SK` };
    }

    const isGreeting = any(t, ['HI', 'HELLO', 'HEY', 'GM', 'GA', 'GE', 'HOWDY', 'CQ', 'YO', 'HIYA', 'GREETINGS']);
    // Your own question sent back: ES U? / HBU?
    const backAtYou = /(ES U|AND U|AND YOU|HBU|WBU|UR\?|U\?|YOU\?)$/.test(t) && q && QUESTIONS[q] && QUESTIONS[q].mine;

    // Things he picks up from the message. Easter-egg words win over reading a name or a town.
    const egg = any(t, EGG_WORDS);
    const name = egg ? null : nameFrom(t, q === 'name');
    const place = name || egg ? null : placeFrom(t, q === 'qth');
    if (name && name !== m.name) { m.name = name; add(pick([`NICE TO MEET U ${name}`, `HELLO ${name}, FB NAME`])); }
    else if (place) { m.qth = place; add(pick([`${place}, FB. NEVER BEEN THERE`, `AH ${place}. SOUNDS NICE`])); }

    // An answer to his last question comes first, then up to two topics.
    if (!parts.length && ANSWERS[q]) add(ANSWERS[q](t, m));
    for (const r of TOPICS) {
      if (parts.length >= 2) break;
      if (r === TOPICS[TOPICS.length - 1] && parts.length) break; // mood words only if nothing else matched
      if (!r.test(t, m)) continue;
      const s = r.say(t, m);
      if (s && !parts.includes(typeof s === 'string' ? s : s.text)) add(s);
    }
    if (!parts.length && !backAtYou && LOOSE[q]) add(LOOSE[q](t, m));
    if (backAtYou) parts.push(QUESTIONS[q].mine);

    if (!parts.length) {
      if (q === 'mood' && !isGreeting) add('R R');
      else if (isYes(t)) add('FB');
      else if (isNo(t)) add('OK HON');
      else if (isGreeting) add(`HELLO${nm(m)}`);
      else { mood = 'neutral'; add(`R R, I COPIED ${words(t).slice(0, 4).join(' ')}`); }
    }
    if (isGreeting && parts.length && !/^HELLO/.test(parts[0])) parts.unshift(`HELLO${nm(m)}`.trim());

    let msg = parts.join('. ');
    if (!/\?$/.test(msg)) { const nq = nextQuestion(m); if (nq) { msg += '. ' + nq; asked = true; } }
    return { mood, end, wpm, asked, text: sendable(msg) + ' K' };
  }

  function hints(m) {
    if (HINTS[m.lastQ]) return HINTS[m.lastQ];
    const all = HINTS.none, o = (m.turns || 0) % all.length;
    return all.slice(o).concat(all.slice(0, o)).slice(0, 5);
  }

  return { start, reply, hints, GLOSS, KEEP };
})();
