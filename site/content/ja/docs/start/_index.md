---
title: はじめに
weight: 1
translationKey: getting-started
---

ハイパーバイザーをインストールして XO Lite を開き、仮想マシンを管理するための XOA-HL を展開します。
{class="lead"}

<span id="start-overview"></span>

## XCP-hl とは

XCP-hl は XCP-ng 8.3 をベースにしたホームラボ向けディストリビューションです。ハードウェアに直接インストールして仮想マシンを動かします。**XO Lite** は、ホスト自身が提供する小さな管理画面です。**XOA-HL** は Xen Orchestra を実行する独立した VM で、ホストと VM を管理する Web UI を提供します。

XO Lite では、アプライアンスを次の 4 種類から選べます：**XOA HomeLab Edition**（XOA-HL、既定）、Vates 公式アプライアンス、Ronivay のイメージ、独自の XVA イメージ。このガイドでは XOA-HL を使います。違いについては[機能](/docs/features)をご覧ください。

<span id="start-requirements"></span>

## 始める前に

- XCP-ng 8.3 に対応する専用マシンを用意し、ハードウェア仮想化を有効にしてください。CPU、メモリ、ネットワークの対応状況は[アップストリームの要件](https://docs.xcp-ng.org/installation/requirements/)で確認できます。
- 使用するディスクのデータをバックアップしてください。**インストールで選択したディスクのデータは消去されます。**
- XCP-hl が自動作成する 20 GB の ISO ライブラリを使うには、インストール先ディスクに **100 GB 以上**の容量が必要です。これに加えて、VM 用の空き容量も用意してください。これより小さいディスクにもインストールできますが、その場合は ISO ライブラリのない、アップストリームと同じ構成になります。[ISO ストレージ](/docs/features#iso-storage)をご覧ください。
- 変わらない管理 IP アドレス、ゲートウェイ、DNS、NTP の設定を準備してください。固定 IP アドレスまたは DHCP 予約を使うと、ホストを見つけやすくなります。
- ホストにネットワーク接続でき、ブラウザーが使える別のコンピューターを用意してください。アプライアンスの展開時には、選択したイメージの URL にもアクセスできる必要があります。

{{< callout type="warning" >}}
XCP-hl はホームラボとテスト向けのベータ版です。リリースノートを読み、リリースごとに変更があるものと考えてください。バックアップはホスト以外の場所に保存してください。
{{< /callout >}}

<span id="start-download"></span>

## ダウンロードと検証

{{< latest-iso-download text="最新 ISO をダウンロード" shaText="SHA256 チェックサム" >}}

<span id="start-verification"></span>

### ISO を検証する

チェックサムとその署名を同じリリースからダウンロードし、下のリンクにあるプロジェクトの公開鍵を使います。鍵を信頼する前に、フィンガープリントが **2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A** であることを確認してください。この鍵の名前は、以前の名称 `XCP-ng Community Edition (Master signing key)` のままです。

{{< verify-iso >}}

イメージ書き込みツールで ISO を USB メモリに書き込むか、仮想インストールメディアとして接続します。書き込むと USB メモリのデータは消去されます。選択したデバイスが正しいか確認してください。

<span id="start-quick-start"></span>

## クイックスタート

<span id="start-install"></span>

### 1 · XCP-hl をインストールする

以下は **1 台のホストで始めるホームラボ向けの基本構成**です。著者の [XCP-ng 初回インストール記事](https://www.xcp-hl.org/blog/20260107/xcp-ng-first-install.html)を基にしています。ディスク、ストレージ、ネットワークの設定は用途に合わせて調整してください。写真はアップストリームの XCP-ng 8.3 のもので、XCP-hl では表示が異なる場合があります。その他の選択肢は[アップストリームのインストールガイド](https://docs.xcp-ng.org/installation/install-xcp-ng/)をご覧ください。

1. **インストーラーを起動してキーボード配列を選びます。** インストールの警告とライセンス契約を読んでから進んでください。

   {{< screenshot src="install/keyboard.jpg" alt="インストーラーのキーボード配列選択" >}}

2. **システム用ディスクと VM 用ディスクを選びます。** デバイス名と容量を確認してください。インストール用 USB メモリや、データを残したいディスクを選ばないでください。

   {{< screenshot src="install/system-disk.jpg" alt="システム用ディスクの選択" >}}
   {{< screenshot src="install/vm-disk.jpg" alt="仮想マシン用ディスクの選択" >}}

3. **ストレージの種類を選びます。** ホームラボでは、まず EXT（シンプロビジョニング）を選ぶのが実用的です。仮想ディスクは、データを書き込んだ分だけ容量を使います。LVM では、割り当てた容量をあらかじめ確保します。用途に合わせて選び、どちらの場合も空き容量を監視してください。

   {{< screenshot src="install/storage-type.jpg" alt="EXT または LVM ストレージの選択" >}}

4. **インストール元に Local media を選びます。** メディアの検証が表示されたら実行してください。ダウンロードしたファイルや USB メモリの破損が疑われる場合は、特に重要です。

   {{< screenshot src="install/source.jpg" alt="インストール元として Local media を選択" >}}

5. **root パスワードを設定して保管します。** XO Lite へのログインと、Xen Orchestra からホストへの接続に使います。

   {{< screenshot src="install/password.jpg" alt="ホストの root パスワード設定" >}}

6. **管理ネットワークと DNS を設定します。** 固定 IP アドレスまたは DHCP 予約を使います。VLAN は、ネットワークで必要な場合だけ設定してください。ホスト名と、ホストから到達できる DNS サーバーを入力します。

   {{< screenshot src="install/network.jpg" alt="管理 IP アドレスとゲートウェイの設定" >}}
   {{< screenshot src="install/dns.jpg" alt="ホスト名と DNS サーバーの設定" >}}

7. **タイムゾーンと NTP サーバーを設定し、内容を確認します。** ホストが公開 NTP サーバーにアクセスできない場合は、内部の NTP サーバーを使ってください。インストールを開始する前に、選択したディスクをもう一度確認します。

   {{< screenshot src="install/ntp.jpg" alt="時刻同期の設定" >}}
   {{< screenshot src="install/confirm.jpg" alt="インストール前の最終確認" >}}

8. **インストールが完了したら、メディアを取り外して再起動します。** ホストのコンソールに表示される管理アドレスを控えてください。

   {{< screenshot src="install/complete.jpg" alt="インストール完了、再起動の準備" >}}

<span id="start-open-xo-lite"></span>

### 2 · XO Lite を開く

ブラウザーで `https://<ホストのIPアドレス>` を開きます。最初は自己署名証明書が使われるため、接続先が自分のホストであることを確認してから受け入れてください。インストール時に設定したパスワードを使い、`root` でログインします。

XO Lite はホスト自身が提供するため、XO Lite 用の VM を別にインストールする必要はありません。

<span id="start-deploy-xoa"></span>

### 3 · XOA を展開する

XO Lite の **Deploy XOA** をクリックし、**XOA HomeLab Edition (latest build)** を選びます。フォームに表示されるネットワークと展開の項目を入力します。選択したイメージと認証情報を確認してから、展開を開始してください。アプライアンス VM が起動し、アドレスを取得するまで待ちます。既定のパスワードが設定されている場合は、初回ログイン時に変更してください。

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="XO Lite の Deploy XOA フォーム。イメージに XOA HomeLab Edition を選択した状態" >}}

ホストは選択したイメージをダウンロードし、そこからアプライアンス VM を作成します。イメージは展開時に取得されるため、そのバージョンは ISO のバージョンに左右されません。

ホストの設置場所でインターネットに接続できない場合は、ローカルネットワークで配信したイメージを使って[インターネットに接続せずに XOA-HL を展開](/docs/guides/offline-deploy/)できます。

<span id="start-connect-host"></span>

### 4 · XO をホストに接続する

ブラウザーで XOA-HL アプライアンスのアドレスを開きます。Xen Orchestra の `Settings → Servers → Add server` でホストのアドレスと root の認証情報を入力し、接続を確認してください。アプライアンスのアドレスは、ホストの XO Lite のアドレスとは別です。

{{< screenshot src="guides/settings-servers.png" alt="Settings の Servers：ホストを追加するフォームと接続済みホストの行" >}}

接続できたら、Xen Orchestra でホストとストレージを確認します。次に、インストール用の ISO を ISO ライブラリにアップロードし、最初の VM を作成します。

<span id="start-updates"></span>

### 5 · 最新の状態に保つ

ホストの更新とアプライアンスの更新は別の操作です。XCP-hl の更新にはホストの **Patches** タブを、XOA-HL の更新には **Settings → XOA-HL Updates** を使います。どちらの操作も、始める前に[アップデートガイド](/docs/guides/updates)を読んでください。

<span id="start-architecture"></span>

## アーキテクチャの概要

{{< architecture >}}

ブラウザーからは、**ホスト上の XO Lite** に直接接続するか、**XOA-HL VM 内の Xen Orchestra** に接続します。XOA-HL は XAPI を通じてホストを管理します。ほかのゲスト VM は XOA-HL の中ではなく、XOA-HL と並んで動作します。

<span id="start-components"></span><span id="start-license"></span>

## ライセンス

XCP-hl は **AGPL-3.0** ライセンスで公開されており、XCP-ng と Xen Orchestra を基にしています。独立したコミュニティプロジェクトです。Vates SAS および XCP-ng プロジェクトとは提携しておらず、承認やサポートも受けていません。
