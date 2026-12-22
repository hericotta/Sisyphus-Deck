import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// WCAG AA asks 4.5:1 for normal text. The owner chose the rarity colours: only 1★ and 4★ have
// a darker shade for text in the light theme, the other levels must be readable as they are.
const css = fs.readFileSync('src/app.css', 'utf8');
const block = (start) => css.slice(css.indexOf(start), css.indexOf('\n}', css.indexOf(start)));
const tokens = (text) => Object.fromEntries([...text.matchAll(/--color-([a-z]+-\d+(?:-text)?): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]));
const dark = { ...tokens(block('@theme {')), ...tokens(block('@theme static {')) };
const themes = { dark, light: { ...dark, ...tokens(block("html[data-theme='light'] {\n  color-scheme: light;")) } };

const TEXT = ['foam-100', 'foam-200', 'foam-300', 'foam-400', 'foam-500', 'crimson-300', 'brass-300', 'brass-400', 'tide-300', 'tide-400'];
const SURFACES = ['hull-950', 'hull-900', 'hull-850', 'hull-800'];

const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((value) => (value / 255 <= 0.03928 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
const over = (top, alpha, bottom) => top.map((value, at) => value * alpha + bottom[at] * (1 - alpha));

for (const [theme, colors] of Object.entries(themes)) {
  test(`${theme} theme: text colours are readable on every surface`, () => {
    for (const text of TEXT)
      for (const surface of SURFACES) {
        const ratio = contrast(channels(colors[text]), channels(colors[surface]));
        assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}`);
      }
  });

  test(`${theme} theme: rarity labels are readable, plain and as chips`, () => {
    const tint = theme === 'light' ? 0.05 : 0.08; // .chip-rarity
    for (const level of [1, 2, 3, 4, 5]) {
      const fill = channels(colors[`rarity-${level}`]);
      const text = channels((theme === 'light' && colors[`rarity-${level}-text`]) || colors[`rarity-${level}`]);
      for (const surface of ['hull-900', 'hull-850', 'hull-800']) {
        const bottom = channels(colors[surface]);
        for (const [kind, ground] of [['plain', bottom], ['chip', over(fill, tint, bottom)]]) {
          const ratio = contrast(text, ground);
          assert.ok(ratio >= 4.5, `${level}★ ${kind} on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
    }
  });

  test(`${theme} theme: tinted chips are readable`, () => {
    // [text, tint, share of the tint], as in .chip-ember, .chip-gold and .chip-option
    for (const [text, tint, alpha] of [['crimson-300', 'crimson-500', 0.1], ['crimson-300', 'crimson-500', 0.15], ['brass-300', 'brass-500', 0.1]])
      for (const surface of ['hull-950', 'hull-900', 'hull-800']) {
        const ratio = contrast(channels(colors[text]), over(channels(colors[tint]), alpha, channels(colors[surface])));
        assert.ok(ratio >= 4.5, `${text} on ${tint} ${alpha} over ${surface}: ${ratio.toFixed(2)}`);
      }
  });
}
