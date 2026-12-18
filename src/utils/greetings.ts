const GREETING_HISTORY_KEY = 'nikolkamatic_seen_greetings_v1';

export interface GreetingEntry {
  text: string;
  emoji: string;
}

const HANDCRAFTED_GREETINGS: GreetingEntry[] = [
  { text: 'Hello Niky, what are we coloring today?', emoji: '🎨' },
  { text: 'Hi Nikolka, ready to make something gorgeous?', emoji: '✨' },
  { text: 'Welcome back, Niky! Your cozy canvas missed you.', emoji: '💛' },
  { text: 'Good to see you, Nikolka — pick a color that feels like home.', emoji: '🌸' },
  { text: 'Hey Niky! No rules today, just happy little strokes.', emoji: '🖌️' },
  { text: 'Sweet Nikolka, take a deep breath and let the colors flow.', emoji: '🍃' },
  { text: 'Hello Niky, hope your day is as soft as watercolor washes.', emoji: '🫧' },
  { text: 'Hi Nikolka! Feeling pastel, moody, or pure glitter today?', emoji: '💖' },
  { text: 'Welcome to your studio, Niky. Everything here is yours.', emoji: '🌷' },
  { text: 'Oh hey Nikolka! Ready for a calm, creative little escape?', emoji: '☕' },
  { text: 'Hello Niky, even a tiny doodle counts as magic.', emoji: '🪄' },
  { text: 'Hi Nikolka, what color matches your mood right this second?', emoji: '🌈' },
  { text: 'Good vibes only, Niky — let’s fill today with warmth.', emoji: '☀️' },
  { text: 'Hey Nikolka, maybe try a golden hour gradient today?', emoji: '🌅' },
  { text: 'Hello Niky! Remember, you always make the prettiest palettes.', emoji: '🎀' },
  { text: 'Hi Nikolka, grab your favorite brush and unwind.', emoji: '🫖' },
  { text: 'Welcome back, Niky — time to sprinkle some sparkle.', emoji: '💫' },
  { text: 'Hey Nikolka, wishing you the softest, happiest coloring session.', emoji: '🦋' },
  { text: 'Hello Niky, your creativity looks extra bright today.', emoji: '🌟' },
  { text: 'Hi Nikolka! Shall we play with radial symmetry today?', emoji: '🔮' },
  { text: 'Hey Niky, cozy up — your desk is all set for you.', emoji: '🕯️' },
  { text: 'Hello Nikolka, let’s turn a blank page into a tiny masterpiece.', emoji: '🖼️' },
  { text: 'Hi Niky! Maybe turn your favorite photo into line art today?', emoji: '📸' },
  { text: 'Sweet hello, Nikolka — take all the time you need.', emoji: '🕊️' },
  { text: 'Hey Niky, which mood palette is calling your name?', emoji: '🫶' },
  { text: 'Hello Nikolka, hope something wonderful surprises you today.', emoji: '🌼' },
  { text: 'Hi Niky! A little rose gold foil never hurt anyone.', emoji: '🥂' },
  { text: 'Welcome back, Nikolka — you deserve a peaceful break.', emoji: '🌙' },
  { text: 'Hey Niky, how about turning on the soft ASMR brush sounds?', emoji: '🎧' },
  { text: 'Hello Nikolka, paint outside the lines or stay cozy inside them.', emoji: '🍓' },
  { text: 'Hi Niky! You’re glowing brighter than the neon palette.', emoji: '⚡' },
  { text: 'Good to have you here, Nikolka — let’s make magic.', emoji: '🪻' },
  { text: 'Hey Niky, one brushstroke at a time feels so good.', emoji: '🌊' },
  { text: 'Hello Nikolka, what story are your colors telling today?', emoji: '📖' },
  { text: 'Hi Niky, may your coffee be warm and your gradients smooth.', emoji: '🥐' },
  { text: 'Welcome, Nikolka! Feeling a mandala or botanical mood?', emoji: '🌿' },
  { text: 'Hey Niky, you make every blank canvas feel alive.', emoji: '🌻' },
  { text: 'Hello Nikolka, let’s blend something dreamy together.', emoji: '☁️' },
  { text: 'Hi Niky! Tap Surprise Me whenever you want a fresh page.', emoji: '🎲' },
  { text: 'So lovely to see you, Nikolka — enjoy every gentle stroke.', emoji: '🍑' },
];

// Combinatorial pool so Nikolka gets virtually endless unique messages without duplicates
const OPENERS = [
  'Hello Niky,',
  'Hi Nikolka,',
  'Hey Niky,',
  'Sweet Nikolka,',
  'Welcome back, Niky —',
  'Lovely to see you, Nikolka —',
  'Good to have you here, Niky —',
  'Cozy hello, Nikolka —',
  'Bright hello, Niky —',
  'Happy coloring, Nikolka —',
  'Dearest Niky,',
  'Hey there, Nikolka —',
];

const MIDDLES = [
  'what dreamy colors are calling you today?',
  'ready to turn a calm moment into art?',
  'your favorite brushes are warmed up and waiting.',
  'let’s paint a little pocket of peace right now.',
  'pick a shade that makes you smile immediately.',
  'how about soft watercolor skies and warm gold edges?',
  'take a slow breath and enjoy every quiet stroke.',
  'feeling soft pastels, bold pops, or shimmering foil?',
  'today feels like the perfect day for botanical leaves.',
  'your imagination always picks the nicest colors.',
  'let’s make something only you could ever dream up.',
  'there is zero rush here — just cozy studio magic.',
  'try blending two unexpected tones and see them glow.',
  'a touch of glitter always makes a page feel special.',
  'which mood theme matches your heart right now?',
];

const EMOJIS = [
  '🎨', '✨', '🌸', '💖', '🌷', '🦋', '☀️', '🌙', '🌈', '🍵',
  '🍓', '🫧', '🪄', '🌻', '🪻', '💫', '🎀', '🍑', '🌿', '☕',
  '🌊', '🕯️', '🕊️', '🌼', '🫶', '🖌️', '🌟', '🥐', '☁️', '💎',
];

function getTimeHint(): string | null {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'Good morning';
  if (hour >= 11 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Late-night studio glow';
}

function loadSeen(): string[] {
  try {
    const raw = localStorage.getItem(GREETING_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSeen(seen: string[]): void {
  try {
    // Keep last 400 unique keys so storage stays tiny yet never repeats
    const trimmed = seen.slice(-400);
    localStorage.setItem(GREETING_HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function getNextUniqueGreeting(): GreetingEntry {
  const seenList = loadSeen();
  const seenSet = new Set(seenList);

  // 1. Try unseen handcrafted messages first
  const unseenHandcrafted = HANDCRAFTED_GREETINGS.filter(
    (entry) => !seenSet.has(entry.text)
  );
  if (unseenHandcrafted.length > 0) {
    const chosen =
      unseenHandcrafted[Math.floor(Math.random() * unseenHandcrafted.length)];
    seenList.push(chosen.text);
    saveSeen(seenList);
    return chosen;
  }

  // 2. Seamlessly generate a unique time-aware or combinatorial greeting
  const timePrefix = getTimeHint();
  for (let attempt = 0; attempt < 60; attempt++) {
    const useTime = attempt < 8 && timePrefix && Math.random() < 0.35;
    const name = Math.random() < 0.5 ? 'Niky' : 'Nikolka';
    const opener = useTime
      ? `${timePrefix}, ${name}!`
      : OPENERS[Math.floor(Math.random() * OPENERS.length)];
    const middle = MIDDLES[Math.floor(Math.random() * MIDDLES.length)];
    const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    const text = `${opener} ${middle}`;
    if (!seenSet.has(text)) {
      seenList.push(text);
      saveSeen(seenList);
      return { text, emoji };
    }
  }

  // 3. Fallback with fresh session counter flavor so it is always distinct
  const fallback = {
    text: `Hey ${Math.random() < 0.5 ? 'Niky' : 'Nikolka'}, wishing you a brand-new spark of joy #${seenList.length + 1}!`,
    emoji: EMOJIS[seenList.length % EMOJIS.length],
  };
  seenList.push(fallback.text);
  saveSeen(seenList);
  return fallback;
}
