---
title: "インターネットに接続せずに XOA-HL を展開する"
linkTitle: "インターネットなしで展開"
description: "別のコンピューターで XOA-HL のイメージをダウンロードし、ネットワークで共有して、XO Lite からカスタム URL で展開します。"
weight: 5
translationKey: xoa-manual-offline-deploy
translationStatus: draft
sourceRevision: sha256:07cc7bf65288dbb9f66d929334c8a3cb1d5655ccd43ae3915f89769930b085cc
glossaryTerms: ["appliance", "host", "sr", "vm", "xo-lite"]
---

ホストのインターネット接続が遅い場合や、接続がない場合は、このガイドを使います。別のコンピューターで XOA-HL のイメージを一度だけダウンロードし、ローカルネットワークで共有して、XO Lite の **Custom URL** で展開します。

{{< callout type="info" >}}
**対象:** イメージ `xoa-image-20261208-6bff115`（ファイル `XOA-hl.xva`）、XCP-hl 8.3 上の XO Lite `xo-lite-ce-0.21.0-40.gad43fa2` と `xoa-proxy-0.1.3.2-74.gffd1e24`（v8.3-ce56 と v8.3-ce57 で一緒にリリース）。2026-12-17 にラボのホストでテストしました。ホストはローカルネットワーク上の通常の HTTP サーバーからイメージをダウンロードして VM を作成し、アプライアンスは起動してアドレスを取得しました。このテストでは XO Lite のフォーム自体は使っていません。ラボのホストでは、コードが同じ `xoa-proxy-0.1.3.1-73.g1b44984` を使いました。ほかのバージョンでは動作が異なる場合があります。
{{< /callout >}}

## 既定の選択肢にインターネットが必要な理由 {#why}

**XOA HomeLab Edition (latest build)** を選ぶと、まずブラウザーが GitHub に最新のイメージを問い合わせます。次に、**ホスト**が GitHub からイメージをダウンロードします。インターネットに接続できないと、展開が始まらないか、ダウンロードが失敗します。

**Custom URL** を選ぶと、インターネットからは何も取得しません。ホストは、入力したアドレスからイメージをダウンロードします。そのアドレスにはホストから接続できる必要があります。ブラウザーから接続できるだけでは足りません。

| 接続する側 | 接続先 |
| --- | --- |
| ブラウザー | ホスト上の XO Lite |
| ホスト | コンピューター上の Web サーバー（`http://<コンピューターのアドレス>:8000/`） |

## 始める前に {#before}

- イメージを一度ダウンロードするための、インターネットに接続できるコンピューター（約 900 MB）。
- ホストの管理インターフェースと同じネットワークにあるコンピューター。上と同じコンピューターでもかまいません。HTTP で通常のファイルを配信する Web サーバーが必要です。このガイドでは Python 3 を使いますが、ほかの Web サーバーでもかまいません。
- アプライアンスを置くホストのストレージリポジトリ（SR）に、約 20 GB の空き容量。
- Xen Orchestra で使う管理者のメールアドレスとパスワード。既定の選択肢と同じく、XO Lite が展開時にアプライアンスへ渡します。
- ホストの `root` パスワード。XO Lite と、ホストのシェルからの任意の確認に使います。

## 1. イメージをダウンロードして確認する {#download}

1. インターネットに接続できるコンピューターで、[XOA-hl.xva](https://github.com/Vagrantin/build-xoa-hl/releases/download/xoa-image-20261208-6bff115/XOA-hl.xva)（イメージ `xoa-image-20261208-6bff115`、約 900 MB）をダウンロードします。ファイル名は変えないでください。ホストは `.xva` という拡張子でイメージの形式を判断します。
2. ダウンロードしたファイルのチェックサムを計算します。

   ```bash
   sha256sum XOA-hl.xva                          # Linux
   shasum -a 256 XOA-hl.xva                      # macOS
   Get-FileHash .\XOA-hl.xva -Algorithm SHA256   # Windows PowerShell
   ```

**確認:** 結果が `c6482402d41b7380428115cace8153305b3c51bcbf83c851dce15c94b82197d2` です。違う場合は、ファイルをもう一度ダウンロードしてください。

このリンクは、このガイドのテストに使ったイメージです。新しいイメージは [XOA-HL イメージのリリース](https://github.com/Vagrantin/build-xoa-hl/releases)のページにあります。各リリースでは、ファイル `XOA-hl.xva` の横にそのイメージの SHA-256 の値が表示されます。

## 2. イメージをネットワークで共有する {#serve}

1. `XOA-hl.xva` を、ホストと同じネットワークにあるコンピューターにコピーします。たとえば USB ドライブを使います。
2. ほかに何も入っていないフォルダーに置きます。Web サーバーは、そのフォルダーのすべてのファイルをネットワーク全体に公開します。
3. そのフォルダーで、ポート 8000 の Web サーバーを起動します。Python はすでにインストールされていることが多いのでここでは Python を使いますが、HTTP で通常のファイルを配信できる Web サーバーなら何でも使えます。Python の場合は、そのフォルダーでターミナルを開き、次を実行します。

   ```bash
   python3 -m http.server 8000    # Windows の場合: py -m http.server 8000
   ```

   ほかの Web サーバーやポートを使う場合は、イメージの URL と下の確認をそれに合わせてください。

4. コンピューターにファイアウォールがある場合は、ローカルネットワークからのポート 8000 への接続だけを許可します。
5. このコンピューターの IP アドレスを確認します（例: `192.168.1.50`）。この場合、イメージの URL は `http://192.168.1.50:8000/XOA-hl.xva` です。ホストがローカルの名前を解決できない場合があるため、名前ではなく IP アドレスを使ってください。

**確認:** ホストの root シェル（コンソールまたは SSH）で、自分のアドレスを使って `curl -I http://192.168.1.50:8000/XOA-hl.xva` を実行します。応答に `200 OK` が含まれ、`Content-Length` にファイルのサイズが表示されます。

通常の HTTP は暗号化されません。信頼できる管理ネットワークだけで使い、展開が終わったらサーバーを停止してください。

## 3. XO Lite からカスタム URL で展開する {#deploy}

1. `https://<ホストのアドレス>` で XO Lite を開き、`root` でログインします。**Deploy XOA** を選びます。
2. **XOA Image URL** で **Custom URL** を選びます。表示された欄にイメージの URL を入力します。
3. **Verify if ssl certificate is valid** はオンのままにします。この設定は `https://` のアドレスにだけ関係し、`http://` の URL には影響しません。
4. ストレージ（20 GB 必要）とネットワークを選びます。静的アドレスを使う場合は、ネットワーク上に実在する DNS サーバーとゲートウェイを入力します。ローカルの時刻サーバーがある場合は、NTP サーバーの欄に入力します。
5. XOA の管理者アカウントを入力します。SSH で接続する場合は、XOA の SSH アカウントも入力します。
6. 展開を開始します。アプライアンスのアドレスが表示されるまで、XO Lite のタブを開いたままにしてください。

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="XO Lite の Deploy XOA フォーム。上部の XOA Image URL の一覧で Custom URL も選べる" >}}

1 Gbit/s のネットワークでは、ラボのホストが 900 MB のイメージを約 20 秒でダウンロードしてインポートしました。その後、アプライアンスの初回起動に数分かかります。

**確認:** XO Lite にアプライアンスのアドレスが表示されます。続けて[初回ログイン](/docs/guides/first-login/)に進みます。そのあと **Ctrl+C** で Web サーバーを停止します。もう一度展開する可能性がある場合は、ファイルとチェックサムを保管しておきます。

アプライアンスとホストのその後のアップデートでは、インターネット上のリポジトリからパッケージをダウンロードします。[アップデートガイド](/docs/guides/updates/)を参照してください。

## うまくいかない場合 {#troubleshooting}

| 症状 | 確認すること |
| --- | --- |
| 展開がすぐに失敗し、`502 Bad Gateway` を含むインポートエラーが出る | ホストがファイルをダウンロードできませんでした。URL、ポート、ファイアウォールと、Web サーバーが動いているかを確認します。`curl -I` の確認は、ブラウザーではなくホストのシェルから実行します。ホストで `tail /var/log/xoa-proxy.log` を実行すると原因がわかります（例: `Failed to connect to upstream`）。 |
| 既定の選択肢が失敗する、または始まらない | ブラウザーとホストの両方にインターネット接続が必要です。上の手順のとおり **Custom URL** を使います。 |
| `https://` の URL が証明書エラーで失敗する | 信頼できるローカルネットワークで `http://` を使います。証明書の確認をオフにするのは、自分のサーバーで、証明書が信頼されない理由がわかっている場合だけにしてください。 |
| ほかの展開の実行中にインポートが失敗する | ホストは一度に 1 つのイメージしかインポートしません。`/var/log/xoa-proxy.log` にステータス `409` が記録されます。ほかのインポートが終わってから、もう一度試します。 |
| インポートがすぐに失敗し、ログにステータス `400` が記録される | URL は `http://` か `https://` で始まる必要があります。ファイルのパスや共有フォルダー（SMB、NFS）は使えません。 |
| インポートは終わったが、XO Lite に XOA が応答しないと表示される | フォームのネットワーク、DNS、ゲートウェイの値を確認します。次に[初回ログイン](/docs/guides/first-login/#older-images)の手順で、VM のコンソールから初回起動のサービスを確認します。 |

## 次の手順

[初めてログインしてホストを接続する](/docs/guides/first-login/)。

{{< details title="出典" closed="true" >}}
確認したソース：[イメージのリリース `xoa-image-20261208-6bff115`](https://github.com/Vagrantin/build-xoa-hl/releases/tag/xoa-image-20261208-6bff115)、[xolite-ce@ad43fa2 の展開フォームとイメージの選択肢](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/010-xoa-deploy.patch)、[同じバージョンのフォームの表示名](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/en-hl.json)、[XO Lite v0.21.0 の展開手順](https://github.com/vatesfr/xen-orchestra/blob/13f987ff3d34504a90b89178489e15fa2293d1b3/@xen-orchestra/lite/src/pages/xoa-deploy.vue)、[xoa-proxy@ffd1e24 の URL の確認とエラー](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/handler.rs)、[同じバージョンのダウンロード処理](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/stream.rs)。
- [#441: インターネットなしでの展開](https://github.com/Vagrantin/xcp-hl/issues/441)
{{< /details >}}
