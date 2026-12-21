---
title: "XOA-HL ohne Internetzugang bereitstellen"
linkTitle: "Ohne Internet bereitstellen"
description: "Laden Sie das XOA-HL-Image auf einem anderen Computer herunter, stellen Sie es in Ihrem Netzwerk bereit und installieren Sie es aus XO Lite über eine eigene URL."
weight: 5
translationKey: xoa-manual-offline-deploy
translationStatus: draft
sourceRevision: sha256:07cc7bf65288dbb9f66d929334c8a3cb1d5655ccd43ae3915f89769930b085cc
glossaryTerms: ["appliance", "host", "sr", "vm", "xo-lite"]
---

Verwenden Sie diese Anleitung, wenn der Host eine langsame oder gar keine Internetverbindung hat. Sie laden das XOA-HL-Image einmal auf einem anderen Computer herunter, stellen es in Ihrem lokalen Netzwerk bereit und installieren es aus XO Lite über **Custom URL**.

{{< callout type="info" >}}
**Gilt für** das Image `xoa-image-20261208-6bff115` (Datei `XOA-hl.xva`), XO Lite `xo-lite-ce-0.21.0-40.gad43fa2` und `xoa-proxy-0.1.3.2-74.gffd1e24` auf XCP-hl 8.3 (gemeinsam ausgeliefert in v8.3-ce56 und v8.3-ce57). Am 2026-12-17 auf einem Labor-Host getestet: Der Host hat das Image von einem einfachen HTTP-Server im lokalen Netzwerk geladen und die VM erstellt, und die Appliance ist gestartet und hat eine Adresse erhalten. Das XO-Lite-Formular selbst wurde bei diesem Test nicht verwendet. Auf dem Labor-Host lief `xoa-proxy-0.1.3.1-73.g1b44984` mit identischem Code. Andere Versionen können abweichen.
{{< /callout >}}

## Warum die Standardauswahl Internet braucht {#why}

Mit **XOA HomeLab Edition (latest build)** fragt Ihr Browser zuerst bei GitHub nach dem neuesten Image. Danach lädt der **Host** das Image von GitHub herunter. Ohne Internetzugang startet die Bereitstellung nicht oder der Download schlägt fehl.

Mit **Custom URL** wird nichts aus dem Internet geladen. Der Host lädt das Image von der Adresse, die Sie eingeben. Der Host muss diese Adresse erreichen können. Es reicht nicht, dass Ihr Browser sie erreicht.

| Wer verbindet sich | Womit |
| --- | --- |
| Ihr Browser | XO Lite auf dem Host |
| Der Host | Der Webserver auf Ihrem Computer, über `http://<Computer-Adresse>:8000/` |

## Bevor Sie beginnen {#before}

- Ein Computer mit Internetzugang, um das Image einmal herunterzuladen (etwa 900 MB).
- Ein Computer im selben Netzwerk wie die Management-Schnittstelle des Hosts. Das kann derselbe Computer sein. Er braucht einen Webserver, der einfache Dateien über HTTP ausliefert: Diese Anleitung verwendet Python 3, Sie können aber auch einen anderen verwenden.
- Etwa 20 GB freier Platz im Speicher-Repository (SR) des Hosts, das die Appliance aufnehmen soll.
- Die Administrator-E-Mail-Adresse und das Passwort, die Sie für Xen Orchestra verwenden möchten. XO Lite übergibt sie bei der Bereitstellung an die Appliance, wie bei der Standardauswahl.
- Das `root`-Passwort des Hosts, für XO Lite und für eine optionale Prüfung in der Shell des Hosts.

## 1. Das Image herunterladen und prüfen {#download}

1. Laden Sie auf einem Computer mit Internetzugang [XOA-hl.xva](https://github.com/Vagrantin/build-xoa-hl/releases/download/xoa-image-20261208-6bff115/XOA-hl.xva) herunter (Image `xoa-image-20261208-6bff115`, etwa 900 MB). Behalten Sie den Dateinamen: Der Host erkennt das Format des Images an der Endung `.xva`.
2. Berechnen Sie die Prüfsumme Ihrer Kopie:

   ```bash
   sha256sum XOA-hl.xva                          # Linux
   shasum -a 256 XOA-hl.xva                      # macOS
   Get-FileHash .\XOA-hl.xva -Algorithm SHA256   # Windows PowerShell
   ```

**Prüfen:** Das Ergebnis ist `c6482402d41b7380428115cace8153305b3c51bcbf83c851dce15c94b82197d2`. Wenn es abweicht, laden Sie die Datei erneut herunter.

Dieser Link liefert das Image, mit dem diese Anleitung getestet wurde. Neuere Images finden Sie auf der Seite [Releases des XOA-HL-Images](https://github.com/Vagrantin/build-xoa-hl/releases). Jedes Release zeigt neben der Datei `XOA-hl.xva` seinen eigenen SHA-256-Wert.

## 2. Das Image im Netzwerk bereitstellen {#serve}

1. Kopieren Sie `XOA-hl.xva` auf den Computer im Netzwerk des Hosts, zum Beispiel mit einem USB-Stick.
2. Legen Sie die Datei in einen Ordner, der sonst nichts enthält. Der Webserver zeigt jede Datei in diesem Ordner dem ganzen Netzwerk.
3. Starten Sie in diesem Ordner einen Webserver auf Port 8000. Wir schlagen Python vor, weil es oft schon installiert ist, Sie können aber jeden Webserver verwenden, der einfache Dateien über HTTP ausliefert. Mit Python öffnen Sie in diesem Ordner ein Terminal und führen aus:

   ```bash
   python3 -m http.server 8000    # unter Windows: py -m http.server 8000
   ```

   Mit einem anderen Webserver oder Port passen Sie die Image-URL und die Prüfung unten entsprechend an.

4. Wenn der Computer eine Firewall hat, erlauben Sie eingehende Verbindungen auf Port 8000 nur aus Ihrem lokalen Netzwerk.
5. Ermitteln Sie die IP-Adresse dieses Computers, zum Beispiel `192.168.1.50`. Die URL Ihres Images lautet dann `http://192.168.1.50:8000/XOA-hl.xva`. Verwenden Sie die IP-Adresse statt eines Namens, denn der Host kann lokale Namen eventuell nicht auflösen.

**Prüfen:** Führen Sie in einer Root-Shell auf dem Host (Konsole oder SSH) `curl -I http://192.168.1.50:8000/XOA-hl.xva` mit Ihrer Adresse aus. Die Antwort enthält `200 OK` und zeigt die Dateigröße in `Content-Length`.

Einfaches HTTP ist nicht verschlüsselt. Verwenden Sie es nur in einem vertrauenswürdigen Management-Netzwerk und beenden Sie den Server, wenn die Bereitstellung abgeschlossen ist.

## 3. Aus XO Lite mit der eigenen URL bereitstellen {#deploy}

1. Öffnen Sie XO Lite unter `https://<Host-Adresse>` und melden Sie sich als `root` an. Wählen Sie **Deploy XOA**.
2. Wählen Sie unter **XOA Image URL** den Eintrag **Custom URL**. Geben Sie die URL Ihres Images in das angezeigte Feld ein.
3. Lassen Sie **Verify if ssl certificate is valid** eingeschaltet. Die Einstellung gilt nur für `https://`-Adressen und hat bei einer `http://`-URL keine Wirkung.
4. Wählen Sie den Speicher (20 GB erforderlich) und das Netzwerk. Geben Sie bei einer statischen Adresse DNS-Server und ein Gateway ein, die es in Ihrem Netzwerk gibt. Wenn Sie einen lokalen Zeitserver haben, tragen Sie ihn im Feld für die NTP-Server ein.
5. Füllen Sie das XOA-Administratorkonto aus und, wenn Sie SSH-Zugang möchten, das XOA-SSH-Konto.
6. Starten Sie die Bereitstellung. Lassen Sie den XO-Lite-Tab geöffnet, bis er die Adresse der Appliance anzeigt.

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="Das Formular Deploy XOA in XO Lite. Die Liste XOA Image URL oben bietet auch Custom URL an" >}}

In einem 1-Gbit/s-Netzwerk hat der Labor-Host das 900-MB-Image in etwa 20 Sekunden heruntergeladen und importiert. Danach braucht die Appliance einige Minuten für ihren ersten Start.

**Prüfen:** XO Lite zeigt die Adresse der Appliance. Fahren Sie mit [Erste Anmeldung](/docs/guides/first-login/) fort. Beenden Sie danach den Webserver mit **Strg+C**. Bewahren Sie die Datei und ihre Prüfsumme auf, falls Sie erneut bereitstellen möchten.

Spätere Updates der Appliance und des Hosts laden Pakete aus ihren Repositorys im Internet. Siehe den [Leitfaden zu Updates](/docs/guides/updates/).

## Wenn etwas schiefgeht {#troubleshooting}

| Problem | Was prüfen |
| --- | --- |
| Die Bereitstellung schlägt sofort mit einem Importfehler fehl, der `502 Bad Gateway` nennt | Der Host konnte die Datei nicht herunterladen. Prüfen Sie die URL, den Port, die Firewall und ob der Webserver noch läuft. Führen Sie die Prüfung mit `curl -I` in der Shell des Hosts aus, nicht im Browser. Auf dem Host zeigt `tail /var/log/xoa-proxy.log` die Ursache, zum Beispiel `Failed to connect to upstream`. |
| Die Standardauswahl schlägt fehl oder startet nie | Sie braucht Internetzugang für den Browser und für den Host. Verwenden Sie **Custom URL** wie oben beschrieben. |
| Eine `https://`-URL schlägt mit einem Zertifikatsfehler fehl | Verwenden Sie `http://` in einem vertrauenswürdigen lokalen Netzwerk. Schalten Sie die Zertifikatsprüfung nur für Ihren eigenen Server aus, und nur wenn Sie wissen, warum sein Zertifikat nicht vertrauenswürdig ist. |
| Der Import schlägt fehl, während eine andere Bereitstellung läuft | Der Host importiert immer nur ein Image. `/var/log/xoa-proxy.log` zeigt den Status `409`. Warten Sie, bis der andere Import beendet ist, und versuchen Sie es erneut. |
| Der Import schlägt sofort fehl und das Protokoll zeigt den Status `400` | Die URL muss mit `http://` oder `https://` beginnen. Ein Dateipfad oder ein freigegebener Ordner (SMB, NFS) funktioniert nicht. |
| Der Import ist fertig, aber XO Lite meldet, dass XOA nicht antwortet | Prüfen Sie die Werte für Netzwerk, DNS und Gateway im Formular. Folgen Sie dann [Erste Anmeldung](/docs/guides/first-login/#older-images), um die Dienste des ersten Starts über die Konsole der VM zu prüfen. |

## Nächste Schritte

[Melden Sie sich zum ersten Mal an und verbinden Sie Ihren Host](/docs/guides/first-login/).

{{< details title="Quellen" closed="true" >}}
Geprüft mit: [Image-Release `xoa-image-20261208-6bff115`](https://github.com/Vagrantin/build-xoa-hl/releases/tag/xoa-image-20261208-6bff115); [Bereitstellungsformular und Image-Auswahl in xolite-ce@ad43fa2](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/010-xoa-deploy.patch); [Beschriftungen des Formulars in derselben Version](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/en-hl.json); [Ablauf der Bereitstellung in XO Lite v0.21.0](https://github.com/vatesfr/xen-orchestra/blob/13f987ff3d34504a90b89178489e15fa2293d1b3/@xen-orchestra/lite/src/pages/xoa-deploy.vue); [URL-Prüfungen und Fehler in xoa-proxy@ffd1e24](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/handler.rs); [Download-Ablauf in derselben Version](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/stream.rs).
- [#441: Bereitstellung ohne Internet](https://github.com/Vagrantin/xcp-hl/issues/441)
{{< /details >}}
