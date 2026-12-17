---
title: xoa-proxy
weight: 1
translationKey: xoa-proxy
aliases: ["/de/developers/xoa-proxy.html"]
---

Rust-HTTP-/HTTPS-Proxy, der ein XOA-Image als Stream an XAPI überträgt.
{class="lead"}

**Repository:** [Vagrantin/xoa-proxy](https://github.com/Vagrantin/xoa-proxy)
· Sprache: Rust · Lizenz: AGPL-3.0

## Zweck {#purpose}

`VM.import` von XAPI kann nur eine unkomprimierte XVA-Datei über einfaches HTTP lesen. Es erreicht keine HTTPS-Quelle und kann kein gzip-komprimiertes Image lesen. Manche XOA-Images, etwa das von Ronivay, sind gzip-Dateien, die nur über HTTPS verfügbar sind.

xoa-proxy läuft auf dem Host (dom0) und schließt diese Lücke. Es lädt das Image über HTTP oder HTTPS herunter, auch von Servern mit selbstsignierten Zertifikaten, entpackt gzip während der Übertragung und gibt einen einfachen XVA-Stream an XAPI weiter. So kann XO Lite CE ein XOA-Image von GitHub, aus einer anderen öffentlichen Quelle oder von einem Server im lokalen Netzwerk bereitstellen.

Diese Seite beschreibt xoa-proxy im Commit [`ffd1e24`](https://github.com/Vagrantin/xoa-proxy/tree/ffd1e24), ausgeliefert als `xoa-proxy-0.1.3.2-74.gffd1e24` in v8.3-ce56 und v8.3-ce57.

---

## Aufbau {#design}

### Technologieentscheidungen {#technology-choices}

| Entscheidung | Begründung |
|---|---|
| **Rust** | Speichersicherheit für einen Prozess, der in dom0 läuft |
| **tokio und axum** | Asynchroner HTTP-Server, der große Images streamt, ohne sie im Speicher zu halten |
| **reqwest mit rustls** | HTTPS ohne OpenSSL, damit das Binary ein statischer musl-Build sein kann, der nicht vom alten OpenSSL in dom0 abhängt |

### Anfrageablauf {#request-flow}

```
XO Lite CE (Browser)
    │  VM.import, url = http://127.0.0.1:9001/image.xva?src=<Image-URL>
    ▼
XAPI auf dem Host
    │  HTTP GET http://127.0.0.1:9001/image.xva?src=<Image-URL>
    ▼
xoa-proxy auf dem Host (127.0.0.1:9001)
    │  Erkennt das Format (Dateiendung, HEAD-Anfrage, falls unbekannt)
    │  Lädt das Image über HTTP oder HTTPS herunter
    │  Entpackt gzip bei Bedarf während der Übertragung
    ▼
XAPI VM.import
    │  Schreibt die Datenträger auf das gewählte SR
    ▼
XOA-VM erstellt
```

Das Image lädt der Host herunter, nicht der Browser. Die Image-URL muss daher vom Host aus erreichbar sein. Wie Sie von einem Server im lokalen Netzwerk bereitstellen, steht unter [XOA-HL ohne Internetzugang bereitstellen](/docs/guides/offline-deploy/).

### HTTP und HTTPS {#http-vs-https}

xoa-proxy unterstützt beim Abrufen des XOA-Images sowohl HTTP als auch HTTPS (einschließlich selbstsignierter Zertifikate). Während des Downloads werden gzip-komprimierte Images direkt entpackt, sodass XAPI immer einen unkomprimierten XVA-Stream erhält. Es werden nur Quell-URLs mit `http://` und `https://` angenommen; jedes andere Schema erhält eine HTTP-400-Antwort.

Die Zertifikatsprüfung für HTTPS-Quellen wird pro Anfrage mit dem Parameter `verify_ssl` festgelegt. Sie ist standardmäßig aktiv. XO Lite CE hängt `verify_ssl=false` an, wenn der Schalter **Verify if ssl certificate is valid** ausgeschaltet ist.

Die Übergabe an XAPI über `VM.import` erfolgt bewusst über HTTP/1.0, weil XAPI keine Chunked-Transfer-Kodierung (eine HTTP/1.1-Funktion) unterstützt. HTTP/1.1-Framing würde den Import beschädigen. Der Proxy behandelt diese Einschränkung intern; Aufrufer müssen nichts konfigurieren.

Es kann immer nur ein Import gleichzeitig laufen. Eine zweite Anfrage während eines Imports erhält eine HTTP-409-Antwort. Ein fehlgeschlagener Download erhält eine HTTP-502-Antwort. Fehler werden in `/var/log/xoa-proxy.log` geschrieben.

---

## Codestruktur {#code-structure}

```
xoa-proxy/
├── src/
│   ├── main.rs        ← Einstiegspunkt, Logging, geordnetes Beenden
│   ├── lib.rs         ← Routen (/image.xva)
│   ├── config.rs      ← Einstellungen aus Umgebungsvariablen
│   ├── lifecycle.rs   ← systemd-Socket-Aktivierung und Beenden bei Leerlauf
│   ├── state.rs       ← gemeinsamer Zustand: zwei HTTP-Clients und die Import-Sperre
│   ├── stream.rs      ← Download-Pipeline und Formatbehandlung
│   ├── handler.rs     ← Anfrage-Handler
│   └── error.rs       ← wandelt Fehler in HTTP-Antworten um
├── tests/             ← Integrationstests
├── packaging/         ← systemd-Socket- und Service-Units, logrotate, Preset
└── SPECS/             ← RPM-Spec
```

---

## Build {#building}

Alle Builds laufen in GitHub Actions. `.github/workflows/xoa-proxy.yml` erstellt das statische `x86_64-unknown-linux-musl`-Binary und das signierte RPM. Das Binary hängt von keinen gemeinsam genutzten Bibliotheken ab und läuft daher in der dom0-Umgebung von XCP-ng.

---

## Betrieb bei Bedarf {#on-demand-operation}

Das RPM aktiviert die systemd-Unit `xoa-proxy.socket`, die auf `127.0.0.1:9001` lauscht. Beim Booten läuft kein Proxy-Prozess. Die erste Verbindung startet `xoa-proxy.service`. Der Proxy beendet sich 60 Sekunden nach dem Ende der letzten Anfrage, auch bei fehlgeschlagenen oder abgebrochenen Importen, und der Socket lauscht weiter für die nächste Bereitstellung.

`xoa-proxy.socket` sollte `active` sein. Ein `inactive` `xoa-proxy.service` ist zwischen Bereitstellungen normal. Um den Zugang zur Bereitstellung zu sperren, stoppen Sie **beide** Units; wenn Sie nur den Service stoppen, bleibt die Aktivierung eingeschaltet:

```bash
systemctl is-active xoa-proxy.socket
systemctl stop xoa-proxy.socket xoa-proxy.service
systemctl start xoa-proxy.socket
```

---

## Konfiguration {#configuration}

| Einstellung | Standard | Änderung |
|---|---|---|
| Listen-Adresse | `127.0.0.1:9001` | systemd-Socket-Drop-in (`ListenStream=`) |
| Endpunkt | `/image.xva?src=<URL>`, optional `&verify_ssl=false` | Fest |
| Wartezeit bis zum Beenden bei Leerlauf | 60 Sekunden | `XOA_PROXY_IDLE_SECONDS` in einem Service-Drop-in |
| Logdatei | `/var/log/xoa-proxy.log` | Fest |

Ändern Sie den Listen-Port auf einem XCP-hl-Host nicht. XO Lite CE verwendet immer Port 9001, daher funktioniert die Bereitstellung nicht mehr, wenn der Proxy auf einem anderen Port lauscht. Im Socket-Modus ändern die Umgebungsvariablen `XOA_PROXY_BIND` und `XOA_PROXY_PORT` den Listener nicht; sie gelten nur, wenn das Binary ohne systemd läuft.

---

## GPG-Signierung {#gpg-signing}

Das `xoa-proxy`-RPM wird mit dem **RPM-Signatur-Unterschlüssel** des XCP-hl-Schlüsselpaars signiert. Derselbe Unterschlüssel signiert auch die RPMs `xo-lite-ce` und `xcp-hl-release`: Ein gemeinsamer Unterschlüssel wird für alle drei RPMs verwendet.

Das Projekt veröffentlicht seinen gemeinsamen [öffentlichen Schlüssel](https://www.xcp-hl.org/xcp-ng-ce-public.asc) im Wurzelverzeichnis der Produktionswebsite. Prüfen Sie vor dem Import den Fingerabdruck des Hauptschlüssels. Die folgenden Befehle benötigen eine RPM-Implementierung mit Unterstützung für Signatur-Unterschlüssel. XCP-ng 8.3 Dom0 verwendet das ältere RPM 4.11; installierte Hosts prüfen stattdessen signierte Repository-Metadaten mit `repo_gpgcheck=1`. Behalten Sie die Repository-Einstellungen aus [Updates](/docs/guides/updates) unverändert bei.

So prüfen Sie das RPM lokal:

```bash
curl -fLO https://www.xcp-hl.org/xcp-ng-ce-public.asc
gpg --show-keys --with-fingerprint xcp-ng-ce-public.asc
# 2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A
rpm --import xcp-ng-ce-public.asc
rpm --checksig xoa-proxy-*.rpm
```

---

## Integration mit XO Lite CE {#integration-with-xo-lite-ce}

Der Bereitstellungs-Patch in [`xolite-ce`](/docs/components/xolite-ce) (`010-xoa-deploy.patch`) setzt den Proxy-Port auf 9001. Für die Quellen XOA-HL, Ronivay und **Custom URL** ruft er `VM.import` mit `http://127.0.0.1:9001/image.xva?src=<Image-URL>` auf. Auf dieser Adresse lauscht `xoa-proxy.socket`. Das Vates-Image wird wie im ursprünglichen XO Lite direkt importiert, ohne den Proxy.

---

## Tests {#testing}

`.github/workflows/check-rust.yml` läuft bei Pull Requests. Der Workflow führt die Unit- und Integrationstests aus, testet den echten systemd-Socket-Lebenszyklus und vergleicht den CPU- und Speicherverbrauch vor und nach der Änderung mit einem synthetischen Upstream-Server.

---

## Mitarbeit {#contributing}

Um ein Problem zu melden oder eine Änderung vorzuschlagen, erstellen Sie ein Issue unter [Vagrantin/xcp-hl](https://github.com/Vagrantin/xcp-hl/issues).
