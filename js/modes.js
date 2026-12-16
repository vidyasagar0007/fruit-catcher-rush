import { CONFIG } from './config.js';
export const modes = {
  classic: ['Classic', 'apple', 'Dodge every bomb. Missing fruit breaks your streak.'],
  time_rush: ['Time Rush', 'slowmo_plum', 'Score for 60 seconds. Each bomb costs 10 points.'],
  endless: ['Endless', 'strawberry', 'Three hearts. Lose one for each miss or bomb.'],
  challenge: ['Challenge', 'trophy', 'Complete the mission before you hit a bomb.'],
  zen: ['Zen', 'peach', 'No bombs or time limit. Pause to finish your run.'],
};
export const fruits = [...CONFIG.FRUITS, ...Object.values(CONFIG.SPECIAL_FRUITS)];
export const powers = {
  magnet: ['Magnet', 'magnet', 'Pulls nearby fruit for 6s.'],
  freeze: ['Freeze', 'freeze', 'Halves fall speed for 5s.'],
  shield: ['Shield', 'shield', 'Blocks one mistake within 12s.'],
  double: ['Double score', 'double', 'Doubles points for 7s.'],
  slow: ['Slow motion', 'slowmo_plum', 'Plum slows falling objects for 2.5s.'],
  frenzy: ['Fruit frenzy', 'rainbow_berry', 'Berry starts a 3s fruit wave.'],
  life: ['Extra life', 'life', 'Restores a missing heart in Endless.'],
  golden: ['Golden fruit', 'golden', 'Catch a berry or plum within 5s for 15 extra points.'],
};
export function mission(n) {
  const stage = n % 4,
    cycle = Math.floor(n / 4);
  const f = CONFIG.FRUITS[(cycle * 5) % 12];
  const cap = Math.min(cycle, 10);
  const [type, target, label] = [
    [
      f.type,
      3 + cap,
      'Catch ' + f.name.toLowerCase() + (f.type === 'cherry' || f.type === 'grapes' ? '' : 's'),
    ],
    ['streak', 6 + cap, 'Catch in a row'],
    ['points', 75 + cap * 35, 'Score points'],
    ['time', 40 + cap * 5, 'Survive seconds'],
  ][stage];
  return { type, target, label, number: n + 1 };
}
export function progress(g, m) {
  return Math.min(
    m.target,
    Math.floor(
      { time: g.survivalTime, points: g.score, streak: g.longest }[m.type] ?? g.counts[m.type] ?? 0,
    ),
  );
}
