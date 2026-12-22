---
title: ISO uploads in builds
weight: 6
translationKey: iso-uploads
---

Every tool that builds for XCP-hl uploads its installation ISOs to the host's
built-in **XCP-HL ISO library**, not to `Local storage`. Only a host without
that SR falls back to the SR that holds the VM disks.
{class="lead"}

## The ISO library {#iso-library}

| Property | Value |
|---|---|
| SR name | `XCP-HL ISO library`, spelled exactly like this: XAPI compares SR names case-sensitively |
| Type | `iso`, content type `iso`, `legacy_mode=true` |
| Directory | `/var/opt/xen/xcp-hl-iso`, on its own 20 GB ext4 partition labelled `xcphl-iso` |
| Marker | `other-config:xcp-hl-managed=iso-store` |
| Created by | The installer and the first-boot unit `xcp-hl-iso-store.service`, in ISO releases from ce30 on |

A host has no library when it was installed on a disk smaller than 100 GB,
installed from stock XCP-ng, or already had a user ISO SR at first boot. See
[ISO storage](/docs/features#iso-storage).

## The rule {#rule}

Before Packer starts, the build looks up the upload SR on the target host:

| On the target host | What the build does |
|---|---|
| The library exists, is attached and has room for the ISO | Uploads the ISO there |
| No SR has that name | Uploads to the VM disk SR (`sr_name`, usually `Local storage`) and logs a warning |
| The library has less free space than the ISO | Stops, and prints the free space, the ISO size and how to free space |
| The library is not attached (PBD unplugged), or two SRs have its name | Stops, and says how to fix it |

A full or unplugged library is never a reason to fall back. It is a host to
fix, and a silent fallback would put the ISOs back on `Local storage`.

Free space is the SR's `physical_size` minus its `physical_utilisation`, read
after an `SR.scan`. The ISO size comes from a `HEAD` request on the ISO URL,
or from the local file. When either value is unknown, the check is skipped
with a warning. The library holds 20 GB in all, so remove the ISOs you no
longer need:

```bash
xe vdi-list sr-name-label="XCP-HL ISO library" params=uuid,name-label,virtual-size
xe vdi-destroy uuid=<uuid>
```

If the library's partition is not mounted, XAPI still shows the SR as
attached and reports the size of the dom0 root filesystem, so an upload lands
on the root disk. [ISO storage](/docs/features#iso-storage) names a PBD replug
without a reboot as one cause; on `xcp-hl-release-0.0.5-5` a plain
`xe pbd-unplug` and `xe pbd-plug` kept the partition mounted (2026-12-22).
When in doubt, run `mountpoint /var/opt/xen/xcp-hl-iso` before a build.

## Packer: set `sr_iso_name` {#packer}

With the
[`ddelnano/xenserver`](https://github.com/ddelnano/packer-plugin-xenserver)
plugin, `sr_name` holds the VM disks and `sr_iso_name` receives every disk the
plugin uploads: the ISO, a `cd_files` CD and a `floppy_files` floppy. Set both,
with the name the build resolved:

```json
"sr_name": "Local storage",
"sr_iso_name": "XCP-HL ISO library",
```

An empty `sr_iso_name` does not mean `sr_name`: plugin v0.11.4 then uploads to
the pool's default SR. Always write the resolved name.

The plugin finds a disk to reuse (`iso_name`) by its label on every SR, so a
disk already in the library is found like one on `Local storage`.

On 2026-12-22, on an XCP-hl host with `xcp-hl-release-0.0.5-5`, a real Packer
run with plugin v0.11.4 put the ISO and a `floppy_files` floppy in the library
(same sha256) and only the VM disk on `Local storage`. With the library
renamed, the same run put all three on `Local storage`. The `temp=temp` marker
and a renamed label survive an `SR.scan`.

## Tools that follow the rule {#tools}

| Tool | Setting |
|---|---|
| `xoa-vm-agent` in [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration), which builds the published XOA-HL image. From xoa-vm-agent 0.3.9.6 ([xcp-orchestrator-v0.3.9.6](https://github.com/Vagrantin/buildorchestration/releases/tag/xcp-orchestrator-v0.3.9.6), [buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52)) | `SR_ISO_NAME` in its build.config (default `XCP-HL ISO library`; `""` sends ISOs to `SR_NAME`) |

A new tool that uploads ISOs to an XCP-hl host follows the same rule and
documents its setting here.
