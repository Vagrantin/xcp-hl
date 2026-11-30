# Guide screenshots

Referenced by `content/*/docs/guides/*.md` and `content/*/docs/start/_index.md`
through the `screenshot` shortcode. One English image serves every language;
each page passes its own alt text.

All images are live captures from the documentation lab by the Jenkins
`docs/screenshots` runner, reduced to 1600 px wide (1x) with a 256-colour
palette. Lab addresses and the sign-in login are replaced by the runner with
documentation values; UUIDs and the lab VM note are masked with black bars.

| File | Shows | Source |
|---|---|---|
| `xolite-deploy-xoa.png` | XO Lite, Deploy XOA form with XOA HomeLab Edition selected | build 110, `launch-appliance-choice.yaml`, `launch-01-appliance-choice` |
| `settings-servers.png` | Settings, Servers: add form and connected host | build 114, `docs-guides-ui.yaml`, `guide-settings-servers` |
| `user-settings.png` | User page: password, language, OTP | build 114, `guide-user-settings` |
| `about.png` | About page, cropped to the version lines | build 114, `guide-about` |
| `iso-library.png` | ISO library SR, Disks tab | build 114, `guide-iso-library` |
| `new-vm.png` | New VM form | build 114, `guide-new-vm` |
| `vm-console.png` | VM Console tab | build 114, `guide-vm-console` |
| `vm-general.png` | VM General tab and power buttons | build 114, `guide-vm-general` |
| `vm-disks.png` | VM Disks tab | build 114, `guide-vm-disks` |
| `pool-general.png` | Pool General tab | build 114, `guide-pool-general` |
| `backup-new.png` | Backup, New job form | build 114, `guide-backup-new` |
| `settings-acls.png` | Settings, ACLs form | build 114, `guide-settings-acls` |
| `settings-config.png` | Settings, XO config import and export | build 114, `guide-settings-config` |
| `import-vm.png` | Import page | build 114, `guide-import-vm` |
| `xoa-hl-updates.png` | Settings, XOA-HL Updates | build 114, `guide-xoa-hl-updates` |

Build 114 ran `docs-guides-ui.yaml` from PR #437 (request SHA-256
`db728b98e61ea08d11adce2fdc88563f2d38ee4f52dbb052a36505bac1de02f7`) against the
docs lab: XOA-HL `5.113.2_e281c536-54.g1e04781` (image
`xoa-image-20261112-1e04781`) on host release `v8.3-ce57`. Build 110 ran
`launch-appliance-choice.yaml` from PR #435 against the same lab.

Not used: `guide-home-vms` (shows the internal lab VM note) and
`guide-settings-users` (shows the internal capture account).

Review status: pending maintainer approval. Screenshots illustrate the UI;
they are not evidence that a procedure passed.
