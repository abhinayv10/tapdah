// Today's telegram: one short message a day, the same for everyone, sent by Dottie.
// Pure logic, no DOM: which message is today's, scoring and the share text. app.js draws it.
window.Telegram = (() => {
  'use strict';
  // Numbered from the same day as Globenaut's Mystery Country, so both daily games share a number.
  const EPOCH = '2026-12-01';
  const START = 1000, FLOOR = 50;
  const COST = { wrong: 50, slow: 100, pat: 100, rev: 200 };

  // [message, what Dottie says about it afterwards]
  const MSGS = [
    ['COFFEE IS HOT', 'First thing I send every morning. The night operator likes to know.'],
    ['TRAIN IS LATE', 'The 6:15 again. Forty years on that line and it was never once on time.'],
    ['MEET AT THE DEPOT', 'My Walt sent me that the week we met. I keyed faster than him even then.'],
    ['STORM ON THE LINE', 'When a storm gets into the wires, the sounder crackles like bacon in a pan.'],
    ['CAT ON MY KEY', 'True story. She walked across my key and sent three Es and a T.'],
    ['ALL IS WELL', 'The best telegram there is. Short, and nobody has to worry.'],
    ['RAIN BY NOON', 'Weather reports were half the traffic on the railroad wire.'],
    ['WIRE IS DOWN', 'A tree came down on the line two towns over. They had it fixed by supper.'],
    ['BARNABY SAYS HELLO', 'From Barnaby, the geographer next door. He writes his messages on a postcard and I send them for him. Between you and me, I don\'t think he reads my replies.'],
    ['SEND MORE COAL', 'The depot stove ate coal like a locomotive. Winters were long out there.'],
    ['HOME BY SIX', 'I sent that one every evening for forty years. I made it most nights.'],
    ['NEW KEY TODAY', 'A brass key, straight from the catalogue. I polished it for a week.'],
    ['LAMP IS LIT', 'The signal lamp. If it went out, every train on the line had to stop.'],
    ['FOG ON THE HILL', 'Fog makes the trains slow and the operators busy.'],
    ['FIRST SNOW', 'The whole yard goes quiet under snow. Even the sounder sounds softer.'],
    ['GOOD FIST', 'Your fist is the way you send. Every operator\'s is different, like handwriting.'],
    ['HAPPY BIRTHDAY MOM', 'Birthday telegrams were the nicest ones to send. I always slowed down for them.'],
    ['ON MY WAY', 'Three little words. Probably the most common telegram ever sent.'],
    ['MAP ROOM NEXT DOOR', 'Barnaby\'s map room is just next door. Go and see him, he\'d like the company. Take a jumper: he never lights the stove.', 'https://abhinayv10.github.io/globenaut/'],
    ['THE OWL IS BACK', 'An owl nests above the depot clock. She hoots right on the hour. Keeps better time than the 6:15.'],
    ['PIE IN THE OVEN', 'Sent home every Friday. Cherry, usually.'],
    ['LOST MY HAT', 'The wind took it off the platform and onto a freight car. For all I know it\'s still travelling.'],
    ['ALL ABOARD', 'Not really a telegram. But I liked shouting it.'],
    ['SEE YOU SOON', 'People paid by the word, so nobody wrote "I will see you very soon, dear".'],
    ['THE BRIDGE IS OUT', 'The most important message I ever sent. Train 42 stopped with a mile to spare.'],
    ['TEA AT FOUR', 'The stationmaster\'s wife. Every day, four o\'clock sharp, and woe betide you if you were late.'],
    ['BABY GIRL BORN', 'I sent that for a young father whose hands were shaking too hard to write. Mary, seven pounds.'],
    ['QRS PLEASE', 'QRS means "send slower". No shame in it. I ask for it myself these days.'],
    ['CQ CQ', 'CQ means "calling anyone". It\'s how every conversation on the air begins.'],
    ['73 OLD FRIEND', '73 means best regards. Never say 73s, mind. That would be "best regardses".'],
    ['MOON IS FULL', 'Full moon nights the whole line went quiet. Everyone stepped outside to look.'],
    ['THE CLOCK IS SLOW', 'If the depot clock was slow, the whole railroad was slow. We set it by the wire every noon.'],
    ['HOLD THE TRAIN', 'A doctor sent that, running late for the last train out. We held it four minutes.'],
    ['POSTCARD FROM PERU', 'Barnaby again. He\'s up in the Andes and says the llamas are rude to him.'],
    ['BUY MORE STAMPS', 'The postmaster and I shared a counter. He sold stamps, I sold words.'],
    ['GO TO SLEEP', 'My Walt, at two in the morning, from the kitchen. On the key, so he didn\'t have to get up.'],
    ['BRING AN UMBRELLA', 'Rain was coming down the valley. I could hear it on the wires before I saw it.'],
    ['BAND PLAYS AT NINE', 'Saturday dances in the freight shed. I played the spoons, badly.'],
    ['SHIP COMES IN', 'Not ours, the railroad\'s. Half the town met the boat train when a ship came in.'],
    ['LOOK AT THE STARS', 'Old operators used to send that to each other on clear nights. Nothing else, just that.'],
    ['NEED A NEW FUSE', 'I\'ve blown more fuses than I\'ve had hot dinners.'],
    ['SOS', 'The one everyone should know. Three short, three long, three short. I hope you never need it.'],
    ['WELCOME HOME', 'Sent the day the soldiers came back. The whole depot cheered.'],
    ['DOG ATE MY TICKET', 'He did, you know. The conductor let the boy on anyway.'],
    ['JAM ON TOAST', 'My breakfast for forty years. Strawberry, and too much of it.'],
    ['THE RIVER IS UP', 'Spring floods. We sent that up and down the line so the crews could watch the bridges.'],
    ['KEEP IT SHORT', 'The first rule of a telegram. You\'re doing fine.'],
    ['SPEAK SLOWLY', 'Same as sending slowly. Nobody ever complained that a message was too clear.'],
    ['MAIL IS IN', 'The mail bags came on the noon train. The whole town knew when.'],
    ['ROSES ARE RED', 'A young fellow sent the whole poem once, a word at a time, a penny a word. It cost him a week\'s wages.'],
  ];

  const pad = n => String(n).padStart(2, '0');
  const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const number = (d = iso()) => dayNum(d) - dayNum(EPOCH) + 1;

  // Each pass through the list has its own fixed shuffle.
  const orders = {};
  function order(r) {
    if (orders[r]) return orders[r];
    let a = (0x2545f491 + Math.imul(r, 0x85ebca6b)) | 0;
    const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const o = MSGS.map((_, i) => i);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return (orders[r] = o);
  }
  const FIRST = ['WHAT HATH GOD WROUGHT', 'The first message on Morse\'s line from Washington to Baltimore, sent on this day in 1844. A young woman called Annie Ellsworth picked the words.'];
  function byNumber(n) {
    const day = new Date(Date.UTC(2026, 11, 1) + (n - 1) * 864e5);
    if (day.getUTCMonth() === 4 && day.getUTCDate() === 24) return { n, text: FIRST[0], note: FIRST[1], link: null };
    const i = n - 1, L = MSGS.length, r = Math.floor(i / L);
    const m = MSGS[order(Math.max(0, r))[((i % L) + L) % L]];
    return { n, text: m[0], note: m[1], link: m[2] || null };
  }
  const today = () => byNumber(number());
  function random(not) {
    let m; do m = MSGS[Math.floor(Math.random() * MSGS.length)]; while (MSGS.length > 1 && m[0] === not);
    return { n: 0, text: m[0], note: m[1], link: m[2] || null };
  }

  // A round: one entry per character of the message (spaces included, never guessed).
  function fresh(msg, practice) {
    const L = msg.text.length;
    return { n: msg.n, text: msg.text, practice: !!practice, got: Array(L).fill(''), lock: [...msg.text].map(c => c === ' '),
      miss: Array(L).fill(0), pat: Array(L).fill(false), rev: Array(L).fill(false), slow: false, checks: 0, done: false, score: 0 };
  }
  const sum = a => a.reduce((x, y) => x + (+y), 0);
  const points = g => Math.max(FLOOR, START - COST.wrong * sum(g.miss) - (g.slow ? COST.slow : 0) - COST.pat * sum(g.pat) - COST.rev * sum(g.rev));
  const hints = g => (g.slow ? 1 : 0) + sum(g.pat) + sum(g.rev);

  // Marks every filled, unlocked cell right or wrong. Returns the indexes that were wrong.
  function check(g) {
    const wrong = [];
    [...g.text].forEach((c, i) => {
      if (g.lock[i] || !g.got[i]) return;
      if (g.got[i] === c) g.lock[i] = true;
      else { g.miss[i]++; wrong.push(i); }
    });
    g.checks++;
    if (g.lock.every(Boolean)) { g.done = true; g.score = points(g); }
    return wrong;
  }

  // One square per letter: right first time, right after a miss, given away.
  function grid(g) {
    return [...g.text].map((c, i) => c === ' ' ? ' ' : g.rev[i] ? '⬛' : g.miss[i] || g.pat[i] ? '🟨' : '🟩').join('');
  }
  function share(g, url) {
    const h = hints(g);
    return `Tapdah telegram #${g.n}\n${grid(g)}\n${h ? `💡 ${h} ${h === 1 ? 'hint' : 'hints'}` : '💡 no hints'}\n⭐ ${g.score} points\n${url}`;
  }

  return { EPOCH, COST, START, iso, number, byNumber, today, random, fresh, points, hints, check, grid, share, count: MSGS.length };
})();
