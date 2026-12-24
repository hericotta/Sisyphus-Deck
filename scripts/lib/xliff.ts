/** Reads the XLIFF export; every entry is matched by its exact key. */
import fs from 'node:fs';
import { collapse, type TextMap } from './textmap.ts';

function decodeXml(value: string) {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function normalizeResname(value: string) {
  let key = decodeXml(value || '').trim();
  for (let i = 0; i < 3; i += 1) {
    if (key.length >= 2 && key.startsWith('"') && key.endsWith('"')) {
      key = key.slice(1, -1).trim();
    }
  }
  return key;
}

function xmlAttr(attrs: string, name: string) {
  const match = attrs.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`));
  return match ? decodeXml(match[1]) : null;
}

function tagContent(body: string, tag: string) {
  const match = body.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXml(match[1]).trim() : '';
}

export function loadXliff(file: string, zhMap: TextMap) {
  const xml = fs.readFileSync(file, 'utf8');
  const units = [];
  const unitRe = /<trans-unit\b([^>]*)>([\s\S]*?)<\/trans-unit>/g;
  let match;
  while ((match = unitRe.exec(xml))) {
    const attrs = match[1];
    const body = match[2];
    const targetMatch = body.match(/<target\b([^>]*)>([\s\S]*?)<\/target>/);
    units.push({
      id: xmlAttr(attrs, 'id'),
      rawResname: xmlAttr(attrs, 'resname') || '',
      key: normalizeResname(xmlAttr(attrs, 'resname') || ''),
      approved: xmlAttr(attrs, 'approved'),
      source: tagContent(body, 'source'),
      target: targetMatch ? decodeXml(targetMatch[2]).trim() : '',
      state: targetMatch ? xmlAttr(targetMatch[1], 'state') : null
    });
  }

  const byKey = new Map<string, typeof units>();
  const states: Record<string, number> = {};
  const contextKeys = new Set<string>();
  const whitespaceOnlyKeys = new Set<string>();
  const trimmedZhKeys = new Set([...zhMap.keys()].filter((key) => key !== key.trim()).map((key) => key.trim()));
  let targetEqualsSource = 0;
  let quotedResnames = 0;
  let sourceMismatches = 0;
  const sourceMismatchSamples = [];

  for (const unit of units) {
    if (/\s/.test(unit.rawResname) && /^".*"$/.test(unit.rawResname)) {
      // still counted below if the decoded value is quoted
    }
    if (unit.rawResname.trim().startsWith('"') && unit.rawResname.trim().endsWith('"')) {
      quotedResnames += 1;
    }
    states[unit.state || 'none'] = (states[unit.state || 'none'] || 0) + 1;
    if (unit.target && unit.target === unit.source) targetEqualsSource += 1;

    if (!unit.key) continue;
    if (!zhMap.has(unit.key)) {
      if (trimmedZhKeys.has(unit.key)) whitespaceOnlyKeys.add(unit.key);
      else contextKeys.add(unit.key);
      continue;
    }
    if (unit.source && collapse(zhMap.get(unit.key)) !== collapse(unit.source)) {
      sourceMismatches += 1;
      if (sourceMismatchSamples.length < 10) {
        sourceMismatchSamples.push({
          key: unit.key,
          xliffSource: unit.source.slice(0, 120),
          textmapSource: String(zhMap.get(unit.key)).slice(0, 120)
        });
      }
    }
    if (!byKey.has(unit.key)) byKey.set(unit.key, []);
    byKey.get(unit.key)!.push(unit);
  }

  const vi: Record<string, string> = {};
  const conflicts = [];
  const duplicates = [];
  let usableKeys = 0;

  for (const [key, list] of byKey) {
    const targets = [...new Set(list.map((u) => u.target).filter(Boolean))];
    if (list.length > 1) duplicates.push({ key, units: list.length });
    if (targets.length > 1) {
      conflicts.push({ key, targets: targets.slice(0, 5) });
      continue;
    }
    const chosen = list.find((u) => u.target && u.target !== u.source && ['translated', 'final'].includes(u.state!));
    if (chosen && targets.length === 1) {
      const allMatch = list.every((u) => !u.source || collapse(u.source) === collapse(zhMap.get(key)));
      if (allMatch) {
        vi[key] = chosen.target;
        usableKeys += 1;
      }
    }
  }

  const matchedKeys = byKey.size;
  return {
    units,
    vi,
    stats: {
      units: units.length,
      rawResnames: new Set(units.map((u) => u.rawResname)).size,
      quotedResnames,
      normalizedKeys: new Set(units.map((u) => u.key)).size,
      matchedKeys,
      contextKeys: contextKeys.size,
      contextKeySamples: [...contextKeys].slice(0, 30),
      whitespaceOnlyKeys: whitespaceOnlyKeys.size,
      whitespaceOnlyKeySamples: [...whitespaceOnlyKeys],
      duplicateKeys: duplicates.length,
      duplicateExtraUnits: duplicates.reduce((sum, item) => sum + item.units - 1, 0),
      conflicts: conflicts.length,
      conflictKeys: conflicts.slice(0, 20),
      states,
      targetEqualsSource,
      usableKeys,
      missingKeys: Math.max(0, zhMap.size - usableKeys),
      sourceMismatches,
      sourceMismatchSamples,
      duplicatedKeySamples: duplicates.slice(0, 20)
    }
  };
}
