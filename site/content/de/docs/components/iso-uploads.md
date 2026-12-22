---
title: ISO-Uploads in Builds
weight: 6
translationKey: iso-uploads
---

Jedes Werkzeug, das für XCP-hl baut, lädt seine Installations-ISOs in die
eingebaute Bibliothek des Hosts, **XCP-HL ISO library**, und nicht nach
`Local storage`. Nur ein Host ohne dieses SR weicht auf das SR aus, das die
VM-Datenträger hält.
{class="lead"}

## Die ISO-Bibliothek {#iso-library}

| Eigenschaft | Wert |
|---|---|
| SR-Name | `XCP-HL ISO library`, genau so geschrieben: XAPI vergleicht SR-Namen mit Groß- und Kleinschreibung |
| Typ | `iso`, Inhaltstyp `iso`, `legacy_mode=true` |
| Verzeichnis | `/var/opt/xen/xcp-hl-iso`, auf einer eigenen ext4-Partition mit 20 GB und dem Label `xcphl-iso` |
| Kennzeichen | `other-config:xcp-hl-managed=iso-store` |
| Angelegt von | Dem Installer und der Erststart-Unit `xcp-hl-iso-store.service`, in ISO-Versionen ab ce30 |

Ein Host hat keine Bibliothek, wenn er auf einem Datenträger unter 100 GB
installiert wurde, aus Standard-XCP-ng installiert wurde oder beim ersten
Start bereits ein ISO-SR des Benutzers hatte. Siehe
[ISO-Speicher](/docs/features#iso-storage).

## Die Regel {#rule}

Bevor Packer startet, sucht der Build das Upload-SR auf dem Zielhost:

| Auf dem Zielhost | Was der Build tut |
|---|---|
| Die Bibliothek existiert, ist angebunden und hat Platz für das ISO | Lädt das ISO dorthin |
| Kein SR hat diesen Namen | Lädt das ISO auf das SR der VM-Datenträger (`sr_name`, meist `Local storage`) und protokolliert eine Warnung |
| Die Bibliothek hat weniger freien Platz als das ISO groß ist | Bricht ab und nennt den freien Platz, die ISO-Größe und wie man Platz schafft |
| Die Bibliothek ist nicht angebunden (PBD getrennt), oder zwei SRs tragen ihren Namen | Bricht ab und sagt, wie es zu beheben ist |

Eine volle oder getrennte Bibliothek ist nie ein Grund zum Ausweichen. Der
Host muss in Ordnung gebracht werden, und ein stilles Ausweichen würde die
ISOs wieder nach `Local storage` legen.

Der freie Platz ist `physical_size` minus `physical_utilisation` des SR,
gelesen nach einem `SR.scan`. Die ISO-Größe kommt aus einer `HEAD`-Anfrage an
die ISO-URL oder aus der lokalen Datei. Ist einer der beiden Werte unbekannt,
wird die Prüfung mit einer Warnung übersprungen. Die Bibliothek fasst
insgesamt 20 GB, entfernen Sie also ISOs, die Sie nicht mehr brauchen:

```bash
xe vdi-list sr-name-label="XCP-HL ISO library" params=uuid,name-label,virtual-size
xe vdi-destroy uuid=<uuid>
```

Ist die Partition der Bibliothek nicht eingehängt, zeigt XAPI das SR weiter
als angebunden und meldet die Größe des Root-Dateisystems von dom0, ein Upload
landet dann auf der Root-Platte. [ISO-Speicher](/docs/features#iso-storage)
nennt ein ohne Neustart neu verbundenes PBD als eine Ursache; mit
`xcp-hl-release-0.0.5-5` blieb die Partition bei einem einfachen
`xe pbd-unplug` und `xe pbd-plug` eingehängt (2026-12-22). Im Zweifel vor einem
Build `mountpoint /var/opt/xen/xcp-hl-iso` ausführen.

## Packer: `sr_iso_name` setzen {#packer}

Mit dem Plugin
[`ddelnano/xenserver`](https://github.com/ddelnano/packer-plugin-xenserver)
hält `sr_name` die VM-Datenträger, und `sr_iso_name` erhält jeden Datenträger,
den das Plugin hochlädt: das ISO, eine `cd_files`-CD und eine
`floppy_files`-Diskette. Setzen Sie beide, mit dem Namen, den der Build
ermittelt hat:

```json
"sr_name": "Local storage",
"sr_iso_name": "XCP-HL ISO library",
```

Ein leeres `sr_iso_name` bedeutet nicht `sr_name`: Plugin v0.11.4 lädt dann
auf das Standard-SR des Pools. Schreiben Sie immer den ermittelten Namen.

Das Plugin sucht einen wiederverwendbaren Datenträger (`iso_name`) über sein
Label auf allen SRs, ein Datenträger in der Bibliothek wird also genauso
gefunden wie einer auf `Local storage`.

Am 2026-12-22 legte auf einem XCP-hl-Host mit `xcp-hl-release-0.0.5-5` ein
echter Packer-Lauf mit Plugin v0.11.4 das ISO und eine `floppy_files`-Diskette
in die Bibliothek (gleiche sha256) und nur den VM-Datenträger auf
`Local storage`. Mit umbenannter Bibliothek legte derselbe Lauf alle drei auf
`Local storage`. Das Kennzeichen `temp=temp` und ein umbenanntes Label
überstehen einen `SR.scan`.

## Werkzeuge, die der Regel folgen {#tools}

| Werkzeug | Einstellung |
|---|---|
| `xoa-vm-agent` in [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration), das das veröffentlichte XOA-HL-Image baut. Ab xoa-vm-agent 0.3.9.6 ([xcp-orchestrator-v0.3.9.6](https://github.com/Vagrantin/buildorchestration/releases/tag/xcp-orchestrator-v0.3.9.6), [buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52)) | `SR_ISO_NAME` in seiner build.config (Standard `XCP-HL ISO library`; `""` schickt ISOs an `SR_NAME`) |

Ein neues Werkzeug, das ISOs auf einen XCP-hl-Host lädt, folgt derselben Regel
und dokumentiert seine Einstellung hier.
