---
title: "Host command reference for XO Lite users"
linkTitle: "Host commands"
description: "Copy-ready xe commands for the host console: find UUIDs, add ISO files, manage and delete VMs and disks safely, and check the host and its network."
weight: 93
translationKey: xoa-manual-host-commands
translationStatus: source
sourceRevision: sha256:706498862a63c24c31543f1f8567e020e8d7b69079b008a35e6f5c339a24f017
glossaryTerms: ["host", "sr", "vm", "snapshot", "xo-lite"]
---

Without XOA-HL, some tasks have no screen in XO Lite yet: adding ISO files, inserting a CD into an existing VM, changing CPU or memory, adding a disk or reverting a snapshot. This page gives the commands for these tasks. You type them in the host console, as the `root` user.

{{< callout type="info" >}}
**Applies to** XCP-hl hosts based on XCP-ng 8.3, with XO Lite CE `0.21.0-40` and `xcp-hl-release` `0.0.5` (the packages shipped in ISO releases `v8.3-ce56` and `v8.3-ce57`). The command syntax was checked with `xe help` and read-only list commands on a lab host running XCP-ng 8.3.0 on 2026-12-17. The commands that change something were not run for this page, except the delete commands, which were run on a throwaway VM on 2026-12-20. Practise on a test VM first.
{{< /callout >}}

## Before you begin {#before-you-begin}

- **Open the console.** In XO Lite, select the host, then open the **Console** tab. If you can reach the host with SSH as `root`, an SSH client is easier: you can paste commands.
- **Replace the placeholders.** Replace `<vm-uuid>`, `<sr-uuid>` and the other values in angle brackets with your own values. Do not type the angle brackets.
- **Always name the VM.** Give every VM command `uuid=<vm-uuid>`. The `xe help` text says that a VM command with no selector is applied to all VMs.
- **One command at a time.** Read the result before you type the next command. Most commands print nothing, or only a UUID, when they succeed.

## Use XO Lite where it can do the job {#xo-lite-first}

XO Lite shows what it changes and is harder to get wrong. Use a command only when the screen does not exist.

| Task | In XO Lite `0.21.0` | Command on this page |
| --- | --- | --- |
| Start, shut down or restart a VM | VM page, **Change state** menu | [Start, stop and restart](#vm-power) |
| Take a snapshot | VM page, **More actions** menu, **Snapshot** | [Snapshots](#vm-snapshots) |
| Create a VM from an ISO | Pool page, **New VM**, field **ISO/DVD** | Not covered |
| Insert or eject a CD in an existing VM | No screen (the VM **Storage** tab is not available yet) | [Insert or eject an ISO](#vm-cd) |
| Change vCPUs or memory | No screen (the VM **System** tab only shows the values) | [Change vCPUs and memory](#vm-resources) |
| Add a disk, revert a snapshot, add ISO files | No screen | This page |
| Check host memory and networks | Host **Dashboard** and **Network** tabs | [Host and network](#host-network) |
| Delete a VM | **VMs** list: select the VM, then **Delete**. The disks stay on the SR ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)) | [Delete VMs and disks](#delete) |

## Find UUIDs {#find-uuids}

Most commands need the UUID of an object. List the objects with `params=` to choose the columns you see:

```bash
xe vm-list is-control-domain=false params=uuid,name-label,power-state
xe sr-list params=uuid,name-label,type,content-type
xe host-list params=uuid,name-label,address
xe network-list params=uuid,name-label,bridge
```

`--minimal` prints only the values, separated by commas, with no labels. Use it with a single column. You can keep the result in a shell variable, so you do not have to type a long UUID:

```bash
xe vm-list name-label="My test VM" params=uuid --minimal
VM=$(xe vm-list name-label="My test VM" params=uuid --minimal)
echo "$VM"
```

The name must match exactly, including capital letters. If `echo` shows two UUIDs separated by a comma, two VMs have the same name: copy the right UUID from `xe vm-list` instead. After this, you can write `uuid=$VM` in place of `uuid=<vm-uuid>`. The variable is lost when you close the console.

`xe vm-list` does not show snapshots or templates. `is-control-domain=false` hides the host's own control domain.

## Add ISO files {#iso-library}

An ISO library is an SR (storage repository) that holds installation images. VMs read the ISO from it as a CD.

### Find the ISO library {#find-iso-library}

```bash
xe sr-list content-type=iso params=uuid,name-label,type
xe sr-list other-config:xcp-hl-managed=iso-store params=uuid --minimal
df -h /var/opt/xen/xcp-hl-iso
```

A host installed from an XCP-hl ISO on a disk of 100 GB or more has a built-in library named **XCP-HL ISO library**. It is a 20 GB partition mounted at `/var/opt/xen/xcp-hl-iso`. The second command prints its UUID. If it prints nothing, this host has no built-in library: see [No built-in library](#no-iso-library).

**XCP-ng Tools** holds the guest tools. **DVD drives** is the host's physical drive. Do not put your files in either of them.

### Copy an ISO into the built-in library {#copy-iso}

Choose one way to copy the file:

- **From another computer**, with SSH access to the host. Run this on the other computer (Linux, macOS, or Windows 10 and later in a terminal):

  ```bash
  scp ./debian-13.2.0-amd64-netinst.iso root@<host-ip>:/var/opt/xen/xcp-hl-iso/
  ```

- **From the internet**, if the host can reach it. Run this on the host, with the download address from the vendor's site:

  ```bash
  cd /var/opt/xen/xcp-hl-iso
  curl -fLO https://<vendor-site>/<file>.iso
  ```

Then, on the host:

1. Compare the checksum with the one published by the vendor:

   ```bash
   sha256sum /var/opt/xen/xcp-hl-iso/<file>.iso
   ```

2. Rescan the library so that XCP-ng sees the new file:

   ```bash
   xe sr-scan uuid=<iso-sr-uuid>
   ```

3. List the ISO files that VMs can use:

   ```bash
   xe cd-list
   ```

**Check:** the file name appears in `xe cd-list` and in the **ISO/DVD** field of the **New VM** form in XO Lite.

Copy files only into the library folder. Never copy an ISO to `/root`, `/tmp` or another folder on the host's system disk: it is small, and a full system disk can stop the host from working.

To delete an ISO, first check that no VM uses it with `xe vbd-list type=CD empty=false params=vm-name-label,vdi-name-label`. Then delete the file and rescan:

```bash
rm /var/opt/xen/xcp-hl-iso/<file>.iso
xe sr-scan uuid=<iso-sr-uuid>
```

### No built-in library {#no-iso-library}

The host's system partition is only about 18 GB, and the host needs that space for its logs and updates. Do not fill it with ISO files. Choose a place for the library, in this order:

1. **An NFS or SMB share** on a NAS or another server. The ISO files stay off the host.
2. **A spare disk** in the host, used only for ISO files.
3. **A folder on the system disk**, only as a last resort, for one small ISO at a time. Delete the ISO after the installation.

**NFS share.** Replace the server and the export path:

```bash
xe sr-create host-uuid=<host-uuid> name-label="NFS ISO library" type=iso content-type=iso shared=true device-config:location=<nfs-server>:/<export-path>
```

**SMB share.** The password is visible on the screen, stays in the shell history and is stored in the SR settings. Use an account that can only read this share:

```bash
xe sr-create host-uuid=<host-uuid> name-label="SMB ISO library" type=iso content-type=iso shared=true device-config:location=//<server>/<share> device-config:type=cifs device-config:username=<user> device-config:cifspassword=<password>
```

The two share commands use the same settings that Xen Orchestra sends when it creates an NFS or SMB ISO library. They were not run on a lab host for this page. Copy the ISO files to the share from your computer, then run `xe sr-scan` on the new SR.

**Spare disk.** `mkfs.ext4` erases the whole disk. Use a disk only if `lsblk` shows no partition, no `FSTYPE` and no `MOUNTPOINT` for it, and if XO Lite does not show it as storage. In these commands, `/dev/sdb` is an example: replace it with your disk.

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,MOUNTPOINT
mkfs.ext4 -L isolib /dev/sdb
mkdir -p /var/opt/xen/isolib
echo 'LABEL=isolib /var/opt/xen/isolib ext4 defaults,nofail 0 2' >> /etc/fstab
mount /var/opt/xen/isolib
df -h /var/opt/xen/isolib
```

Then create the library on that folder. For a folder on the system disk, use the same command with a folder such as `/var/opt/xen/iso-small`, after `mkdir -p` on it:

```bash
xe sr-create host-uuid=<host-uuid> name-label="Local ISO library" type=iso content-type=iso shared=false device-config:location=/var/opt/xen/isolib device-config:legacy_mode=true
```

The command prints the new SR's UUID. Copy ISO files into the folder as in [Copy an ISO](#copy-iso), with your folder in place of `/var/opt/xen/xcp-hl-iso`. After the next host restart, check with `df -h /var/opt/xen/isolib` that the disk is mounted again.

## Manage VMs {#vm-commands}

### Start, stop and restart {#vm-power}

```bash
xe vm-start uuid=<vm-uuid>
xe vm-shutdown uuid=<vm-uuid>
xe vm-reboot uuid=<vm-uuid>
xe vm-list uuid=<vm-uuid> params=name-label,power-state
```

`vm-shutdown` and `vm-reboot` ask the guest operating system to shut down cleanly. If the guest does not respond, they do not finish. Only then, force the operation:

```bash
xe vm-shutdown uuid=<vm-uuid> --force
xe vm-reboot uuid=<vm-uuid> --force
```

A forced stop is like pulling the power cable: data that the guest has not saved is lost.

### Insert or eject an ISO {#vm-cd}

```bash
xe cd-list
xe vm-cd-list uuid=<vm-uuid>
xe vm-cd-insert uuid=<vm-uuid> cd-name="<file>.iso"
xe vm-cd-eject uuid=<vm-uuid>
```

`cd-name` is the file name exactly as `xe cd-list` shows it. `vm-cd-insert` needs exactly one empty CD drive in the VM, and `vm-cd-eject` exactly one CD drive.

If the VM has no CD drive, stop the VM, list its free device numbers, then add a drive with the ISO in it. Use a free number from the list in place of `3`:

```bash
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
xe vm-cd-add uuid=<vm-uuid> cd-name="<file>.iso" device=3
```

### Change vCPUs and memory {#vm-resources}

Stop the VM first: these values can only be changed on a stopped (halted) VM. Check the current values:

```bash
xe vm-list uuid=<vm-uuid> params=power-state,VCPUs-max,VCPUs-at-startup,memory-static-max,memory-dynamic-max
```

**vCPUs.** To give the VM 4 vCPUs, set the maximum first, then the number at startup:

```bash
xe vm-param-set uuid=<vm-uuid> VCPUs-max=4
xe vm-param-set uuid=<vm-uuid> VCPUs-at-startup=4
```

To lower the number, run the two commands in the opposite order: the number at startup cannot be higher than the maximum.

**Memory.** Check the host's free memory (the result is in bytes), then give the VM a fixed amount, here 4 GiB:

```bash
xe host-compute-free-memory
xe vm-memory-limits-set uuid=<vm-uuid> static-min=4GiB dynamic-min=4GiB dynamic-max=4GiB static-max=4GiB
```

**Check:** run the `xe vm-list` command above again, then start the VM. If it does not start because the host lacks memory, set a smaller value.

### Add a disk {#vm-add-disk}

Stop the VM. Find an SR for VM disks (`content-type` is `user`) and a free device number:

```bash
xe sr-list content-type=user params=uuid,name-label,physical-size,physical-utilisation
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
```

Create a 20 GiB disk, then attach it to the VM. The first command prints the new disk's UUID. Replace `1` with a free device number:

```bash
xe vdi-create sr-uuid=<sr-uuid> name-label="<vm-name> data" virtual-size=20GiB type=user
xe vbd-create vm-uuid=<vm-uuid> vdi-uuid=<vdi-uuid> device=1 bootable=false mode=RW type=Disk
```

Note that `vbd-create` names the VM with `vm-uuid=`, not `uuid=`. Start the VM. The new disk is empty: partition and format it inside the guest operating system.

### Snapshots {#vm-snapshots}

```bash
xe vm-snapshot uuid=<vm-uuid> new-name-label="before-update"
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label,snapshot-time
```

To go back to a snapshot, shut the VM down, revert, then start it. Everything written after the snapshot is lost:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe snapshot-revert snapshot-uuid=<snapshot-uuid>
xe vm-start uuid=<vm-uuid>
```

To delete a snapshot and its disks:

```bash
xe snapshot-uninstall snapshot-uuid=<snapshot-uuid>
```

A snapshot is stored on the same SR as the VM. It is not a backup: if the SR is lost, the snapshot is lost too.

## Delete VMs and disks {#delete}

{{< callout type="warning" >}}
**A delete cannot be undone.** There is no recycle bin, and XO Lite `0.21.0` cannot export a VM to a file: its **Export** menu saves only the VM table. `vdi-destroy` asks no question, and it deletes a disk even while it is attached to a stopped VM. Follow every rule below. The commands in this section were run on a throwaway VM on 2026-12-20.
{{< /callout >}}

### Safety rules {#delete-safety}

1. **Save what you need first.** Copy important files out of the guest. If the SR has room, keep a full copy: in XO Lite, select the VM in the **VMs** list, then **Copy**. A snapshot does not protect you: `vm-uninstall` deletes the VM's snapshots too.
2. **Look before you delete.** Run the list command with the exact UUID first. Check that it shows one object, with the name you expect.
3. **Always use `uuid=`.** Never delete by name, and never leave out the selector. A command with no selector acts on every object.
4. **Stop the VM first** with `xe vm-shutdown uuid=<vm-uuid>`.
5. **Check that no VM uses the disk.** `xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label` must print nothing before you run `vdi-destroy`.
6. **Leave system objects alone.** Never delete the control domain, a template, an ISO SR or a disk you cannot name. When in doubt, keep it: an unused disk only costs space.
7. **Write it down.** Copy the UUIDs and names into a note before you delete. You need them if something goes wrong.
8. **Do not add `--force`.** Without it, `vm-uninstall` shows the list of what it will destroy and waits for you to type `yes`. Read that list. Any other answer cancels.

### Delete a VM and its disks {#delete-vm}

Check the VM, its disks and its snapshots:

```bash
xe vm-list uuid=<vm-uuid> params=uuid,name-label,power-state
xe vm-disk-list uuid=<vm-uuid> vdi-params=uuid,name-label,virtual-size
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label
```

Shut it down, then uninstall it:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe vm-uninstall uuid=<vm-uuid>
```

`vm-uninstall` prints the VMs and disks it is about to destroy, then `Type 'yes' to continue`. It deletes the VM, its snapshots and the disks the VM owns. A disk is owned when its link to the VM carries an `owner` flag. VMs created from a template have it. Two kinds of disk do not, so they stay on the SR:

- a disk you added with `vdi-create` and `vbd-create` ([Add a disk](#vm-add-disk));
- the disk of a VM imported from an XVA file, such as an XOA-HL deployment.

After `vm-uninstall`, look for these disks as in the next section. Do not use `xe vm-destroy`: it deletes only the VM and keeps every disk. The **Delete** action of XO Lite `0.21.0` does the same ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)).

### Find and delete disks that no VM uses {#orphan-disks}

A disk stays behind after XO Lite **Delete**, after `vm-destroy`, after `vm-uninstall` of a VM with disks it does not own, and after a cancelled or failed XOA deployment ([#453](https://github.com/Vagrantin/xcp-hl/issues/453)). List the disks of an SR that are attached to no VM:

```bash
xe vdi-list sr-uuid=<sr-uuid> vbd-uuids= is-a-snapshot=false managed=true params=uuid,name-label,virtual-size
```

`vbd-uuids=` keeps only the disks with no link to a VM. Snapshot disks and internal copies are left out. Not every disk in this list is waste: ISO files stored on the SR, and disks kept on purpose, appear too. Check each one by its name, its size and your notes. The disk of an XOA-HL deployment is about 10 GB and is named `Packer-disk-0`.

Check the disk once more, then delete it:

```bash
xe vdi-list uuid=<vdi-uuid> params=uuid,name-label,virtual-size,vbd-uuids
xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label
xe vdi-destroy uuid=<vdi-uuid>
```

The `vbd-list` command must print nothing. `vdi-destroy` prints nothing and asks nothing when it succeeds.

## Host and network {#host-network}

```bash
xe host-list params=uuid,name-label,address
xe host-param-get uuid=<host-uuid> param-name=software-version param-key=product_version
xe host-compute-free-memory
xe host-list params=name-label,memory-total,memory-free
df -h /
```

Memory values are in bytes. Do not use `free -m` to check VM memory: on the host it shows only the control domain's own memory. `df -h /` shows the free space on the host's system partition.

Networks and physical interfaces (PIFs):

```bash
xe network-list params=uuid,name-label,bridge
xe pif-list params=device,MAC,IP,management,currently-attached
xe pif-list management=true params=device,IP,IP-configuration-mode
```

The last command shows the management interface and its address: the address you use to open XO Lite. Changing it is not covered here. A mistake can cut you off from the host.

### Restart the toolstack {#toolstack-restart}

If XO Lite and `xe` commands stop responding while the host is still on, you can restart the management services:

```bash
xe-toolstack-restart
```

Running VMs keep running. XO Lite and `xe` stop for a short time, and tasks that are running, such as a copy or an import, fail. Do not use it as a routine fix: note the problem first, then see [troubleshooting](/docs/guides/troubleshooting/).

## Host updates {#host-updates}

The host updates with `yum`, from the XCP-ng and XCP-hl repositories. Without XOA-HL there is no **Patches** tab: follow [Update the host from the command line](/docs/guides/updates/#updating-xcp-hl-the-host). The XOA-HL appliance is updated separately, with `dnf`, inside the appliance VM. Never run `dnf` commands on the host, or `yum` host commands in the appliance.

## Commands that change or delete data {#destructive}

| Command | What it does |
| --- | --- |
| `vm-shutdown --force`, `vm-reboot --force` | Stops the VM like a power cut. Unsaved data in the guest is lost. |
| `snapshot-revert` | Returns the VM to the snapshot. Everything written after it is lost. |
| `snapshot-uninstall` | Deletes the snapshot and its disks. |
| `vm-uninstall` | Deletes the VM, its snapshots and the disks it owns. |
| `vm-destroy` | Deletes the VM and leaves all its disks on the SR. |
| `vdi-destroy` | Deletes the disk and its data, with no confirmation, even when the disk is attached to a stopped VM. |
| `rm` in an ISO library folder | Deletes the ISO file. |
| `mkfs.ext4` | Erases the whole disk you name. |
| `xe-toolstack-restart` | Stops running tasks, such as imports and copies. |
| Any `xe vm-` command without `uuid=` | Can act on every VM. |

Before you delete anything, read the [safety rules](#delete-safety). This page does not cover commands that delete or forget SRs (`sr-destroy`, `sr-forget`), or that change host network settings. Do not run them without a tested recovery plan.

## Common problems {#problems}

| Problem | What to check |
| --- | --- |
| A command finds nothing, or says a UUID is invalid | List the objects again and copy the UUID. Names are case-sensitive. A snapshot UUID is not a VM UUID. |
| A new ISO is missing from `xe cd-list` | Check that the file name ends in `.iso` and that it is in the library folder. Run `xe sr-scan` again. |
| The built-in library looks empty | Run `mount /var/opt/xen/xcp-hl-iso`, then `xe sr-scan`. This can happen after the SR was disconnected and reconnected without a host restart. |
| `No space left on device` while copying | Run `df -h` on the target folder. Delete the incomplete file. Free space or use a larger library. |
| `vm-cd-insert` fails | Run `xe vm-cd-list`. Eject the current CD first, or add a drive as in [Insert or eject an ISO](#vm-cd). |
| The VM does not start after a resize | The host may lack free memory. Lower the memory with `vm-memory-limits-set`, or stop another VM. |

## Next steps {#next-steps}

- [Connect an NFS ISO library from XOA-HL](/docs/guides/storage-networks/#nfs-iso-library)
- [Manage VMs from XOA-HL](/docs/guides/vm-operations/)
- [Update the host](/docs/guides/updates/#updating-xcp-hl-the-host)
- [Troubleshooting](/docs/guides/troubleshooting/)

{{< details title="Sources" closed="true" >}}
- **Built-in ISO library**: [first-boot script that creates the ISO SR](https://github.com/Vagrantin/xcp-ng-ce-iso/blob/ef74c7dc089dbf46bbd827b690b5cdbf14c7313e/patches/host-installer-iso-sr.patch) and the [ISO storage feature description](/docs/features/#iso-storage).
- **NFS and SMB ISO settings**: [ISO SR creation in Xen Orchestra](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/sr.mjs) and the [NFS ISO address format](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/new/sr/index.js).
- **XO Lite screens**: [VM menus](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmHeader.vue) and the [VM Storage tab](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/pages/vm/%5Buuid%5D/storage.vue) in XO Lite 0.21.0.
- **Command syntax**: `xe help <command>` on XCP-ng 8.3.0.
- **Delete behaviour**: `vm-uninstall`, `vdi-destroy` and the `vbd-uuids=` filter were run on a throwaway VM on XCP-ng 8.3.0 on 2026-12-20. XO Lite 0.21.0 [VM actions bar](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmsActionsBar.vue) and [delete operation](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/libs/xen-api/operations/vm-operations.ts).
{{< /details >}}
