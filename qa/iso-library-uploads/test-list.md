# Validation list: ISO uploads go to the XCP-HL ISO library

Feature: every build tool uploads its ISOs to the host's built-in
`XCP-HL ISO library` SR. It falls back to the VM disk SR **only** when that SR
is missing, and stops with a clear error when the SR is too small, not
attached, or not unique.

- Developer page: [ISO uploads in builds](../../site/content/en/docs/components/iso-uploads.md)
- Changes: Vagrantin/buildorchestration#52 (xoa-vm-agent), Vagrantin/setupxcpvm#13 (Packer builders), Vagrantin/xcp-hl#456 (docs)
- Results: [results-2026-12-22.md](results-2026-12-22.md)
- Follow-ups: #457 (build-xoa-hl builder), #458 (token to a third-party host), #459 (unmounted library after a PBD replug), #460 (ship and verify)

## Where and how

- **Lab host:** the Dev host (XCP-HL host with the library). Follow the lab rules: Jenkins idle, free memory checked, every object named and tagged `isolib-*`, deleted the same day.
- **Both tools, same host state:** each live case runs both
  - the agent: `cargo test -p xoa-vm-agent <test> -- --ignored --nocapture` with `XAPI_URL` and `XAPI_SESSION_FILE`
  - the builders' helper: `lib/xcp_iso_sr.py`, through a driver that hands it the same open XAPI session
- **Session:** created on dom0 with the local login, kept in a mode-600 file, logged out at the end. No host password is needed for the live cases.
- **Pass rule for every lab case:** after the case, the SR, PBD and VDI lists, and the library directory, are identical to the snapshot taken before the run.

## A. Unit and static checks (no host)

| ID | Check | Pass when |
|---|---|---|
| IL-A1 | `cargo fmt --check`, `cargo clippy --workspace --all-targets -D warnings`, `cargo test -p xoa-vm-agent` | All pass |
| IL-A2 | `python3 -m unittest discover -s lib` in setupxcpvm, and `bash -n` on every builder and sample | All pass |
| IL-A3 | setupxcpvm test `test_every_builder_sets_sr_iso_name` | All 10 Packer builders source `lib/iso-sr.sh` and write `sr_iso_name` |
| IL-A4 | `site/scripts/build_docs.sh` and `check_xoa_manual.py --require-reviewed` in xcp-hl | Both pass; the new page exists in all 5 languages |
| IL-A5 | Agent template with an unresolved upload SR | `sr_iso_name` is `sr_name`, never `""` |
| IL-A6 | Unknown ISO size or SR size | The room check is skipped with a warning, not failed |

## B. Upload SR decision on a real host

| ID | Host state (how it is made) | Expected, agent and helper |
|---|---|---|
| IL-B1 | Library present, attached, empty | Library chosen; template `sr_iso_name` = `XCP-HL ISO library` |
| IL-B2 | Library missing (the SR is renamed for the case, then renamed back) | Fallback to `Local storage` with a warning; template `sr_iso_name` = `Local storage` |
| IL-B3 | `SR_ISO_NAME=""` | `Local storage`, no warning |
| IL-B4 | Library full: a filler file (`fallocate`, not `.iso` or `.img`, so the SR ignores it) leaves less than the ISO size free | Stops; the message names the SR, the free space, the ISO size, `xe vdi-destroy` and the directory; no fallback |
| IL-B5 | Library not attached (`xe pbd-unplug`) | Stops; the message says "not attached" and `xe pbd-plug`; no fallback |
| IL-B6 | Two SRs named `XCP-HL ISO library` (a temporary second ISO SR in a sub-directory of the library partition) | Stops; "2 SRs are named" |
| IL-B7 | Real ISO sizes | AlmaLinux minimal and the Windows `fwlink` URL return a size by `HEAD`, without downloading the file |

## C. Plugin behaviour in the library (xenserver plugin v0.11.4)

| ID | Check | Pass when |
|---|---|---|
| IL-C1 | The plugin's upload calls (`VDI.create` with `other_config temp=temp`, then `import_raw_vdi`) into the library | The file in the library has the ISO's sha256 |
| IL-C2 | `temp=temp` and a renamed label after `SR.scan` | Both are kept |
| IL-C3 | A CD and a floppy from the library, attached the plugin's way, VM started paused | VM is `Paused`, both VBDs attached |
| IL-C4 | Agent housekeeping in the library (`live_iso_housekeeping_in_library`) | An older detached `temp=temp` upload is removed (file gone), and the checksum-named disk is reused |
| IL-C5 | Pool-wide name lookup (`VDI.get_by_name_label`), as the plugin's `iso_name` step uses | Finds the disk in the library |

## D. PBD replug without reboot (#459)

| ID | Check | Pass when |
|---|---|---|
| IL-D1 | `xe pbd-unplug`, then `xe pbd-plug`, with no reboot: is `/var/opt/xen/xcp-hl-iso` still mounted? | Recorded: the Features page says the partition stays unmounted |
| IL-D2 | In that state, create a 1 MiB VDI in the library: on which filesystem does its file land? | Recorded for #459, then the VDI is deleted |
| IL-D3 | Recovery: `mount /var/opt/xen/xcp-hl-iso`, then `xe sr-scan` | The library is mounted and IL-B1 passes again |
| IL-D4 | Partition unmounted on purpose (`umount` of the empty library, then `xe sr-scan`): what do XAPI and the tools see? | Recorded for #459, then `mount` and `xe sr-scan` |

## E. End to end (needs the host password or a released agent)

| ID | Check | Pass when |
|---|---|---|
| IL-E1 | Minimal real Packer run (small ISO, `keep_vm: always`) with `sr_iso_name` = library | The upload is in the library; no new VDI on `Local storage` |
| IL-E2 | The same run on a host without the library (or with the SR renamed) | The upload is on `Local storage` |
| IL-E3 | Windows builder (`floppy_files`) real run | The floppy and ISO are in the library and Windows Setup reads the answer file |
| IL-E4 | Nightly `build/xoa-vm-agent` after the agent release and the Jenkins repin (#460) | The log says `ISO upload SR ... "XCP-HL ISO library"`, and the ISO disk is in the library |
| IL-E5 | One setupxcpvm builder run (for example jenkins-host) on a host with the library | The ISO lands in the library; the VM disk is on `XCPNG_SR_NAME` |
