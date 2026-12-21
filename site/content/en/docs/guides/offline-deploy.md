---
title: "Deploy XOA-HL without internet access"
linkTitle: "Deploy without internet"
description: "Download the XOA-HL image on another computer, serve it on your network and deploy it from XO Lite with a custom URL."
weight: 5
translationKey: xoa-manual-offline-deploy
translationStatus: source
sourceRevision: sha256:07cc7bf65288dbb9f66d929334c8a3cb1d5655ccd43ae3915f89769930b085cc
glossaryTerms: ["appliance", "host", "sr", "vm", "xo-lite"]
---

Use this guide when the host has a slow or no internet connection. You download the XOA-HL image once on another computer, share it on your local network, and deploy it from XO Lite with **Custom URL**.

{{< callout type="info" >}}
**Applies to** image `xoa-image-20261208-6bff115` (asset `XOA-hl.xva`), XO Lite `xo-lite-ce-0.21.0-40.gad43fa2` and `xoa-proxy-0.1.3.2-74.gffd1e24` on XCP-hl 8.3 (shipped together in v8.3-ce56 and v8.3-ce57). Tested on a lab host on 2026-12-17: the host downloaded the image from a plain HTTP server on the local network, created the VM, and the appliance started and got an address. The XO Lite form itself was not used in that test. The lab host ran `xoa-proxy-0.1.3.1-73.g1b44984`, which has the same code. Other versions can differ.
{{< /callout >}}

## Why the default choice needs internet {#why}

With **XOA HomeLab Edition (latest build)**, your browser first asks GitHub for the newest image. Then the **host** downloads the image from GitHub. Without internet access, deployment cannot start or the download fails.

With **Custom URL**, nothing is fetched from the internet. The host downloads the image from the address that you enter. The host must be able to reach that address. It is not enough that your browser can reach it.

| Who connects | To what |
| --- | --- |
| Your browser | XO Lite on the host |
| The host | The web server on your computer, through `http://<computer-address>:8000/` |

## Before you begin {#before}

- A computer with internet access, to download the image once (about 900 MB).
- A computer on the same network as the host management interface. It can be the same computer. It needs a web server that serves plain files over HTTP: this guide uses Python 3, but you can use another one.
- About 20 GB free on the host storage repository (SR) that will hold the appliance.
- The administrator email and password that you want for Xen Orchestra. XO Lite sends them to the appliance during deployment, as with the default choice.
- The host `root` password, for XO Lite and for an optional check from the host shell.

## 1. Download the image and check it {#download}

1. On a computer with internet access, download [XOA-hl.xva](https://github.com/Vagrantin/build-xoa-hl/releases/download/xoa-image-20261208-6bff115/XOA-hl.xva) (image `xoa-image-20261208-6bff115`, about 900 MB). Keep the file name: the host uses the `.xva` ending to recognise the image format.
2. Compute the checksum of your copy:

   ```bash
   sha256sum XOA-hl.xva                          # Linux
   shasum -a 256 XOA-hl.xva                      # macOS
   Get-FileHash .\XOA-hl.xva -Algorithm SHA256   # Windows PowerShell
   ```

**Check:** the result is `c6482402d41b7380428115cace8153305b3c51bcbf83c851dce15c94b82197d2`. If it differs, download the file again.

This link gives the image that this guide was tested with. Newer images are on the [XOA-HL image releases](https://github.com/Vagrantin/build-xoa-hl/releases) page. Each one shows its own SHA-256 value next to the `XOA-hl.xva` asset.

## 2. Share the image on your network {#serve}

1. Copy `XOA-hl.xva` to the computer on the host network, for example with a USB drive.
2. Put it in a folder that holds nothing else. The web server shows every file in that folder to the whole network.
3. Start a web server in that folder, on port 8000. We suggest Python because it is often already installed, but you can use any web server that serves plain files over HTTP. With Python, open a terminal in that folder and run:

   ```bash
   python3 -m http.server 8000    # on Windows: py -m http.server 8000
   ```

   With another web server or port, adapt the image URL and the check below.

4. If the computer has a firewall, allow incoming connections on port 8000 from your local network only.
5. Find the IP address of this computer, for example `192.168.1.50`. Your image URL is then `http://192.168.1.50:8000/XOA-hl.xva`. Use the IP address rather than a name, because the host may not resolve local names.

**Check:** in a root shell on the host (console or SSH), run `curl -I http://192.168.1.50:8000/XOA-hl.xva` with your address. The answer includes `200 OK` and shows the file size in `Content-Length`.

Plain HTTP is not encrypted. Use it only on a trusted management network, and stop the server when the deployment is finished.

## 3. Deploy from XO Lite with the custom URL {#deploy}

1. Open XO Lite at `https://<host-address>` and sign in as `root`. Select **Deploy XOA**.
2. In **XOA Image URL**, select **Custom URL**. Enter your image URL in the field that appears.
3. Leave **Verify if ssl certificate is valid** switched on. It applies only to `https://` addresses, so it has no effect on an `http://` URL.
4. Choose the **Storage** (20 GB required) and the **Network**. For a static address, enter DNS and gateway servers that exist on your network. If you have a local time server, enter it in **Custom NTP servers**.
5. Fill in the **XOA admin account** and, if you want SSH access, the **XOA SSH account**.
6. Start the deployment. Keep the XO Lite tab open until it shows the appliance address.

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="The Deploy XOA form in XO Lite. The XOA Image URL list at the top also offers Custom URL" >}}

On a 1 Gbit/s network, the lab host downloaded and imported the 900 MB image in about 20 seconds. The appliance then needs a few minutes for its first start.

**Check:** XO Lite shows the appliance address. Continue with [First sign-in](/docs/guides/first-login/). Then stop the web server with **Ctrl+C**. Keep the file and its checksum if you may deploy again.

Later updates of the appliance and of the host download packages from their repositories on the internet. See the [Updates guide](/docs/guides/updates/).

## If something goes wrong {#troubleshooting}

| Problem | What to check |
| --- | --- |
| Deployment fails at once with an import error that mentions `502 Bad Gateway` | The host could not download the file. Check the URL, the port, the firewall and that the web server is still running. Run the `curl -I` check from the host shell, not from your browser. On the host, `tail /var/log/xoa-proxy.log` shows the cause, for example `Failed to connect to upstream`. |
| The default choice fails or never starts | It needs internet access for the browser and the host. Use **Custom URL** as described above. |
| An `https://` URL fails with a certificate error | Use `http://` on a trusted local network. Switch off certificate checking only for your own server, and only if you know why its certificate is not trusted. |
| The import fails while another deployment is running | The host imports only one image at a time. `/var/log/xoa-proxy.log` shows status `409`. Wait until the other import ends, then try again. |
| The import fails at once and the log shows status `400` | The URL must start with `http://` or `https://`. A file path or a shared folder (SMB, NFS) does not work. |
| The import finished, but XO Lite shows "XOA is not responding" | Check the network, DNS and gateway values from the form. Then follow [First sign-in](/docs/guides/first-login/#older-images) to inspect the first-start services from the VM console. |

## Next steps

[Sign in for the first time and connect your host](/docs/guides/first-login/).

{{< details title="Sources" closed="true" >}}
Checked against: [image release `xoa-image-20261208-6bff115`](https://github.com/Vagrantin/build-xoa-hl/releases/tag/xoa-image-20261208-6bff115); [deploy form and image choices in xolite-ce@ad43fa2](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/010-xoa-deploy.patch); [form labels in the same version](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/en-hl.json); [deployment steps in XO Lite v0.21.0](https://github.com/vatesfr/xen-orchestra/blob/13f987ff3d34504a90b89178489e15fa2293d1b3/@xen-orchestra/lite/src/pages/xoa-deploy.vue); [URL checks and errors in xoa-proxy@ffd1e24](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/handler.rs); [download pipeline in the same version](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/stream.rs).
- [#441: deployment without internet](https://github.com/Vagrantin/xcp-hl/issues/441)
{{< /details >}}
