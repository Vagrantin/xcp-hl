---
title: "Anleitungen"
weight: 2
translationKey: xoa-manual-home
aliases: ["/de/docs/xoa-hl/"]
translationStatus: reviewed
sourceRevision: sha256:843a6c8ec44d4485a063be09897d57f3c466f1e5b7bac966578b4cf214b9651d
glossaryTerms: ["appliance", "backup", "host", "pool", "snapshot", "sr", "vm", "xo-lite"]
---

XOA-HL ist die Appliance, eine einsatzbereite virtuelle Maschine, auf der Xen Orchestra läuft. Sie verwalten damit Ihre XCP-hl-Hosts und virtuellen Maschinen im Browser. Diese Anleitungen zeigen, wie Sie die Appliance einrichten, VMs betreiben, sie schützen und alles aktuell halten.

{{< callout type="info" >}}
**Gilt für** XOA-HL `v5.113.2_e281c536-ce40` (Xen Orchestra 5.113.2). Diese Anleitungen folgen dem veröffentlichten Code, wurden jedoch noch nicht vollständig auf einem Laborsystem getestet. Üben Sie zunächst mit Test-VMs.
{{< /callout >}}

## Hier beginnen {#start-here}

Neu bei XOA-HL? Arbeiten Sie diese drei Anleitungen der Reihe nach durch.

{{< cards >}}
  {{< card link="first-login/" title="1. Erste Anmeldung" subtitle="Melden Sie sich an, legen Sie Ihr Passwort fest, wählen Sie eine Sprache und verbinden Sie Ihren Host." >}}
  {{< card link="create-vm/" title="2. Ihre erste VM" subtitle="Laden Sie eine Installations-ISO hoch und installieren Sie eine Test-VM." >}}
  {{< card link="backup-restore/" title="3. Sicherung und Wiederherstellung" subtitle="Sichern Sie die VM und prüfen Sie anschließend, ob eine wiederhergestellte Kopie funktioniert." >}}
{{< /cards >}}

Noch nicht bereitgestellt? [Stellen Sie XOA-HL zunächst über XO Lite bereit](/docs/start/#start-deploy-xoa). Wie Host, XO Lite und Appliance zusammenarbeiten, erläutert die [Architekturübersicht](/docs/start/#start-architecture).

## Virtuelle Maschinen {#virtual-machines}

- [VMs verwalten](/docs/guides/vm-operations/): starten und stoppen, Snapshots, Kopien, CPU und Arbeitsspeicher, löschen.
- [VM-Konsole verwenden](/docs/guides/vm-operations/#vm-console) und einen leeren Bildschirm beheben.
- [Snapshot erstellen und zurücksetzen](/docs/guides/vm-operations/#stopped-snapshot).
- [Linux-Gastwerkzeuge installieren](/docs/guides/guest-tools/).
- [Vorlagen erstellen und verwenden](/docs/guides/templates/).
- [VM migrieren, exportieren und importieren](/docs/guides/vm-transfer/).

## Speicher und Netzwerke {#storage-and-networks}

- [Festplatten und Netzwerkschnittstellen hinzufügen](/docs/guides/storage-networks/).
- [NFS-Speicher für VM-Festplatten erstellen](/docs/guides/storage-networks/#nfs-vm-storage).
- [VLAN-Netzwerk erstellen](/docs/guides/storage-networks/#host-vlan-network).
- [Netzwerkproblem untersuchen](/docs/guides/troubleshooting/#network-connectivity).

## Sicherung und Wiederherstellung {#backup-and-recovery}

- [Sicherungen planen und Aufbewahrung festlegen](/docs/guides/backup-restore/#backup-schedules).
- [Inkrementelle Sicherungen verwenden](/docs/guides/backup-restore/#delta-backups).
- [Einzelne Datei wiederherstellen](/docs/guides/backup-restore/#file-restore).
- [VM in einen anderen Pool kopieren (DR)](/docs/guides/backup-restore/#dr-replica).
- [Auf eine Windows-Server-Freigabe sichern (SMB)](/docs/guides/backup-restore/#smb-remote).
- [Fehlgeschlagene Sicherung beheben](/docs/guides/troubleshooting/#backup-failures).

## Hosts, Benutzer und Sicherheit {#hosts-users-and-security}

- [Hosts und Pools verwalten](/docs/guides/hosts-pools/): Verbindungen, XO-Lite-Schaltfläche und Statistiken.
- [Host zu einem Pool hinzufügen](/docs/guides/hosts-pools/#pool-join).
- [Host in den Wartungsmodus versetzen](/docs/guides/hosts-pools/#host-maintenance-mode).
- [Benutzer, Gruppen und Berechtigungen verwalten](/docs/guides/permissions/).
- [Ressourcen mit einem Kontingent delegieren](/docs/guides/permissions/#resource-set-delegation).
- [Einmalcode zur Anmeldung hinzufügen](/docs/guides/sign-in-otp/).

## XOA-HL betriebsbereit halten {#keep-xoa-hl-running}

- [Appliance aktualisieren](/docs/guides/updates/#updating-xoa-hl-the-appliance) und [Host aktualisieren](/docs/guides/updates/#updating-xcp-hl-the-host).
- [Wartung planen und Ergebnis prüfen](/docs/guides/maintenance/).
- [XO-Konfiguration exportieren](/docs/guides/configuration-backup/).
- [Pool-Metadaten sichern](/docs/guides/configuration-backup/#pool-metadata).
- [Probleme beheben](/docs/guides/troubleshooting/).
- [Lieferumfang der einzelnen Versionen ansehen](/docs/reference/release-matrix/) und [Änderungsprotokoll lesen](/docs/reference/changelog/).

## Referenz {#reference}

- [Konzepte und Funktionsumfang](/docs/guides/concepts/)
- [Diensteinstellungen](/docs/guides/configuration/)
- [Automatisierung mit xo-cli](/docs/guides/automation/)
- [Host-Befehle für XO-Lite-Benutzer](/docs/guides/host-commands/)
- [Glossar](/docs/guides/glossary/)
- [Seiten für Mitwirkende](/docs/components/)

## Hilfe und Rückmeldungen {#help-and-feedback}

Die XOA-HL-Oberfläche und diese Dokumentation haben getrennte Spracheinstellungen. Über die Auswahl oben auf dieser Seite ändern Sie die Dokumentationssprache. Der [Prüfstatus der Seiten](/docs/guides/translation-status/) zeigt, welche Seiten geprüft wurden.

[Dokumentationsproblem melden](https://github.com/Vagrantin/xcp-hl/issues/new?title=Documentation%3A%20Guides). Geben Sie die Seitenadresse, den zu korrigierenden Schritt und Ihre Appliance-Version an. Fügen Sie niemals Passwörter oder private Daten bei.
