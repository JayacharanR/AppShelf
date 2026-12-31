'use strict';
const add = document.getElementById('add');
const message = document.getElementById('message');
function link(apps) {
  add.href = 'obtainium://apps/' + encodeURIComponent(JSON.stringify(apps));
  add.removeAttribute('download');
}
async function setup() {
  const response = await fetch('LionApps.json', {cache:'no-cache'});
  if (!response.ok) throw new Error('Configuration unavailable');
  const {apps} = await response.json();
  link(apps);
  // Prefill the first screen with current versions. Obtainium performs all later checks.
  try {
    const url = 'https://api.github.com/repos/JayacharanR/LionApps/releases?per_page=100';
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
        if (!a || !Number.isSafeInteger(a.id) || a.state !== 'uploaded') continue;
        app.latestVersion = version;
        app.apkUrls = JSON.stringify([[a.name,'https://api.github.com/repos/JayacharanR/LionApps/releases/assets/'+a.id]]);
        break;
      }
    }
    link(apps);
  } catch { /* The bundled import still works if GitHub is temporarily unreachable. */ }
}
setup().catch(() => { message.textContent='Download the setup file, then use Import/Export in Obtainium.'; });
