/** The phone: chat items, gifts, birthdays and letters. */
import { fillCharacter, fillNavigator } from '../placeholders.ts';
import type { Needs } from '../types.ts';

export function buildPhone({ tableData, zhMap, tidemarks, characterById, heroBrief, rewardRef, textOrNull }: Needs<
  'tableData' | 'zhMap' | 'tidemarks' | 'characterById' | 'heroBrief' | 'rewardRef' | 'textOrNull'
>) {
  // ---- Phone (通讯): chat items, gifts and preferences, birthdays, letters, Tidemark openers ----
  // Gifts are Goods with ItemType 11; RestoreNum is the bond they give (liked
  // gifts and birthdays ×2, per UI.PhoneChat). Hero.GiftPreference lists the
  // liked gifts. Chat items are ItemType 10.
  const goodsRows = tableData.Goods || [];
  const giftRows = goodsRows.filter((row) => row.ItemType === 11).sort((a, b) => (a.RareLevel ?? 0) - (b.RareLevel ?? 0) || a.ID - b.ID);
  const heroRowsForPhone = (tableData.Hero || []).filter((row) => characterById.has(row.ID));
  const phone = {
    items: goodsRows
      .filter((row) => row.ItemType === 10)
      .map((row) => ({ id: row.ID, ...rewardRef({ ID: row.ID, Type: 2, Num: 1 }), description: fillCharacter(textOrNull(row.StringDesID)) })),
    gifts: giftRows.map((row) => ({
      id: row.ID,
      ...rewardRef({ ID: row.ID, Type: 2, Num: 1 }),
      rare: row.RareLevel ?? null,
      bond: row.RestoreNum ?? null,
      likedBy: heroRowsForPhone.filter((hero) => (hero.GiftPreference || []).includes(row.ID)).map((hero) => hero.ID)
    })),
    heroes: [
      ...heroRowsForPhone.map((row) => {
        const hero = characterById.get(row.ID)!;
        return { ...heroBrief(hero), birthday: hero.birthday, liked: row.GiftPreference || [] };
      }),
      // Those only the text map has say their birthday in their profile; their gifts are not known.
      ...[...characterById.values()].filter((hero) => !hero.raw).map((hero) => ({ ...heroBrief(hero), birthday: hero.birthday, liked: [] }))
    ],
    reactionEvents: (tableData.PlayEvent || []).filter((row) => row.Enabled).map((row) => ({ id: row.ID, param: row.Param ?? null })),
    reactionGeneric: (tableData.PlayEventLine || [])
      .filter((row) => row.Review !== 2 && row.ID < 10000 && zhMap.has(row.TextKey))
      .map((row) => ({ event: row.Event, text: textOrNull(row.TextKey) })),
    // What the bond is called from each Affinity level on, with the thought that comes with it.
    tiers: (tableData.RelationTier || [])
      .filter((row) => !row.HeroId)
      .sort((a, b) => a.Level - b.Level)
      .map((row) => ({ level: row.Level, name: textOrNull(row.Name), heart: textOrNull(row.Heart) })),
    // Row 0 answers for everyone without an answer of their own.
    birthdayReplies: (tableData.BirthdayReply || []).map((row) => ({ hero: row.ID || null, text: textOrNull(row.Text) })).filter((row) => row.text),
    letterDays: [...new Set((tableData.LetterTemplate || []).map((row) => row.Day).filter((day) => day > 0))].sort((a, b) => a - b),
    tidemarks: tidemarks
      .map((card) => {
        const open = textOrNull(`UI.PhoneChat.SubCardOpen.${card.id}`);
        if (!open) return null;
        return {
          id: card.id,
          name: card.name,
          path: card.path,
          iconSrc: card.assets?.subAvatarSrc ?? null,
          hero: heroBrief(characterById.get(card.heroId)),
          // Where he is and what he is doing as he writes.
          scene: fillNavigator(textOrNull(`UI.PhoneChat.SubCardScene.${card.id}`)),
          open,
          topics: [1, 2, 3].map((n) => textOrNull(`UI.PhoneChat.SubCardTopic.${card.id}.${n}`)).filter(Boolean)
        };
      })
      .filter(Boolean)
  };

  return phone;
}
