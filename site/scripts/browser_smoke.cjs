// CI-only interaction checks. Node/Playwright are not Hugo build dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1000}, colorScheme:'dark'});
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror', error=>errors.push(String(error)));
  page.on('response', response=> { if(response.status()>=400) errors.push(`${response.status()} ${response.url()}`); });
  fs.mkdirSync('browser-evidence',{recursive:true});
  for (const lang of ['','fr/','ja/','es/','de/']) {
    const code=lang.replace('/','') || 'en';
    await page.goto(`http://127.0.0.1:8766/${lang}`,{waitUntil:'networkidle'});
    assert.equal(await page.locator('html').getAttribute('lang'),code);
    assert.equal(await page.locator('.translation-draft-notice').count(), 0, 'reviewed locale must not show a draft notice');
    assert(await page.locator('a[href$=".iso"]').count()>0);
    assert(await page.locator(`a[href="/${lang}docs/guides/"]`).count()>0, 'manual entry missing');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.screenshot({path:`browser-evidence/home-${code}.png`,fullPage:true});
    await page.goto(`http://127.0.0.1:8766/${lang}docs/start/`,{waitUntil:'networkidle'});
    assert.equal(await page.locator('figure.screenshot').count(),11);
    assert.equal(await page.locator('svg[aria-labelledby="arch-title arch-desc"]').count(),1);
    const pictures=page.locator('figure.screenshot img');
    for(let i=0;i<await pictures.count();i++) {
      await pictures.nth(i).scrollIntoViewIfNeeded();
      await pictures.nth(i).evaluate(img=>img.decode());
    }
    const diagram=page.locator('svg[aria-labelledby="arch-title arch-desc"]');
    await diagram.scrollIntoViewIfNeeded();
    await diagram.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-100));
    await diagram.screenshot({path:`browser-evidence/architecture-${code}.png`});
    const search=page.locator('.hextra-search-input:visible').first();
    const indexResponse=page.waitForResponse(response=>response.url().endsWith(`${code}.search-data.json`));
    await search.focus();
    await (await indexResponse).finished();
    // Exercise normal typing; task cases below also cover non-Latin text input.
    await search.pressSequentially('XOA',{delay:100});
    await page.waitForFunction(()=>document.querySelectorAll('.hextra-search-results a').length>0);
    const hrefs=await page.locator('.hextra-search-results a').evaluateAll(a=>a.map(x=>new URL(x.href).pathname));
    assert(hrefs.every(p=>lang ? p.startsWith('/'+lang) : !/^\/(fr|ja|es|de)\//.test(p)), 'search crossed languages');
    await page.keyboard.press('Escape');
    // Task queries must rank their guide first, not merely return a result.
    const queries = {
      en: [['host maintenance', 'guides/hosts-pools/'], ['pool joining', 'guides/hosts-pools/'], ['delegated resource set quota', 'guides/permissions/'], ['Windows Server SMB backup', 'guides/backup-restore/'], ['pool metadata protection', 'guides/configuration-backup/'], ['DR replica', 'guides/backup-restore/'], ['recover one file from a delta backup', 'guides/backup-restore/'], ['incremental backups', 'guides/backup-restore/'], ['network connectivity', 'guides/troubleshooting/'], ['virtual machine', 'guides/create-vm/'], ['back up', 'guides/backup-restore/'], ['schedules', 'guides/backup-restore/'], ['retention', 'guides/backup-restore/'], ['maintain', 'guides/maintenance/'], ['export', 'guides/configuration-backup/'], ['troubleshoot', 'guides/troubleshooting/'], ['backup failures', 'guides/troubleshooting/'], ['snapshots', 'guides/vm-operations/'], ['console', 'guides/vm-operations/'], ['memory', 'guides/vm-operations/'], ['deletion', 'guides/vm-operations/'], ['full copy', 'guides/vm-operations/'], ['storage', 'guides/storage-networks/'], ['ISO libraries', 'guides/storage-networks/'], ['NFS storage', 'guides/storage-networks/'], ['VLAN', 'guides/storage-networks/'], ['migrate', 'guides/vm-transfer/'], ['pool ownership', 'guides/hosts-pools/'], ['host statistics', 'guides/hosts-pools/'], ['permissions', 'guides/permissions/'], ['groups', 'guides/permissions/'], ['one-time code', 'guides/sign-in-otp/'], ['templates', 'guides/templates/'], ['guest tools', 'guides/guest-tools/'], ['concepts', 'guides/concepts/'], ['configure', 'guides/configuration/'], ['automate', 'guides/automation/'], ['recover administrator access', 'guides/troubleshooting/'], ['local storage on a spare disk', 'guides/storage-networks/']],
      fr: [['maintenance d’hôte', 'guides/hosts-pools/'], ['jonction', 'guides/hosts-pools/'], ['quota ensemble de ressources délégué', 'guides/permissions/'], ['sauvegarde SMB sur Windows Server', 'guides/backup-restore/'], ['sauvegarde des métadonnées du pool', 'guides/configuration-backup/'], ['réplique DR', 'guides/backup-restore/'], ['récupération d’un fichier', 'guides/backup-restore/'], ['sauvegardes incrémentales', 'guides/backup-restore/'], ['connectivité réseau', 'guides/troubleshooting/'], ['machine virtuelle', 'guides/create-vm/'], ['sauvegarde', 'guides/backup-restore/'], ['planification', 'guides/backup-restore/'], ['rétention', 'guides/backup-restore/'], ['mise à jour', 'guides/updates/'], ['maintenir', 'guides/maintenance/'], ['exporter', 'guides/configuration-backup/'], ['dépanner', 'guides/troubleshooting/'], ['échecs de sauvegarde', 'guides/troubleshooting/'], ['snapshots', 'guides/vm-operations/'], ['console', 'guides/vm-operations/'], ['mémoire', 'guides/vm-operations/'], ['suppression', 'guides/vm-operations/'], ['copie complète', 'guides/vm-operations/'], ['disques', 'guides/storage-networks/'], ['bibliothèques ISO', 'guides/storage-networks/'], ['stockage NFS', 'guides/storage-networks/'], ['VLAN', 'guides/storage-networks/'], ['migrer', 'guides/vm-transfer/'], ['pools', 'guides/hosts-pools/'], ['statistiques des hôtes', 'guides/hosts-pools/'], ['droits', 'guides/permissions/'], ['groupes', 'guides/permissions/'], ['code à usage unique', 'guides/sign-in-otp/'], ['modèle de VM', 'guides/templates/'], ['outils invités', 'guides/guest-tools/'], ['concepts', 'guides/concepts/'], ['configurer', 'guides/configuration/'], ['automatiser', 'guides/automation/'], ['récupérer l’accès administrateur', 'guides/troubleshooting/'], ['stockage local sur un disque libre', 'guides/storage-networks/']],
      ja: [['ホストメンテナンス', 'guides/hosts-pools/'], ['プール参加', 'guides/hosts-pools/'], ['委任リソースセットのクォータ', 'guides/permissions/'], ['Windows Server の SMB バックアップ', 'guides/backup-restore/'], ['プールメタデータを保存する', 'guides/configuration-backup/'], ['DR レプリカ', 'guides/backup-restore/'], ['ファイル単位の復元', 'guides/backup-restore/'], ['増分バックアップ', 'guides/backup-restore/'], ['ネットワーク接続', 'guides/troubleshooting/'], ['仮想マシン', 'guides/create-vm/'], ['バックアップ', 'guides/backup-restore/'], ['スケジュール', 'guides/backup-restore/'], ['保持数', 'guides/backup-restore/'], ['アップデート', 'guides/updates/'], ['保守', 'guides/maintenance/'], ['エクスポート', 'guides/configuration-backup/'], ['トラブルシューティング', 'guides/troubleshooting/'], ['バックアップ障害', 'guides/troubleshooting/'], ['スナップショット', 'guides/vm-operations/'], ['コンソール', 'guides/vm-operations/'], ['メモリ', 'guides/vm-operations/'], ['削除', 'guides/vm-operations/'], ['フルコピー', 'guides/vm-operations/'], ['ストレージ', 'guides/storage-networks/'], ['ISOライブラリ', 'guides/storage-networks/'], ['NFSストレージ', 'guides/storage-networks/'], ['NFS ストレージ', 'guides/storage-networks/'], ['VLAN', 'guides/storage-networks/'], ['マイグレーション', 'guides/vm-transfer/'], ['プール', 'guides/hosts-pools/'], ['ホスト統計', 'guides/hosts-pools/'], ['権限', 'guides/permissions/'], ['グループ', 'guides/permissions/'], ['ワンタイムコード', 'guides/sign-in-otp/'], ['テンプレート', 'guides/templates/'], ['ゲストツール', 'guides/guest-tools/'], ['概念', 'guides/concepts/'], ['サービスの設定', 'guides/configuration/'], ['自動化', 'guides/automation/'], ['管理者アクセスを復旧', 'guides/troubleshooting/'], ['空きディスクにローカルストレージ', 'guides/storage-networks/']],
      es: [['primera máquina virtual', 'guides/create-vm/'], ['copia de seguridad', 'guides/backup-restore/'], ['almacenamiento', 'guides/storage-networks/'], ['permisos', 'guides/permissions/'], ['automatizar', 'guides/automation/'], ['plantillas', 'guides/templates/']],
      de: [['virtuelle Maschine', 'guides/create-vm/'], ['sichern', 'guides/backup-restore/'], ['Speicher', 'guides/storage-networks/'], ['Berechtigungen', 'guides/permissions/'], ['automatisieren', 'guides/automation/'], ['Vorlagen', 'guides/templates/']],
    };
    for (const [query, route] of queries[code]) {
      await search.fill('');
      await search.pressSequentially(query,{delay:100});
      await page.waitForFunction(({query,expected})=> {
        const input=document.querySelector('.hextra-search-input');
        const first=document.querySelector('.hextra-search-results a');
        return input.value===query && first && new URL(first.href).pathname===expected;
      },{query,expected:`/${lang}docs/${route}`},{timeout:10000});
      const results=await page.locator('.hextra-search-results a').evaluateAll(a=>a.map(x=>new URL(x.href).pathname));
      assert(results.every(p=>lang ? p.startsWith('/'+lang) : !/^\/(fr|ja|es|de)\//.test(p)), 'task search crossed languages');
      console.log(`PASS: ${code} task search ${query} → ${results[0]}`);
      await page.keyboard.press('Escape');
    }
    for (const route of ['first-login','create-vm','backup-restore','maintenance','configuration-backup','troubleshooting','vm-operations','storage-networks','vm-transfer','hosts-pools','permissions','sign-in-otp','templates','guest-tools','concepts','configuration','automation']) {
      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${route}/`,{waitUntil:'networkidle'});
      assert.equal(await page.locator('main h1').count(),1,'tutorial heading missing');
      assert.equal(await page.locator('.translation-draft-notice').count(), 0, 'reviewed chapter must not show a draft notice');
      if (route === 'vm-operations') {
        const oldAnchors = {
          en: ['3-take-and-check-a-stopped-snapshot','4-revert-only-the-test-vm'],
          fr: ['3-créer-et-vérifier-un-snapshot-à-froid','4-restaurer-uniquement-la-vm-de-test'],
          ja: ['3-停止中のスナップショットを作成する','4-テスト-vm-をスナップショットに戻す'],
          es: ['3-take-and-check-a-stopped-snapshot','4-revert-only-the-test-vm'],
          de: ['3-take-and-check-a-stopped-snapshot','4-revert-only-the-test-vm'],
        };
        for (const id of oldAnchors[code]) {
          assert(await page.evaluate(id=>!!document.getElementById(id)?.closest('h2'),id),'old snapshot heading anchor missing');
        }
      }

      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'tutorial overflow');
      await page.screenshot({path:`browser-evidence/${route}-${code}.png`,fullPage:true});
    }
  }
  await page.goto('http://127.0.0.1:8766/',{waitUntil:'networkidle'});
  assert(await page.locator('html').evaluate(el=>el.classList.contains('dark')),'system dark theme');
  await page.locator('.hextra-theme-toggle:visible').first().click();
  await page.locator('button[data-item="light"]:visible').first().click();
  await page.locator('.hextra-font-size-inc').first().click();
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark')),false,'saved light theme');
  assert.equal(await page.locator('html').getAttribute('data-font-scale'),'l','saved font size');
  await page.locator('.hextra-font-size-reset').first().click();
  const mappings=JSON.parse(fs.readFileSync('site/assets/legacy-home.json','utf8'));
  for (const [lang,entries] of Object.entries(mappings)) {
    const prefix=lang==='en'?'':lang+'/';
    for(const entry of entries) {
      await page.goto(`http://127.0.0.1:8766/${prefix}#${encodeURIComponent(entry.old)}`,{waitUntil:'networkidle'});
      await page.waitForURL(`**/${prefix}docs/start/#${entry.target}`);
    }
  }
  await page.goto('http://127.0.0.1:8766/features.html#iso-storage',{waitUntil:'networkidle'});
  await page.waitForURL('**/docs/features/#iso-storage');
  await page.setViewportSize({width:390,height:844});
  for(const lang of ['','fr/','ja/','es/','de/']) {
    await page.goto(`http://127.0.0.1:8766/${lang}`,{waitUntil:'networkidle'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile viewport overflow');
    await page.locator('.hextra-hamburger-menu').click();
    assert.equal(await page.locator('.hextra-hamburger-menu').getAttribute('aria-expanded'),'true');
    await page.locator('.hextra-hamburger-menu').click();
    await page.screenshot({path:`browser-evidence/mobile-${lang.replace('/','')||'en'}.png`,fullPage:true});
    for (const route of ['create-vm','backup-restore','maintenance','configuration-backup','troubleshooting','vm-operations','storage-networks','vm-transfer','hosts-pools','permissions','sign-in-otp','templates','guest-tools','concepts','configuration','automation']) {
      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${route}/`,{waitUntil:'networkidle'});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile tutorial overflow');
      await page.screenshot({path:`browser-evidence/mobile-${route}-${lang.replace('/','')||'en'}.png`,fullPage:true});
    }
  }
  // A long wrapped section heading must stay below the fixed navbar after
  // following a fragment link from the beginner guide.
  for (const lang of ['', 'fr/', 'ja/', 'es/', 'de/']) {
    for (const width of [390, 320]) {
      await page.setViewportSize({width,height:844});
      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/create-vm/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/storage-networks/#nfs-iso-library"]`).first().click();
      await page.waitForURL(`**/${lang}docs/guides/storage-networks/#nfs-iso-library`);
      await page.waitForFunction(() => {
        const anchor=document.getElementById('nfs-iso-library');
        const heading=anchor?.closest('h2');
        const nav=document.querySelector('nav.hextra-max-navbar-width');
        return heading && heading.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom - 1;
      });
      console.log(`PASS: ${lang || 'en'} ISO fragment heading visible at ${width}px`);

      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/backup-restore/#backup-schedules"]`).first().click();
      await page.waitForURL(`**/${lang}docs/guides/backup-restore/#backup-schedules`);
      await page.waitForFunction(() => {
        const heading=document.getElementById('backup-schedules')?.closest('h2');
        const nav=document.querySelector('nav.hextra-max-navbar-width');
        return heading && heading.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom - 1;
      });
      console.log(`PASS: ${lang || 'en'} backup schedule fragment visible at ${width}px`);

      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/troubleshooting/#backup-failures"]`).first().click();
      await page.waitForURL(`**/${lang}docs/guides/troubleshooting/#backup-failures`);
      await page.waitForFunction(() => {
        const heading=document.getElementById('backup-failures')?.closest('h2');
        const nav=document.querySelector('nav.hextra-max-navbar-width');
        return heading && heading.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom - 1;
      });
      console.log(`PASS: ${lang || 'en'} backup failure fragment visible at ${width}px`);
      // Both new diagnostic tables must fit: a long slash-separated label
      // previously pushed the French stage table outside the mobile reading area.
      const diagnosisTables = await page.evaluate(() => {
        return [...document.querySelectorAll('main table.xoa-backup-diagnosis')]
          .map(table => table.scrollWidth <= table.clientWidth + 1);
      });
      assert.equal(diagnosisTables.length, 2, 'diagnosis tables missing');
      assert(diagnosisTables.every(Boolean), 'diagnosis table requires horizontal scrolling');
      console.log(`PASS: ${lang || 'en'} backup diagnosis tables fit at ${width}px`);

      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/vm-operations/#stopped-snapshot"]`).first().click();
      for (const anchor of ['stopped-snapshot','snapshot-revert','snapshot-cleanup']) {
        if (anchor !== 'stopped-snapshot') {
          await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/vm-operations/#${anchor}`,{waitUntil:'networkidle'});
        }
        await page.waitForFunction(anchor => {
          const heading=document.getElementById(anchor)?.closest('h2,h3');
          const nav=document.querySelector('nav.hextra-max-navbar-width');
          return heading && heading.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom - 1;
        },anchor);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'snapshot pilot overflow');
        await page.screenshot({path:`browser-evidence/${anchor}-${lang.replace('/','')||'en'}-${width}.png`});
        const legacyAligned = await page.evaluate(anchor => {
          const heading=document.getElementById(anchor).closest('h2,h3');
          return [...heading.querySelectorAll('span[id]')].every(span =>
            Math.abs(span.getBoundingClientRect().top-heading.getBoundingClientRect().top)<1);
        },anchor);
        assert(legacyAligned,'snapshot legacy anchor must remain at heading top');
      }
      console.log(`PASS: ${lang || 'en'} snapshot create/revert/cleanup fragments at ${width}px`);
      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/vm-operations/#vm-console"]`).first().click();
      await page.waitForURL(`**/${lang}docs/guides/vm-operations/#vm-console`);
      await page.waitForFunction(() => {
        const heading=document.getElementById('vm-console')?.closest('h2');
        const nav=document.querySelector('nav.hextra-max-navbar-width');
        return heading && heading.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom - 1;
      });
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'console fragment overflow');
      await page.screenshot({path:`browser-evidence/console-${lang.replace('/','')||'en'}-${width}.png`});
      console.log(`PASS: ${lang || 'en'} console fragment at ${width}px`);

      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/create-vm/`,{waitUntil:'networkidle'});
      await page.locator(`main a[href="/${lang}docs/guides/templates/#deploy-template"]`).first().click();
      await page.waitForURL(`**/${lang}docs/guides/templates/#deploy-template`);
      await page.waitForFunction(() => {
        const heading=document.getElementById('deploy-template')?.closest('h2');
        return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      });
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'template fragment overflow');
      await page.screenshot({path:`browser-evidence/template-deploy-${lang.replace('/','')||'en'}-${width}.png`});
      console.log(`PASS: ${lang || 'en'} template deployment fragment at ${width}px`);

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/backup-restore/#delta-backups"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/backup-restore/#delta-backups`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('delta-backups')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'delta backup fragment overflow');
        await page.screenshot({path:`browser-evidence/delta-backup-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} delta backup fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/backup-restore/#file-restore"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/backup-restore/#file-restore`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('file-restore')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'file restore fragment overflow');
        await page.screenshot({path:`browser-evidence/file-restore-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} file restore fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/backup-restore/#dr-replica"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/backup-restore/#dr-replica`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('dr-replica')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'DR replica fragment overflow');
        await page.screenshot({path:`browser-evidence/dr-replica-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} DR replica fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/configuration-backup/#pool-metadata"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/configuration-backup/#pool-metadata`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('pool-metadata')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'pool metadata fragment overflow');
        await page.screenshot({path:`browser-evidence/pool-metadata-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} pool metadata fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/hosts-pools/#host-maintenance-mode"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/hosts-pools/#host-maintenance-mode`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('host-maintenance-mode')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'host maintenance fragment overflow');
        await page.screenshot({path:`browser-evidence/host-maintenance-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} host maintenance fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/hosts-pools/#pool-join"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/hosts-pools/#pool-join`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('pool-join')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'pool join fragment overflow');
        await page.screenshot({path:`browser-evidence/pool-join-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} pool join fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/permissions/#resource-set-delegation"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/permissions/#resource-set-delegation`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('resource-set-delegation')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'resource-set fragment overflow');
        await page.screenshot({path:`browser-evidence/resource-set-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} resource-set fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/backup-restore/#smb-remote"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/backup-restore/#smb-remote`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('smb-remote')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'SMB remote fragment overflow');
        await page.screenshot({path:`browser-evidence/smb-remote-${entry ? 'troubleshooting' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} SMB remote fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'storage-networks/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/troubleshooting/#network-connectivity"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/troubleshooting/#network-connectivity`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('network-connectivity')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'network connectivity fragment overflow');
        await page.screenshot({path:`browser-evidence/network-connectivity-${entry ? 'storage' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} network connectivity fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'storage-networks/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/storage-networks/#host-vlan-network"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/storage-networks/#host-vlan-network`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('host-vlan-network')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'VLAN network fragment overflow');
        await page.screenshot({path:`browser-evidence/vlan-network-${entry ? 'interface' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} VLAN network fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'create-vm/']) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/storage-networks/#nfs-vm-storage"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/storage-networks/#nfs-vm-storage`);
        await page.waitForFunction(() => {
          const heading=document.getElementById('nfs-vm-storage')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        });
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'NFS storage fragment overflow');
        await page.screenshot({path:`browser-evidence/nfs-storage-${entry ? 'beginner' : 'manual'}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} NFS storage fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const [entry,anchor] of [['create-vm','install-linux-agent'],['vm-operations','guest-tools-status']]) {
        await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}/`,{waitUntil:'networkidle'});
        await page.locator(`main a[href="/${lang}docs/guides/guest-tools/#${anchor}"]`).first().click();
        await page.waitForURL(`**/${lang}docs/guides/guest-tools/#${anchor}`);
        await page.waitForFunction(anchor => {
          const heading=document.getElementById(anchor)?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        },anchor);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'guest tools fragment overflow');
        await page.screenshot({path:`browser-evidence/guest-tools-${anchor}-${lang.replace('/','')||'en'}-${width}.png`});
        console.log(`PASS: ${lang || 'en'} guest tools ${anchor} fragment at ${width}px`);
      }



    }
  }
  await context.close();
  const nojs=await browser.newContext({javaScriptEnabled:false});
  const fallback=await nojs.newPage();
  await fallback.goto('http://127.0.0.1:8766/#download');
  assert(await fallback.locator('#download a').isVisible(),'no-JS old bookmark fallback');
  await fallback.locator('#download a').click();
  assert(fallback.url().endsWith('/docs/start/#start-download'));
  for (const lang of ['','fr/','ja/','es/','de/']) {
    await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/`);
    for (const route of ['vm-operations','storage-networks','vm-transfer','hosts-pools','permissions','sign-in-otp','templates','guest-tools','concepts','configuration','automation']) {
      await fallback.locator(`main a[href="/${lang}docs/guides/${route}/"]`).first().click();
      assert(await fallback.locator('main h1').isVisible(),'no-JS daily guide');
      await fallback.goBack();
    }
    for (const width of [390, 320]) {
      await fallback.setViewportSize({width,height:844});
      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/create-vm/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/storage-networks/#nfs-iso-library"]`).first().click();
      assert(await fallback.evaluate(() => {
        const heading=document.getElementById('nfs-iso-library').closest('h2');
        return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      }),'no-JS fragment heading hidden under navbar');

      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/#backup-schedules"]`).first().click();
      assert(await fallback.evaluate(() => {
        const heading=document.getElementById('backup-schedules').closest('h2');
        return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      }),'no-JS backup schedule fragment hidden under navbar');

      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/troubleshooting/#backup-failures"]`).first().click();
      assert(await fallback.evaluate(() => {
        const heading=document.getElementById('backup-failures').closest('h2');
        return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      }),'no-JS backup failure fragment hidden under navbar');

      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/vm-operations/#stopped-snapshot"]`).first().click();
      for (const anchor of ['stopped-snapshot','snapshot-revert','snapshot-cleanup']) {
        if (anchor !== 'stopped-snapshot') {
          await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/vm-operations/#${anchor}`);
        }
        assert(await fallback.evaluate(anchor => {
          const heading=document.getElementById(anchor)?.closest('h2,h3');
          return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        },anchor),'no-JS snapshot fragment hidden under navbar');
      }
      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/vm-operations/#vm-console"]`).first().click();
      assert(await fallback.evaluate(() => {
        const heading=document.getElementById('vm-console').closest('h2');
        return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      }),'no-JS console fragment hidden under navbar');

      await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/create-vm/`);
      await fallback.locator(`main a[href="/${lang}docs/guides/templates/#deploy-template"]`).first().click();
      assert(await fallback.evaluate(() => {
        const heading=document.getElementById('deploy-template').closest('h2');
        return heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
      }),'no-JS template fragment hidden under navbar');

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/#delta-backups"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('delta-backups')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS delta backup fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS delta backup fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/#file-restore"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('file-restore')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS file restore fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS file restore fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/#dr-replica"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('dr-replica')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS DR replica fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS DR replica fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/configuration-backup/#pool-metadata"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('pool-metadata')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS pool metadata fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS pool metadata fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/hosts-pools/#host-maintenance-mode"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('host-maintenance-mode')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS host maintenance fragment hidden under navbar');
        assert.equal(await fallback.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no-JS host maintenance overflow');
        console.log(`PASS: ${lang || 'en'} no-JS host maintenance fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/hosts-pools/#pool-join"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('pool-join')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS pool join fragment hidden under navbar');
        assert.equal(await fallback.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no-JS pool join overflow');
        console.log(`PASS: ${lang || 'en'} no-JS pool join fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/permissions/#resource-set-delegation"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('resource-set-delegation')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS resource-set fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS resource-set fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'troubleshooting/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/#smb-remote"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('smb-remote')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS SMB remote fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS SMB remote fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'storage-networks/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/troubleshooting/#network-connectivity"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('network-connectivity')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS network connectivity fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS network connectivity fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'storage-networks/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/storage-networks/#host-vlan-network"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('host-vlan-network')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS VLAN network fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS VLAN network fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const entry of ['', 'create-vm/']) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}`);
        await fallback.locator(`main a[href="/${lang}docs/guides/storage-networks/#nfs-vm-storage"]`).first().click();
        assert(await fallback.evaluate(() => {
          const heading=document.getElementById('nfs-vm-storage')?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        }),'no-JS NFS storage fragment hidden under navbar');
        console.log(`PASS: ${lang || 'en'} no-JS NFS storage fragment from ${entry || 'manual'} at ${width}px`);
      }

      for (const [entry,anchor] of [['create-vm','install-linux-agent'],['vm-operations','guest-tools-status']]) {
        await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/${entry}/`);
        await fallback.locator(`main a[href="/${lang}docs/guides/guest-tools/#${anchor}"]`).first().click();
        assert(await fallback.evaluate(anchor => {
          const heading=document.getElementById(anchor)?.closest('h2');
          return heading && heading.getBoundingClientRect().top >= document.querySelector('nav.hextra-max-navbar-width').getBoundingClientRect().bottom - 1;
        },anchor),'no-JS guest tools fragment hidden under navbar');
      }



    }
    await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/maintenance/`);
    await fallback.locator(`main a[href="/${lang}docs/guides/configuration-backup/"]`).first().click();
    assert(await fallback.locator('main h1').isVisible(),'no-JS configuration guide');
    await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/first-login/`);
    assert(await fallback.locator(`main a[href="/${lang}docs/guides/create-vm/"]`).first().isVisible(),'no-JS next tutorial link');
    await fallback.goto(`http://127.0.0.1:8766/${lang}docs/guides/create-vm/`);
    await fallback.locator(`main a[href="/${lang}docs/guides/backup-restore/"]`).first().click();
    assert(await fallback.locator('main h1').isVisible(),'no-JS backup tutorial');
  }
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS: languages/ranked task search, tutorials, images/SVG, theme/font persistence, 39 old homepage bookmarks, alias fragment, mobile menus and no-JS fallback');
})().catch(e=>{console.error(e);process.exit(1)});
