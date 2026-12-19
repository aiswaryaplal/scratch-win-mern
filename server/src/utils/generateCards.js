import crypto from 'crypto';
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function makeNumbers(total) {
  if (total > 999) throw new Error('This starter version supports up to 999 cards per campaign because card numbers are 001–999.');
  return shuffle(Array.from({ length: total }, (_, i) => String(i + 1).padStart(3, '0')));
}
