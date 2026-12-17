---
title: xoa-proxy
weight: 1
translationKey: xoa-proxy
aliases: ["/developers/xoa-proxy.html"]
---

Rust HTTP/HTTPS proxy that streams an XOA image to XAPI.
{class="lead"}

**Repository:** [Vagrantin/xoa-proxy](https://github.com/Vagrantin/xoa-proxy)
· Language: Rust · License: AGPL-3.0

## Purpose

XAPI's `VM.import` can only read an uncompressed XVA file over plain HTTP. It cannot reach an HTTPS source and cannot read a gzip-compressed image. Some XOA images, such as Ronivay's, are gzip files that are only available over HTTPS.

xoa-proxy runs on the host (dom0) and closes that gap. It downloads the image over HTTP or HTTPS, including from servers with self-signed certificates, decompresses gzip on the fly, and passes a plain XVA stream to XAPI. XO Lite CE can then deploy an XOA image from GitHub, from another public source, or from a server on your local network.

This page describes xoa-proxy at commit [`ffd1e24`](https://github.com/Vagrantin/xoa-proxy/tree/ffd1e24), shipped as `xoa-proxy-0.1.3.2-74.gffd1e24` in v8.3-ce56 and v8.3-ce57.

---

## Design

### Technology choices

| Choice | Rationale |
|---|---|
| **Rust** | Memory safety for a process that runs in dom0 |
| **tokio and axum** | Asynchronous HTTP server that streams large images without holding them in memory |
| **reqwest with rustls** | HTTPS without OpenSSL, so the binary can be a static musl build that does not depend on the old OpenSSL in dom0 |

### Request flow

```
XO Lite CE (browser)
    │  VM.import, url = http://127.0.0.1:9001/image.xva?src=<image URL>
    ▼
XAPI on the host
    │  HTTP GET http://127.0.0.1:9001/image.xva?src=<image URL>
    ▼
xoa-proxy on the host (127.0.0.1:9001)
    │  Detects the format (file name ending, HEAD request if unknown)
    │  Downloads the image over HTTP or HTTPS
    │  Decompresses gzip on the fly when needed
    ▼
XAPI VM.import
    │  Writes the disks to the chosen SR
    ▼
XOA VM created
```

The host downloads the image, not the browser. The image URL must therefore be reachable from the host. To deploy from a server on your local network, see [Deploy XOA-HL without internet access](/docs/guides/offline-deploy/).

### HTTP vs HTTPS

xoa-proxy supports both HTTP and HTTPS (including self-signed certificates) when it fetches the upstream XOA image. During the download, gzip-compressed images are decompressed on the fly, so XAPI always receives a raw, uncompressed XVA stream. Only `http://` and `https://` source URLs are accepted; any other scheme gets an HTTP 400 answer.

Certificate checking for HTTPS sources is set for each request with the `verify_ssl` query parameter. It is on by default. XO Lite CE adds `verify_ssl=false` when the **Verify if ssl certificate is valid** switch is off.

The handoff to XAPI through `VM.import` is deliberately served over HTTP/1.0, because XAPI does not support chunked transfer encoding (an HTTP/1.1 feature). HTTP/1.1 framing would corrupt the import. The proxy handles this internally; callers do not need to configure anything.

Only one import can run at a time. A second request during an import gets an HTTP 409 answer. A failed download gets an HTTP 502 answer. Errors are written to `/var/log/xoa-proxy.log`.

---

## Code structure

```
xoa-proxy/
├── src/
│   ├── main.rs        ← entry point, logging, graceful shutdown
│   ├── lib.rs         ← route setup (/image.xva)
│   ├── config.rs      ← settings from environment variables
│   ├── lifecycle.rs   ← systemd socket activation and idle exit
│   ├── state.rs       ← shared state: two HTTP clients and the import lock
│   ├── stream.rs      ← download pipeline and format handling
│   ├── handler.rs     ← request handlers
│   └── error.rs       ← maps errors to HTTP answers
├── tests/             ← integration tests
├── packaging/         ← systemd socket and service units, logrotate, preset
└── SPECS/             ← RPM spec
```

---

## Building

All builds run in GitHub Actions. `.github/workflows/xoa-proxy.yml` builds the static `x86_64-unknown-linux-musl` binary and the signed RPM. The binary has no shared library dependencies, so it runs in the XCP-ng dom0 environment.

---

## On-demand operation

The RPM enables the systemd unit `xoa-proxy.socket`, which listens on `127.0.0.1:9001`. No proxy process runs at boot. The first connection starts `xoa-proxy.service`. The proxy exits 60 seconds after the last request ends, including failed or cancelled imports, and the socket keeps listening for the next deployment.

`xoa-proxy.socket` should be `active`. An `inactive` `xoa-proxy.service` is normal between deployments. To stop deployment access, stop **both** units; stopping only the service leaves activation enabled:

```bash
systemctl is-active xoa-proxy.socket
systemctl stop xoa-proxy.socket xoa-proxy.service
systemctl start xoa-proxy.socket
```

---

## Configuration

| Setting | Default | How to change |
|---|---|---|
| Listen address | `127.0.0.1:9001` | systemd socket drop-in (`ListenStream=`) |
| Endpoint | `/image.xva?src=<URL>`, optional `&verify_ssl=false` | Fixed |
| Idle exit delay | 60 seconds | `XOA_PROXY_IDLE_SECONDS` in a service drop-in |
| Log file | `/var/log/xoa-proxy.log` | Fixed |

Do not change the listen port on an XCP-hl host. XO Lite CE always uses port 9001, so deployment stops working if the proxy listens elsewhere. In socket mode, the `XOA_PROXY_BIND` and `XOA_PROXY_PORT` environment variables do not change the listener; they only apply when the binary runs without systemd.

---

## GPG signing

The `xoa-proxy` RPM is signed with the **RPM signing subkey** of the
XCP-hl keypair. The same subkey also signs the `xo-lite-ce` and
`xcp-hl-release` RPMs: there is one shared subkey for all three RPMs.

The project publishes its shared [public key](https://www.xcp-hl.org/xcp-ng-ce-public.asc)
at the production site root. Verify the master fingerprint before importing it.
The commands below require an RPM implementation that supports signing subkeys.
XCP-ng 8.3 Dom0 uses older RPM 4.11; installed hosts instead validate signed
repository metadata with `repo_gpgcheck=1`. Keep the repository settings in
[Updates](/docs/guides/updates) unchanged.

To verify the RPM locally:

```bash
curl -fLO https://www.xcp-hl.org/xcp-ng-ce-public.asc
gpg --show-keys --with-fingerprint xcp-ng-ce-public.asc
# 2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A
rpm --import xcp-ng-ce-public.asc
rpm --checksig xoa-proxy-*.rpm
```

---

## Integration with XO Lite CE

The deploy patch in [`xolite-ce`](/docs/components/xolite-ce) (`010-xoa-deploy.patch`) sets the proxy port to 9001. For the XOA-HL, Ronivay and **Custom URL** sources, it calls `VM.import` with `http://127.0.0.1:9001/image.xva?src=<image URL>`. This is the address `xoa-proxy.socket` listens on. The Vates image is imported directly, without the proxy, as in upstream XO Lite.

---

## Testing

`.github/workflows/check-rust.yml` runs on pull requests. It runs the unit and integration tests, tests the real systemd socket lifecycle, and compares CPU and memory use before and after the change with a synthetic upstream server.

---

## Contributing

To report a problem or suggest a change, open an issue on
[Vagrantin/xcp-hl](https://github.com/Vagrantin/xcp-hl/issues).
