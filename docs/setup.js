'use strict';
const add = document.getElementById('add');
const message = document.getElementById('message');
function link(apps) {
  add.href = 'obtainium://apps/' + encodeURIComponent(JSON.stringify(apps));
  add.removeAttribute('download');
  const only = document.getElementById('rituals');
  const rituals = apps.filter(app => app.id === 'love.littlerituals');
  if (rituals.length === 1) {
    only.href = 'obtainium://apps/' + encodeURIComponent(JSON.stringify(rituals));
    only.removeAttribute('download');
  }
}
async function setup() {
  const response = await fetch('AppShelf.json', {cache:'no-cache'});
  if (!response.ok) throw new Error('Configuration unavailable');
  const {apps} = await response.json();
  link(apps);
  // Prefill the first screen with current versions. Obtainium performs all later checks.
  try {
    const url = 'https://api.github.com/repos/JayacharanR/AppShelf/releases?per_page=100';
    const res = await fetch(url, {credentials:'omit',referrerPolicy:'no-referrer'});
    if (!res.ok) return;
    const releases = (await res.json()).filter(r => !r.draft && !r.prerelease)
      .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at));
    for (const app of apps) {
      const rules = JSON.parse(app.additionalSettings);
      const title = new RegExp(rules.filterReleaseTitlesByRegEx);
      const file = new RegExp(rules.apkFilterRegEx);
      for (const r of releases) {
        if (!title.test(r.name) || r.name !== r.tag_name) continue;
        const version = r.name.split('-v')[1];
        const a = r.assets.find(asset => file.test(asset.name) && asset.name.endsWith('-'+version+'.apk'));
        if (!a || a.state !== 'uploaded') continue;
        app.latestVersion = version;
        app.apkUrls = JSON.stringify([[a.name,app.url+'/releases/download/'+r.tag_name+'/'+a.name]]);
        break;
      }
    }
    link(apps);
  } catch { /* The bundled import still works if GitHub is temporarily unreachable. */ }
}
setup().catch(() => { message.textContent='Download the setup file, then use Import/Export in Obtainium.'; });
