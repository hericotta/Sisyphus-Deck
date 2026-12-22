/** Characters and Tidemarks that have a name but no battle data yet. */

export function buildUpcoming({ tableData, zhMap, gameText, profileOf, splashForBase }) {
  const { Hero: heroRows, SubCard: subCardRows } = tableData;
  // Upcoming roster: characters and Tidemarks whose IDs carry textmap entries
  // (Heroname.{id} / SubCardName.{id}) but have no Hero / SubCard row in this
  // beta. Only their text is real; every battle field is absent, so the site
  // shows a placeholder page. Text that is a placeholder in the source ("？？",
  // "…描述") or a copy of a released entry's text is dropped.
  console.log('Building upcoming roster...');
  const upcoming = (() => {
    const heroIds = new Set(heroRows.map((row) => row.ID));
    const subIds = new Set(subCardRows.map((row) => row.ID));
    const placeholderText = (zh) => !zh || /^[？?\s]+$/.test(zh) || /描述$/.test(zh.trim());
    const field = (key, released) => {
      if (!zhMap.has(key)) return null;
      const zh = String(zhMap.get(key));
      if (placeholderText(zh) || released.has(zh)) return null;
      return gameText(key);
    };
    const releasedText = (prefix, ids) => new Set([...ids].map((id) => zhMap.get(`${prefix}.${id}`)).filter(Boolean).map(String));
    const idsFor = (re, known) =>
      [...new Set([...zhMap.keys()].map((key) => String(key).match(re)?.[1]).filter(Boolean).map(Number))]
        .filter((id) => !known.has(id))
        .sort((a, b) => b - a);
    const heroSeen = { des: releasedText('HeroDes', heroIds), info: releasedText('Heroinfo', heroIds), story: releasedText('HeroStory', heroIds) };
    const characters = idsFor(/^Heroname\.(\d{4})$/, heroIds).map((id) => ({
      kind: 'character',
      id,
      path: `/characters/${id}`,
      upcoming: true,
      name: gameText(`Heroname.${id}`),
      description: field(`HeroDes.${id}`, heroSeen.des),
      profile: profileOf(id, field(`Heroinfo.${id}`, heroSeen.info), null).rows,
      story: field(`HeroStory.${id}`, heroSeen.story),
      assets: splashForBase(String(id))
    }));
    const subSeen = { des: releasedText('SubCardDes', subIds), info: new Set(), story: releasedText('SubCardStory', subIds) };
    const tidemarks = idsFor(/^SubCardName\.(\d{6})$/, subIds).map((id) => {
      const name = gameText(`SubCardName.${id}`);
      const info = field(`SubCardinfo.${id}`, subSeen.info);
      return {
        kind: 'tidemark',
        id,
        path: `/tidemarks/${id}`,
        upcoming: true,
        name,
        description: field(`SubCardDes.${id}`, subSeen.des),
        // SubCardinfo repeats the name for every upcoming card; keep it only when it says more.
        info: info && info.zh !== name.zh ? info : null,
        story: field(`SubCardStory.${id}`, subSeen.story),
        assets: splashForBase(String(id))
      };
    });
    return { characters, tidemarks };
  })();

  return upcoming;
}
