---
title: "Host-Befehle für XO-Lite-Benutzer"
linkTitle: "Host-Befehle"
description: "Kopierfertige xe-Befehle für die Host-Konsole: UUIDs finden, ISO-Dateien hinzufügen, VMs verwalten, VMs und Festplatten sicher löschen, Host und Netzwerk prüfen."
weight: 93
translationKey: xoa-manual-host-commands
translationStatus: reviewed
sourceRevision: sha256:706498862a63c24c31543f1f8567e020e8d7b69079b008a35e6f5c339a24f017
glossaryTerms: ["host", "sr", "vm", "snapshot", "xo-lite"]
---

Ohne XOA-HL gibt es für einige Aufgaben in XO Lite noch keine Oberfläche: ISO-Dateien hinzufügen, eine CD in eine bestehende VM einlegen, CPU oder Arbeitsspeicher ändern, eine Festplatte hinzufügen oder zu einem Snapshot zurückkehren. Diese Seite nennt die Befehle für diese Aufgaben. Sie geben sie in der Host-Konsole als Benutzer `root` ein.

{{< callout type="info" >}}
**Gilt für** XCP-hl-Hosts auf Basis von XCP-ng 8.3, mit XO Lite CE `0.21.0-40` und `xcp-hl-release` `0.0.5` (die Pakete aus den ISO-Versionen `v8.3-ce56` und `v8.3-ce57`). Die Befehlssyntax wurde am 2026-12-17 mit `xe help` und schreibgeschützten Listenbefehlen auf einem Laborhost mit XCP-ng 8.3.0 geprüft. Befehle, die etwas ändern, wurden für diese Seite nicht ausgeführt, außer den Löschbefehlen, die am 2026-12-20 an einer Wegwerf-VM ausgeführt wurden. Üben Sie zuerst mit einer Test-VM.
{{< /callout >}}

## Bevor Sie beginnen {#before-you-begin}

- **Öffnen Sie die Konsole.** Wählen Sie in XO Lite den Host und öffnen Sie die Registerkarte **Konsole**. Wenn Sie den Host per SSH als `root` erreichen, ist ein SSH-Client einfacher: Sie können Befehle einfügen.
- **Ersetzen Sie die Platzhalter.** Ersetzen Sie `<vm-uuid>`, `<sr-uuid>` und die anderen Werte in spitzen Klammern durch Ihre eigenen Werte. Geben Sie die spitzen Klammern nicht ein.
- **Nennen Sie immer die VM.** Geben Sie jedem VM-Befehl `uuid=<vm-uuid>` mit. Laut `xe help` wird ein VM-Befehl ohne Auswahl auf alle VMs angewendet.
- **Ein Befehl nach dem anderen.** Lesen Sie das Ergebnis, bevor Sie den nächsten Befehl eingeben. Die meisten Befehle zeigen bei Erfolg nichts oder nur eine UUID an.

## XO Lite verwenden, wo es möglich ist {#xo-lite-first}

XO Lite zeigt, was es ändert, und Fehler sind seltener. Verwenden Sie einen Befehl nur, wenn es keine Oberfläche dafür gibt.

| Aufgabe | In XO Lite `0.21.0` | Befehl auf dieser Seite |
| --- | --- | --- |
| Eine VM starten, herunterfahren oder neu starten | VM-Seite, Menü **Energiezustand ändern** | [Starten, stoppen und neu starten](#vm-power) |
| Einen Snapshot erstellen | VM-Seite, Menü **Weitere Aktionen**, **Snapshot** | [Snapshots](#vm-snapshots) |
| Eine VM aus einer ISO erstellen | Pool-Seite, **Neue VM**, Feld **ISO/DVD** | Nicht behandelt |
| Eine CD in eine bestehende VM einlegen oder auswerfen | Keine Oberfläche (die Registerkarte **Speicher** der VM ist noch nicht verfügbar) | [ISO einlegen oder auswerfen](#vm-cd) |
| vCPUs oder Arbeitsspeicher ändern | Keine Oberfläche (die Registerkarte **System** der VM zeigt die Werte nur an) | [vCPUs und Arbeitsspeicher ändern](#vm-resources) |
| Festplatte hinzufügen, Snapshot wiederherstellen, ISO-Dateien hinzufügen | Keine Oberfläche | Diese Seite |
| Arbeitsspeicher und Netzwerke des Hosts prüfen | Registerkarten **Dashboard** und **Netzwerk** des Hosts | [Host und Netzwerk](#host-network) |
| Eine VM löschen | Liste **VMs**: VM auswählen, dann **Löschen**. Die Festplatten bleiben auf dem SR ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)) | [VMs und Festplatten löschen](#delete) |

## UUIDs finden {#find-uuids}

Die meisten Befehle brauchen die UUID eines Objekts. Listen Sie die Objekte mit `params=` auf, um die angezeigten Spalten zu wählen:

```bash
xe vm-list is-control-domain=false params=uuid,name-label,power-state
xe sr-list params=uuid,name-label,type,content-type
xe host-list params=uuid,name-label,address
xe network-list params=uuid,name-label,bridge
```

`--minimal` zeigt nur die Werte an, durch Kommas getrennt und ohne Bezeichnungen. Verwenden Sie es mit nur einer Spalte. Sie können das Ergebnis in einer Shell-Variablen speichern, damit Sie eine lange UUID nicht abtippen müssen:

```bash
xe vm-list name-label="My test VM" params=uuid --minimal
VM=$(xe vm-list name-label="My test VM" params=uuid --minimal)
echo "$VM"
```

Der Name muss genau übereinstimmen, auch bei Groß- und Kleinschreibung. Zeigt `echo` zwei UUIDs mit einem Komma dazwischen, haben zwei VMs denselben Namen: Kopieren Sie dann die richtige UUID aus `xe vm-list`. Danach können Sie `uuid=$VM` statt `uuid=<vm-uuid>` schreiben. Die Variable geht verloren, wenn Sie die Konsole schließen.

`xe vm-list` zeigt keine Snapshots und keine Vorlagen. `is-control-domain=false` blendet die Steuerdomäne des Hosts aus.

## ISO-Dateien hinzufügen {#iso-library}

Eine ISO-Bibliothek ist ein SR (Storage Repository), das Installations-Images enthält. VMs lesen die ISO von dort als CD.

### Die ISO-Bibliothek finden {#find-iso-library}

```bash
xe sr-list content-type=iso params=uuid,name-label,type
xe sr-list other-config:xcp-hl-managed=iso-store params=uuid --minimal
df -h /var/opt/xen/xcp-hl-iso
```

Ein Host, der von einer XCP-hl-ISO auf einer Festplatte mit 100 GB oder mehr installiert wurde, hat eine integrierte Bibliothek namens **XCP-HL ISO library**. Sie ist eine 20-GB-Partition, eingehängt unter `/var/opt/xen/xcp-hl-iso`. Der zweite Befehl zeigt ihre UUID an. Zeigt er nichts an, hat dieser Host keine integrierte Bibliothek: siehe [Keine integrierte Bibliothek](#no-iso-library).

**XCP-ng Tools** enthält die Gastwerkzeuge. **DVD drives** ist das physische Laufwerk des Hosts. Legen Sie Ihre Dateien in keines von beiden.

### Eine ISO in die integrierte Bibliothek kopieren {#copy-iso}

Wählen Sie einen Weg, um die Datei zu kopieren:

- **Von einem anderen Computer**, mit SSH-Zugang zum Host. Führen Sie dies auf dem anderen Computer aus (Linux, macOS oder Windows 10 und neuer in einem Terminal):

  ```bash
  scp ./debian-13.2.0-amd64-netinst.iso root@<host-ip>:/var/opt/xen/xcp-hl-iso/
  ```

- **Aus dem Internet**, wenn der Host es erreicht. Führen Sie dies auf dem Host aus, mit der Download-Adresse von der Website des Herstellers:

  ```bash
  cd /var/opt/xen/xcp-hl-iso
  curl -fLO https://<vendor-site>/<file>.iso
  ```

Danach auf dem Host:

1. Vergleichen Sie die Prüfsumme mit der vom Hersteller veröffentlichten:

   ```bash
   sha256sum /var/opt/xen/xcp-hl-iso/<file>.iso
   ```

2. Scannen Sie die Bibliothek erneut, damit XCP-ng die neue Datei erkennt:

   ```bash
   xe sr-scan uuid=<iso-sr-uuid>
   ```

3. Listen Sie die ISO-Dateien auf, die VMs verwenden können:

   ```bash
   xe cd-list
   ```

**Prüfung:** Der Dateiname erscheint in `xe cd-list` und im Feld **ISO/DVD** des Formulars **Neue VM** in XO Lite.

Kopieren Sie Dateien nur in den Ordner der Bibliothek. Kopieren Sie eine ISO nie nach `/root`, `/tmp` oder in einen anderen Ordner auf der Systemfestplatte des Hosts: Sie ist klein, und eine volle Systemfestplatte kann den Host lahmlegen.

Um eine ISO zu löschen, prüfen Sie zuerst mit `xe vbd-list type=CD empty=false params=vm-name-label,vdi-name-label`, dass keine VM sie verwendet. Löschen Sie dann die Datei und scannen Sie erneut:

```bash
rm /var/opt/xen/xcp-hl-iso/<file>.iso
xe sr-scan uuid=<iso-sr-uuid>
```

### Keine integrierte Bibliothek {#no-iso-library}

Die Systempartition des Hosts ist nur etwa 18 GB groß, und der Host braucht diesen Platz für Protokolle und Updates. Füllen Sie sie nicht mit ISO-Dateien. Wählen Sie einen Ort für die Bibliothek, in dieser Reihenfolge:

1. **Eine NFS- oder SMB-Freigabe** auf einem NAS oder einem anderen Server. Die ISO-Dateien bleiben außerhalb des Hosts.
2. **Eine freie Festplatte** im Host, nur für ISO-Dateien.
3. **Ein Ordner auf der Systemfestplatte**, nur als letzter Ausweg, für jeweils eine kleine ISO. Löschen Sie die ISO nach der Installation.

**NFS-Freigabe.** Ersetzen Sie den Server und den Exportpfad:

```bash
xe sr-create host-uuid=<host-uuid> name-label="NFS ISO library" type=iso content-type=iso shared=true device-config:location=<nfs-server>:/<export-path>
```

**SMB-Freigabe.** Das Passwort ist auf dem Bildschirm sichtbar, bleibt im Shell-Verlauf und wird in den SR-Einstellungen gespeichert. Verwenden Sie ein Konto, das diese Freigabe nur lesen kann:

```bash
xe sr-create host-uuid=<host-uuid> name-label="SMB ISO library" type=iso content-type=iso shared=true device-config:location=//<server>/<share> device-config:type=cifs device-config:username=<user> device-config:cifspassword=<password>
```

Die beiden Befehle verwenden dieselben Einstellungen, die Xen Orchestra beim Erstellen einer NFS- oder SMB-ISO-Bibliothek sendet. Sie wurden für diese Seite nicht auf einem Laborhost ausgeführt. Kopieren Sie die ISO-Dateien von Ihrem Computer auf die Freigabe und führen Sie dann `xe sr-scan` für das neue SR aus.

**Freie Festplatte.** `mkfs.ext4` löscht die gesamte Festplatte. Verwenden Sie eine Festplatte nur, wenn `lsblk` für sie keine Partition, keinen `FSTYPE` und keinen `MOUNTPOINT` zeigt und XO Lite sie nicht als Speicher anzeigt. In diesen Befehlen ist `/dev/sdb` ein Beispiel: Ersetzen Sie es durch Ihre Festplatte.

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,MOUNTPOINT
mkfs.ext4 -L isolib /dev/sdb
mkdir -p /var/opt/xen/isolib
echo 'LABEL=isolib /var/opt/xen/isolib ext4 defaults,nofail 0 2' >> /etc/fstab
mount /var/opt/xen/isolib
df -h /var/opt/xen/isolib
```

Erstellen Sie dann die Bibliothek auf diesem Ordner. Für einen Ordner auf der Systemfestplatte verwenden Sie denselben Befehl mit einem Ordner wie `/var/opt/xen/iso-small`, nachdem Sie ihn mit `mkdir -p` angelegt haben:

```bash
xe sr-create host-uuid=<host-uuid> name-label="Local ISO library" type=iso content-type=iso shared=false device-config:location=/var/opt/xen/isolib device-config:legacy_mode=true
```

Der Befehl zeigt die UUID des neuen SR an. Kopieren Sie ISO-Dateien wie unter [ISO kopieren](#copy-iso) in den Ordner, mit Ihrem Ordner statt `/var/opt/xen/xcp-hl-iso`. Prüfen Sie nach dem nächsten Neustart des Hosts mit `df -h /var/opt/xen/isolib`, dass die Festplatte wieder eingehängt ist.

## VMs verwalten {#vm-commands}

### Starten, stoppen und neu starten {#vm-power}

```bash
xe vm-start uuid=<vm-uuid>
xe vm-shutdown uuid=<vm-uuid>
xe vm-reboot uuid=<vm-uuid>
xe vm-list uuid=<vm-uuid> params=name-label,power-state
```

`vm-shutdown` und `vm-reboot` bitten das Gastbetriebssystem, sauber herunterzufahren. Wenn der Gast nicht reagiert, werden sie nicht fertig. Erzwingen Sie den Vorgang nur dann:

```bash
xe vm-shutdown uuid=<vm-uuid> --force
xe vm-reboot uuid=<vm-uuid> --force
```

Ein erzwungenes Herunterfahren ist wie das Ziehen des Netzsteckers: Daten, die der Gast nicht gespeichert hat, gehen verloren.

### ISO einlegen oder auswerfen {#vm-cd}

```bash
xe cd-list
xe vm-cd-list uuid=<vm-uuid>
xe vm-cd-insert uuid=<vm-uuid> cd-name="<file>.iso"
xe vm-cd-eject uuid=<vm-uuid>
```

`cd-name` ist der Dateiname genau so, wie `xe cd-list` ihn anzeigt. `vm-cd-insert` braucht genau ein leeres CD-Laufwerk in der VM, `vm-cd-eject` genau ein CD-Laufwerk.

Hat die VM kein CD-Laufwerk, stoppen Sie die VM, listen Sie ihre freien Gerätenummern auf und fügen Sie dann ein Laufwerk mit der ISO hinzu. Verwenden Sie statt `3` eine freie Nummer aus der Liste:

```bash
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
xe vm-cd-add uuid=<vm-uuid> cd-name="<file>.iso" device=3
```

### vCPUs und Arbeitsspeicher ändern {#vm-resources}

Stoppen Sie zuerst die VM: Diese Werte lassen sich nur bei einer gestoppten (halted) VM ändern. Prüfen Sie die aktuellen Werte:

```bash
xe vm-list uuid=<vm-uuid> params=power-state,VCPUs-max,VCPUs-at-startup,memory-static-max,memory-dynamic-max
```

**vCPUs.** Um der VM 4 vCPUs zu geben, setzen Sie zuerst das Maximum und dann die Anzahl beim Start:

```bash
xe vm-param-set uuid=<vm-uuid> VCPUs-max=4
xe vm-param-set uuid=<vm-uuid> VCPUs-at-startup=4
```

Um die Anzahl zu verringern, führen Sie die beiden Befehle in umgekehrter Reihenfolge aus: Die Anzahl beim Start darf nicht größer als das Maximum sein.

**Arbeitsspeicher.** Prüfen Sie den freien Arbeitsspeicher des Hosts (das Ergebnis ist in Bytes) und geben Sie der VM dann eine feste Menge, hier 4 GiB:

```bash
xe host-compute-free-memory
xe vm-memory-limits-set uuid=<vm-uuid> static-min=4GiB dynamic-min=4GiB dynamic-max=4GiB static-max=4GiB
```

**Prüfung:** Führen Sie den Befehl `xe vm-list` oben erneut aus und starten Sie dann die VM. Startet sie nicht, weil dem Host Arbeitsspeicher fehlt, wählen Sie einen kleineren Wert.

### Eine Festplatte hinzufügen {#vm-add-disk}

Stoppen Sie die VM. Suchen Sie ein SR für VM-Festplatten (`content-type` ist `user`) und eine freie Gerätenummer:

```bash
xe sr-list content-type=user params=uuid,name-label,physical-size,physical-utilisation
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
```

Erstellen Sie eine 20-GiB-Festplatte und verbinden Sie sie mit der VM. Der erste Befehl zeigt die UUID der neuen Festplatte an. Ersetzen Sie `1` durch eine freie Gerätenummer:

```bash
xe vdi-create sr-uuid=<sr-uuid> name-label="<vm-name> data" virtual-size=20GiB type=user
xe vbd-create vm-uuid=<vm-uuid> vdi-uuid=<vdi-uuid> device=1 bootable=false mode=RW type=Disk
```

Beachten Sie, dass `vbd-create` die VM mit `vm-uuid=` angibt, nicht mit `uuid=`. Starten Sie die VM. Die neue Festplatte ist leer: Partitionieren und formatieren Sie sie im Gastbetriebssystem.

### Snapshots {#vm-snapshots}

```bash
xe vm-snapshot uuid=<vm-uuid> new-name-label="before-update"
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label,snapshot-time
```

Um zu einem Snapshot zurückzukehren, fahren Sie die VM herunter, stellen Sie den Snapshot wieder her und starten Sie die VM dann. Alles, was nach dem Snapshot geschrieben wurde, geht verloren:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe snapshot-revert snapshot-uuid=<snapshot-uuid>
xe vm-start uuid=<vm-uuid>
```

Um einen Snapshot und seine Festplatten zu löschen:

```bash
xe snapshot-uninstall snapshot-uuid=<snapshot-uuid>
```

Ein Snapshot liegt auf demselben SR wie die VM. Er ist kein Backup: Geht das SR verloren, ist auch der Snapshot verloren.

## VMs und Festplatten löschen {#delete}

{{< callout type="warning" >}}
**Ein Löschvorgang lässt sich nicht rückgängig machen.** Es gibt keinen Papierkorb, und XO Lite `0.21.0` kann eine VM nicht in eine Datei exportieren: Das Menü **Exportieren** speichert nur die VM-Tabelle. `vdi-destroy` stellt keine Rückfrage und löscht eine Festplatte auch dann, wenn sie an eine gestoppte VM angeschlossen ist. Befolgen Sie alle folgenden Regeln. Die Befehle dieses Abschnitts wurden am 2026-12-20 an einer Wegwerf-VM ausgeführt.
{{< /callout >}}

### Sicherheitsregeln {#delete-safety}

1. **Sichern Sie zuerst, was Sie brauchen.** Kopieren Sie wichtige Dateien aus dem Gast. Wenn das SR genug Platz hat, behalten Sie eine vollständige Kopie: Wählen Sie in XO Lite die VM in der Liste **VMs** aus, dann **Kopieren**. Ein Snapshot schützt Sie nicht: `vm-uninstall` löscht auch die Snapshots der VM.
2. **Prüfen Sie vor dem Löschen.** Führen Sie zuerst den Listenbefehl mit der genauen UUID aus. Prüfen Sie, dass er genau ein Objekt mit dem erwarteten Namen zeigt.
3. **Verwenden Sie immer `uuid=`.** Löschen Sie nie nach Namen, und lassen Sie den Selektor nie weg. Ein Befehl ohne Selektor wirkt auf alle Objekte.
4. **Stoppen Sie zuerst die VM** mit `xe vm-shutdown uuid=<vm-uuid>`.
5. **Prüfen Sie, dass keine VM die Festplatte nutzt.** `xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label` darf vor `vdi-destroy` nichts ausgeben.
6. **Lassen Sie Systemobjekte in Ruhe.** Löschen Sie nie die Steuerdomäne, eine Vorlage, ein ISO-SR oder eine Festplatte, die Sie nicht benennen können. Im Zweifel behalten Sie sie: Eine ungenutzte Festplatte kostet nur Platz.
7. **Schreiben Sie alles auf.** Notieren Sie UUIDs und Namen, bevor Sie löschen. Sie brauchen sie, wenn etwas schiefgeht.
8. **Fügen Sie kein `--force` hinzu.** Ohne diese Option zeigt `vm-uninstall` die Liste dessen, was es zerstören wird, und wartet, bis Sie `yes` eingeben. Lesen Sie diese Liste. Jede andere Antwort bricht ab.

### Eine VM und ihre Festplatten löschen {#delete-vm}

Prüfen Sie die VM, ihre Festplatten und ihre Snapshots:

```bash
xe vm-list uuid=<vm-uuid> params=uuid,name-label,power-state
xe vm-disk-list uuid=<vm-uuid> vdi-params=uuid,name-label,virtual-size
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label
```

Fahren Sie sie herunter und deinstallieren Sie sie dann:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe vm-uninstall uuid=<vm-uuid>
```

`vm-uninstall` gibt die VMs und Festplatten aus, die es zerstören wird, dann `Type 'yes' to continue`. Es löscht die VM, ihre Snapshots und die Festplatten, die der VM gehören. Eine Festplatte gehört der VM, wenn ihre Verbindung zur VM das Kennzeichen `owner` trägt. VMs, die aus einer Vorlage erstellt wurden, haben es. Zwei Arten von Festplatten haben es nicht und bleiben deshalb auf dem SR:

- eine Festplatte, die Sie mit `vdi-create` und `vbd-create` hinzugefügt haben ([Eine Festplatte hinzufügen](#vm-add-disk));
- die Festplatte einer VM, die aus einer XVA-Datei importiert wurde, etwa einer XOA-HL-Bereitstellung.

Suchen Sie nach `vm-uninstall` diese Festplatten wie im nächsten Abschnitt. Verwenden Sie nicht `xe vm-destroy`: Es löscht nur die VM und behält alle Festplatten. Die Aktion **Löschen** von XO Lite `0.21.0` macht dasselbe ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)).

### Festplatten finden und löschen, die keine VM nutzt {#orphan-disks}

Eine Festplatte bleibt auf dem SR nach **Löschen** in XO Lite, nach `vm-destroy`, nach `vm-uninstall` einer VM mit Festplatten, die ihr nicht gehören, und nach einer abgebrochenen oder fehlgeschlagenen XOA-Bereitstellung ([#453](https://github.com/Vagrantin/xcp-hl/issues/453)). Listen Sie die Festplatten eines SR auf, die an keine VM angeschlossen sind:

```bash
xe vdi-list sr-uuid=<sr-uuid> vbd-uuids= is-a-snapshot=false managed=true params=uuid,name-label,virtual-size
```

`vbd-uuids=` behält nur die Festplatten ohne Verbindung zu einer VM. Snapshot-Festplatten und interne Kopien werden ausgelassen. Nicht jede Festplatte in dieser Liste ist überflüssig: Auch ISO-Dateien auf dem SR und absichtlich behaltene Festplatten erscheinen hier. Prüfen Sie jede anhand ihres Namens, ihrer Größe und Ihrer Notizen. Die Festplatte einer XOA-HL-Bereitstellung ist etwa 10 GB groß und heißt `Packer-disk-0`.

Prüfen Sie die Festplatte noch einmal und löschen Sie sie dann:

```bash
xe vdi-list uuid=<vdi-uuid> params=uuid,name-label,virtual-size,vbd-uuids
xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label
xe vdi-destroy uuid=<vdi-uuid>
```

Der Befehl `vbd-list` darf nichts ausgeben. `vdi-destroy` gibt bei Erfolg nichts aus und fragt nichts.

## Host und Netzwerk {#host-network}

```bash
xe host-list params=uuid,name-label,address
xe host-param-get uuid=<host-uuid> param-name=software-version param-key=product_version
xe host-compute-free-memory
xe host-list params=name-label,memory-total,memory-free
df -h /
```

Speicherwerte sind in Bytes angegeben. Verwenden Sie `free -m` nicht, um den Arbeitsspeicher für VMs zu prüfen: Auf dem Host zeigt es nur den Speicher der Steuerdomäne selbst. `df -h /` zeigt den freien Platz auf der Systempartition des Hosts.

Netzwerke und physische Schnittstellen (PIFs):

```bash
xe network-list params=uuid,name-label,bridge
xe pif-list params=device,MAC,IP,management,currently-attached
xe pif-list management=true params=device,IP,IP-configuration-mode
```

Der letzte Befehl zeigt die Verwaltungsschnittstelle und ihre Adresse: die Adresse, mit der Sie XO Lite öffnen. Sie zu ändern, wird hier nicht behandelt. Ein Fehler kann Sie vom Host trennen.

### Den Toolstack neu starten {#toolstack-restart}

Wenn XO Lite und `xe`-Befehle nicht mehr reagieren, der Host aber noch läuft, können Sie die Verwaltungsdienste neu starten:

```bash
xe-toolstack-restart
```

Laufende VMs laufen weiter. XO Lite und `xe` sind kurz nicht verfügbar, und laufende Aufgaben wie eine Kopie oder ein Import schlagen fehl. Verwenden Sie es nicht als Routinelösung: Notieren Sie zuerst das Problem und lesen Sie dann die [Fehlerbehebung](/docs/guides/troubleshooting/).

## Host-Updates {#host-updates}

Der Host wird mit `yum` aus den XCP-ng- und XCP-hl-Repositorys aktualisiert. Ohne XOA-HL gibt es keine Registerkarte **Patches**: Folgen Sie [Den Host über die Befehlszeile aktualisieren](/docs/guides/updates/#updating-xcp-hl-the-host). Die XOA-HL-Appliance wird getrennt davon mit `dnf` in der Appliance-VM aktualisiert. Führen Sie nie `dnf`-Befehle auf dem Host oder die `yum`-Befehle des Hosts in der Appliance aus.

## Befehle, die Daten ändern oder löschen {#destructive}

| Befehl | Wirkung |
| --- | --- |
| `vm-shutdown --force`, `vm-reboot --force` | Stoppt die VM wie ein Stromausfall. Nicht gespeicherte Daten im Gast gehen verloren. |
| `snapshot-revert` | Setzt die VM auf den Snapshot zurück. Alles, was danach geschrieben wurde, geht verloren. |
| `snapshot-uninstall` | Löscht den Snapshot und seine Festplatten. |
| `vm-uninstall` | Löscht die VM, ihre Snapshots und die Festplatten, die ihr gehören. |
| `vm-destroy` | Löscht die VM und lässt alle ihre Festplatten auf dem SR. |
| `vdi-destroy` | Löscht die Festplatte und ihre Daten ohne Rückfrage, auch wenn sie an eine gestoppte VM angeschlossen ist. |
| `rm` in einem Ordner einer ISO-Bibliothek | Löscht die ISO-Datei. |
| `mkfs.ext4` | Löscht die gesamte angegebene Festplatte. |
| `xe-toolstack-restart` | Bricht laufende Aufgaben wie Importe und Kopien ab. |
| Jeder `xe vm-`-Befehl ohne `uuid=` | Kann auf alle VMs wirken. |

Lesen Sie vor jedem Löschen die [Sicherheitsregeln](#delete-safety). Diese Seite behandelt keine Befehle, die SRs löschen oder vergessen (`sr-destroy`, `sr-forget`), und keine, die Netzwerkeinstellungen des Hosts ändern. Führen Sie sie nicht ohne einen getesteten Wiederherstellungsplan aus.

## Häufige Probleme {#problems}

| Problem | Was prüfen |
| --- | --- |
| Ein Befehl findet nichts oder meldet eine ungültige UUID | Listen Sie die Objekte erneut auf und kopieren Sie die UUID. Bei Namen wird Groß- und Kleinschreibung unterschieden. Die UUID eines Snapshots ist keine VM-UUID. |
| Eine neue ISO fehlt in `xe cd-list` | Prüfen Sie, dass der Dateiname auf `.iso` endet und die Datei im Ordner der Bibliothek liegt. Führen Sie `xe sr-scan` erneut aus. |
| Die integrierte Bibliothek erscheint leer | Führen Sie `mount /var/opt/xen/xcp-hl-iso` und dann `xe sr-scan` aus. Das kann passieren, wenn das SR ohne Neustart des Hosts getrennt und wieder verbunden wurde. |
| `No space left on device` beim Kopieren | Führen Sie `df -h` für den Zielordner aus. Löschen Sie die unvollständige Datei. Schaffen Sie Platz oder verwenden Sie eine größere Bibliothek. |
| `vm-cd-insert` schlägt fehl | Führen Sie `xe vm-cd-list` aus. Werfen Sie zuerst die aktuelle CD aus oder fügen Sie ein Laufwerk hinzu wie unter [ISO einlegen oder auswerfen](#vm-cd). |
| Die VM startet nach einer Größenänderung nicht | Dem Host fehlt eventuell freier Arbeitsspeicher. Verringern Sie den Arbeitsspeicher mit `vm-memory-limits-set` oder stoppen Sie eine andere VM. |

## Nächste Schritte {#next-steps}

- [Eine NFS-ISO-Bibliothek in XOA-HL verbinden](/docs/guides/storage-networks/#nfs-iso-library)
- [VMs in XOA-HL verwalten](/docs/guides/vm-operations/)
- [Den Host aktualisieren](/docs/guides/updates/#updating-xcp-hl-the-host)
- [Fehlerbehebung](/docs/guides/troubleshooting/)

{{< details title="Quellen" closed="true" >}}
- **Integrierte ISO-Bibliothek**: [Skript beim ersten Start, das das ISO-SR erstellt](https://github.com/Vagrantin/xcp-ng-ce-iso/blob/ef74c7dc089dbf46bbd827b690b5cdbf14c7313e/patches/host-installer-iso-sr.patch) und die [Beschreibung des ISO-Speichers](/docs/features/#iso-storage).
- **NFS- und SMB-ISO-Einstellungen**: [Erstellen eines ISO-SR in Xen Orchestra](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/sr.mjs) und das [Adressformat für NFS-ISO](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/new/sr/index.js).
- **Oberflächen von XO Lite**: [VM-Menüs](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmHeader.vue) und die [Registerkarte Speicher der VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/pages/vm/%5Buuid%5D/storage.vue) in XO Lite 0.21.0.
- **Befehlssyntax**: `xe help <command>` unter XCP-ng 8.3.0.
- **Löschverhalten**: `vm-uninstall`, `vdi-destroy` und der Filter `vbd-uuids=` wurden am 2026-12-20 an einer Wegwerf-VM unter XCP-ng 8.3.0 ausgeführt. In XO Lite 0.21.0: [VM-Aktionsleiste](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmsActionsBar.vue) und [Löschvorgang](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/libs/xen-api/operations/vm-operations.ts).
{{< /details >}}
