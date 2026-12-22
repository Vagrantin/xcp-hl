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

Wurde das PBD der Bibliothek ohne Neustart getrennt und wieder verbunden, ist
die Partition nicht eingehängt (siehe [ISO-Speicher](/docs/features#iso-storage)),
und ein Upload landete im Root-Dateisystem von dom0. Führen Sie auf so einem
Host vor einem Build `mountpoint /var/opt/xen/xcp-hl-iso` aus.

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

Am 2026-12-22 wurden die XAPI-Aufrufe von Plugin v0.11.4 auf einem
XCP-hl-Host mit `xcp-hl-release-0.0.5-5` nachgespielt: `VDI.create` mit
`other_config temp=temp`, dann `import_raw_vdi`. Das ISO kam unverändert in
der Bibliothek an, das Kennzeichen `temp=temp` und ein umbenanntes Label
überstanden einen `SR.scan`, und eine CD und eine Diskette aus der Bibliothek
wurden an eine VM angebunden, die startete.

## Werkzeuge, die der Regel folgen {#tools}

| Werkzeug | Einstellung |
|---|---|
| `xoa-vm-agent` in [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration), das das veröffentlichte XOA-HL-Image baut. Ab der Agent-Version, die [buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52) enthält | `SR_ISO_NAME` in seiner build.config (Standard `XCP-HL ISO library`; `""` schickt ISOs an `SR_NAME`) |

Ein neues Werkzeug, das ISOs auf einen XCP-hl-Host lädt, folgt derselben Regel
und dokumentiert seine Einstellung hier.
