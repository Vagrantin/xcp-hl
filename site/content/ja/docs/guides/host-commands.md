---
title: "XO Lite 利用者向けホストコマンド集"
linkTitle: "ホストコマンド"
description: "ホストのコンソールで使える、コピーしてそのまま使える xe コマンドです。UUID の確認、ISO の追加、VM の管理、VM とディスクの安全な削除、ホストとネットワークの確認を扱います。"
weight: 93
translationKey: xoa-manual-host-commands
translationStatus: reviewed
sourceRevision: sha256:706498862a63c24c31543f1f8567e020e8d7b69079b008a35e6f5c339a24f017
glossaryTerms: ["host", "sr", "vm", "snapshot", "xo-lite"]
---

XOA-HL がない場合、XO Lite にはまだ画面がない作業があります。ISO ファイルの追加、既存の VM への CD の挿入、CPU やメモリの変更、ディスクの追加、スナップショットへの復元です。このページでは、これらの作業のコマンドを説明します。コマンドはホストのコンソールで、`root` ユーザーとして入力します。

{{< callout type="info" >}}
**対象:** XCP-ng 8.3 ベースの XCP-hl ホストで、XO Lite CE `0.21.0-40` と `xcp-hl-release` `0.0.5` を使うもの（ISO リリース `v8.3-ce56` と `v8.3-ce57` に含まれていたパッケージ）。コマンドの書式は、2026-12-17 に XCP-ng 8.3.0 の検証用ホストで、`xe help` と読み取り専用の一覧コマンドを使って確認しました。設定を変更するコマンドは、このページのためには実行していません。ただし削除のコマンドは、2026-12-20 に使い捨ての VM で実行しました。まずテスト用 VM で練習してください。
{{< /callout >}}

## 始める前に {#before-you-begin}

- **コンソールを開きます。** XO Lite でホストを選び、**コンソール** タブを開きます。`root` として SSH でホストに接続できる場合は、SSH クライアントのほうが便利です。コマンドを貼り付けられます。
- **仮の値を置き換えます。** `<vm-uuid>` や `<sr-uuid>` など、山かっこで囲んだ値を自分の値に置き換えます。山かっこは入力しません。
- **VM を必ず指定します。** VM のコマンドには、必ず `uuid=<vm-uuid>` を付けます。`xe help` の説明によると、VM を選ぶ条件がないコマンドは、すべての VM に対して実行されます。
- **コマンドは 1 つずつ入力します。** 結果を読んでから、次のコマンドを入力します。多くのコマンドは、成功すると何も表示しないか、UUID だけを表示します。

## できることは XO Lite で行う {#xo-lite-first}

XO Lite は変更内容を画面に表示するので、間違いが起きにくくなります。画面がない作業にだけコマンドを使ってください。

| 作業 | XO Lite `0.21.0` での操作 | このページのコマンド |
| --- | --- | --- |
| VM の起動、シャットダウン、再起動 | VM のページの **Change state** メニュー | [起動、停止、再起動](#vm-power) |
| スナップショットの作成 | VM のページの **More actions** メニュー、**スナップショット** | [スナップショット](#vm-snapshots) |
| ISO から VM を作成 | プールのページの **New VM**、**ISO/DVD** 欄 | このページでは扱いません |
| 既存の VM への CD の挿入と取り出し | 画面なし（VM の **ストレージ** タブはまだ使えません） | [ISO の挿入と取り出し](#vm-cd) |
| vCPU とメモリの変更 | 画面なし（VM の **システム** タブは値を表示するだけです） | [vCPU とメモリの変更](#vm-resources) |
| ディスクの追加、スナップショットへの復元、ISO ファイルの追加 | 画面なし | このページ |
| ホストのメモリとネットワークの確認 | ホストの **ダッシュボード** と **ネットワーク** タブ | [ホストとネットワーク](#host-network) |
| VM の削除 | **仮想マシン** の一覧で VM を選び、**Delete** を選びます。ディスクは SR に残ります（[#452](https://github.com/Vagrantin/xcp-hl/issues/452)） | [VM とディスクの削除](#delete) |

## UUID を調べる {#find-uuids}

多くのコマンドには、対象の UUID が必要です。`params=` で表示する項目を選んで、一覧を表示します。

```bash
xe vm-list is-control-domain=false params=uuid,name-label,power-state
xe sr-list params=uuid,name-label,type,content-type
xe host-list params=uuid,name-label,address
xe network-list params=uuid,name-label,bridge
```

`--minimal` を付けると、項目名なしで値だけをカンマ区切りで表示します。項目は 1 つだけ指定してください。結果をシェル変数に入れておくと、長い UUID を入力し直す必要がありません。

```bash
xe vm-list name-label="My test VM" params=uuid --minimal
VM=$(xe vm-list name-label="My test VM" params=uuid --minimal)
echo "$VM"
```

名前は大文字と小文字も含めて完全に一致する必要があります。`echo` でカンマ区切りの UUID が 2 つ表示された場合は、同じ名前の VM が 2 つあります。その場合は `xe vm-list` から正しい UUID をコピーしてください。この後は、`uuid=<vm-uuid>` の代わりに `uuid=$VM` と書けます。コンソールを閉じると、変数は消えます。

`xe vm-list` は、スナップショットとテンプレートを表示しません。`is-control-domain=false` を付けると、ホスト自身の制御ドメインが表示されなくなります。

## ISO ファイルを追加する {#iso-library}

ISO ライブラリは、インストール用のイメージを置く SR（ストレージリポジトリ）です。VM は、ここにある ISO を CD として読み込みます。

### ISO ライブラリを探す {#find-iso-library}

```bash
xe sr-list content-type=iso params=uuid,name-label,type
xe sr-list other-config:xcp-hl-managed=iso-store params=uuid --minimal
df -h /var/opt/xen/xcp-hl-iso
```

100 GB 以上のディスクに XCP-hl の ISO からインストールしたホストには、**XCP-HL ISO library** という内蔵ライブラリがあります。`/var/opt/xen/xcp-hl-iso` にマウントされた 20 GB のパーティションです。2 番目のコマンドは、その UUID を表示します。何も表示されない場合、このホストには内蔵ライブラリがありません。[内蔵ライブラリがない場合](#no-iso-library)を参照してください。

**XCP-ng Tools** にはゲストツールが入っています。**DVD drives** はホストの物理ドライブです。どちらにも自分のファイルを置かないでください。

### 内蔵ライブラリに ISO をコピーする {#copy-iso}

次のどちらかの方法でファイルをコピーします。

- **別のコンピューターから**コピーします。ホストに SSH で接続できる必要があります。別のコンピューター（Linux、macOS、または Windows 10 以降のターミナル）で実行します。

  ```bash
  scp ./debian-13.2.0-amd64-netinst.iso root@<host-ip>:/var/opt/xen/xcp-hl-iso/
  ```

- **インターネットから**ダウンロードします。ホストがインターネットに接続できる場合だけです。配布元のサイトにあるダウンロード URL を使い、ホストで実行します。

  ```bash
  cd /var/opt/xen/xcp-hl-iso
  curl -fLO https://<vendor-site>/<file>.iso
  ```

次に、ホストで次の操作をします。

1. 配布元が公開しているチェックサムと比べます。

   ```bash
   sha256sum /var/opt/xen/xcp-hl-iso/<file>.iso
   ```

2. ライブラリを再スキャンして、XCP-ng に新しいファイルを認識させます。

   ```bash
   xe sr-scan uuid=<iso-sr-uuid>
   ```

3. VM で使える ISO ファイルの一覧を表示します。

   ```bash
   xe cd-list
   ```

**確認:** ファイル名が `xe cd-list` と、XO Lite の **New VM** フォームの **ISO/DVD** 欄に表示されます。

ファイルは、ライブラリのフォルダーにだけコピーしてください。ISO を `/root`、`/tmp`、そのほかのホストのシステムディスク上のフォルダーにコピーしてはいけません。システムディスクは小さく、いっぱいになるとホストが正常に動かなくなることがあります。

ISO を削除するときは、まず `xe vbd-list type=CD empty=false params=vm-name-label,vdi-name-label` で、どの VM も使っていないことを確認します。次に、ファイルを削除して再スキャンします。

```bash
rm /var/opt/xen/xcp-hl-iso/<file>.iso
xe sr-scan uuid=<iso-sr-uuid>
```

### 内蔵ライブラリがない場合 {#no-iso-library}

ホストのシステムパーティションは約 18 GB しかなく、ホストはこの領域をログや更新に使います。ISO ファイルでいっぱいにしないでください。ライブラリの置き場所は、次の順番で選びます。

1. **NAS や別のサーバーの NFS 共有または SMB 共有。** ISO ファイルがホストの外に置かれます。
2. **ホストの空きディスク。** ISO ファイル専用にします。
3. **システムディスク上のフォルダー。** ほかに方法がない場合だけ、小さな ISO を 1 つずつ使います。インストールが終わったら、ISO を削除します。

**NFS 共有。** サーバーとエクスポートのパスを置き換えます。

```bash
xe sr-create host-uuid=<host-uuid> name-label="NFS ISO library" type=iso content-type=iso shared=true device-config:location=<nfs-server>:/<export-path>
```

**SMB 共有。** パスワードは画面に表示され、シェルの履歴に残り、SR の設定にも保存されます。この共有を読み取ることしかできないアカウントを使ってください。

```bash
xe sr-create host-uuid=<host-uuid> name-label="SMB ISO library" type=iso content-type=iso shared=true device-config:location=//<server>/<share> device-config:type=cifs device-config:username=<user> device-config:cifspassword=<password>
```

この 2 つのコマンドは、Xen Orchestra が NFS や SMB の ISO ライブラリを作るときに送る設定と同じものを使います。このページのために検証用ホストで実行してはいません。ISO ファイルは自分のコンピューターから共有にコピーし、新しい SR で `xe sr-scan` を実行します。

**空きディスク。** `mkfs.ext4` はディスク全体を消去します。`lsblk` でそのディスクにパーティション、`FSTYPE`、`MOUNTPOINT` のどれも表示されず、XO Lite でもストレージとして表示されていない場合だけ使ってください。次のコマンドの `/dev/sdb` は例です。自分のディスクに置き換えてください。

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,MOUNTPOINT
mkfs.ext4 -L isolib /dev/sdb
mkdir -p /var/opt/xen/isolib
echo 'LABEL=isolib /var/opt/xen/isolib ext4 defaults,nofail 0 2' >> /etc/fstab
mount /var/opt/xen/isolib
df -h /var/opt/xen/isolib
```

次に、そのフォルダーにライブラリを作ります。システムディスク上のフォルダーを使う場合は、`/var/opt/xen/iso-small` などのフォルダーを `mkdir -p` で作ってから、同じコマンドでそのフォルダーを指定します。

```bash
xe sr-create host-uuid=<host-uuid> name-label="Local ISO library" type=iso content-type=iso shared=false device-config:location=/var/opt/xen/isolib device-config:legacy_mode=true
```

このコマンドは、新しい SR の UUID を表示します。ISO ファイルは、[ISO をコピーする](#copy-iso)と同じ方法で、`/var/opt/xen/xcp-hl-iso` を自分のフォルダーに置き換えてコピーします。次にホストを再起動した後、`df -h /var/opt/xen/isolib` でディスクが再びマウントされていることを確認します。

## VM を管理する {#vm-commands}

### 起動、停止、再起動 {#vm-power}

```bash
xe vm-start uuid=<vm-uuid>
xe vm-shutdown uuid=<vm-uuid>
xe vm-reboot uuid=<vm-uuid>
xe vm-list uuid=<vm-uuid> params=name-label,power-state
```

`vm-shutdown` と `vm-reboot` は、ゲスト OS に正常なシャットダウンを求めます。ゲストが応答しない場合、処理は終わりません。そのときだけ、強制的に実行します。

```bash
xe vm-shutdown uuid=<vm-uuid> --force
xe vm-reboot uuid=<vm-uuid> --force
```

強制停止は、電源ケーブルを抜くのと同じです。ゲストが保存していないデータは失われます。

### ISO の挿入と取り出し {#vm-cd}

```bash
xe cd-list
xe vm-cd-list uuid=<vm-uuid>
xe vm-cd-insert uuid=<vm-uuid> cd-name="<file>.iso"
xe vm-cd-eject uuid=<vm-uuid>
```

`cd-name` には、`xe cd-list` に表示されるファイル名をそのまま指定します。`vm-cd-insert` は、VM に空の CD ドライブがちょうど 1 つある場合に使えます。`vm-cd-eject` は、CD ドライブがちょうど 1 つある場合に使えます。

VM に CD ドライブがない場合は、VM を停止し、空いているデバイス番号を確認してから、ISO を入れたドライブを追加します。`3` の代わりに、一覧にある空き番号を使います。

```bash
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
xe vm-cd-add uuid=<vm-uuid> cd-name="<file>.iso" device=3
```

### vCPU とメモリの変更 {#vm-resources}

まず VM を停止します。これらの値は、停止した（halted）VM でしか変更できません。現在の値を確認します。

```bash
xe vm-list uuid=<vm-uuid> params=power-state,VCPUs-max,VCPUs-at-startup,memory-static-max,memory-dynamic-max
```

**vCPU。** VM の vCPU を 4 にするには、先に最大数を設定し、次に起動時の数を設定します。

```bash
xe vm-param-set uuid=<vm-uuid> VCPUs-max=4
xe vm-param-set uuid=<vm-uuid> VCPUs-at-startup=4
```

数を減らすときは、2 つのコマンドを逆の順番で実行します。起動時の数は、最大数より大きくできません。

**メモリ。** ホストの空きメモリを確認してから（結果はバイト単位です）、VM に固定のメモリ量を設定します。この例では 4 GiB です。

```bash
xe host-compute-free-memory
xe vm-memory-limits-set uuid=<vm-uuid> static-min=4GiB dynamic-min=4GiB dynamic-max=4GiB static-max=4GiB
```

**確認:** 上の `xe vm-list` コマンドをもう一度実行してから、VM を起動します。ホストのメモリ不足で起動しない場合は、小さい値を設定します。

### ディスクの追加 {#vm-add-disk}

VM を停止します。VM ディスク用の SR（`content-type` が `user`）と、空いているデバイス番号を調べます。

```bash
xe sr-list content-type=user params=uuid,name-label,physical-size,physical-utilisation
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
```

20 GiB のディスクを作成し、VM に接続します。1 つ目のコマンドは、新しいディスクの UUID を表示します。`1` を空いているデバイス番号に置き換えます。

```bash
xe vdi-create sr-uuid=<sr-uuid> name-label="<vm-name> data" virtual-size=20GiB type=user
xe vbd-create vm-uuid=<vm-uuid> vdi-uuid=<vdi-uuid> device=1 bootable=false mode=RW type=Disk
```

`vbd-create` では、VM を `uuid=` ではなく `vm-uuid=` で指定することに注意してください。VM を起動します。新しいディスクは空です。ゲスト OS の中でパーティションを作成し、フォーマットします。

### スナップショット {#vm-snapshots}

```bash
xe vm-snapshot uuid=<vm-uuid> new-name-label="before-update"
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label,snapshot-time
```

スナップショットの状態に戻すには、VM をシャットダウンし、復元してから、VM を起動します。スナップショットの後に書き込んだ内容はすべて失われます。

```bash
xe vm-shutdown uuid=<vm-uuid>
xe snapshot-revert snapshot-uuid=<snapshot-uuid>
xe vm-start uuid=<vm-uuid>
```

スナップショットとそのディスクを削除するには、次のコマンドを実行します。

```bash
xe snapshot-uninstall snapshot-uuid=<snapshot-uuid>
```

スナップショットは、VM と同じ SR に保存されます。バックアップではありません。SR が失われると、スナップショットも失われます。

## VM とディスクの削除 {#delete}

{{< callout type="warning" >}}
**削除は元に戻せません。** ごみ箱はありません。また XO Lite `0.21.0` は VM をファイルにエクスポートできません。**Export** メニューで保存できるのは VM の一覧表だけです。`vdi-destroy` は確認を求めず、停止中の VM に接続されているディスクでも削除します。次の規則をすべて守ってください。このセクションのコマンドは、2026-12-20 に使い捨ての VM で実行しました。
{{< /callout >}}

### 安全のための規則 {#delete-safety}

1. **必要なものを先に保存します。** 大切なファイルはゲストの外にコピーしてください。SR に空きがあれば、完全なコピーを残します。XO Lite の **仮想マシン** の一覧で VM を選び、**Copy** を選びます。スナップショットでは守れません。`vm-uninstall` は VM のスナップショットも削除します。
2. **削除の前に確認します。** まず正確な UUID を付けて一覧コマンドを実行し、表示されるのが 1 つだけで、名前が想定どおりかを確認してください。
3. **必ず `uuid=` を使います。** 名前で削除しないでください。対象の指定も省かないでください。指定のないコマンドは、すべてのオブジェクトに対して実行されます。
4. **先に VM を停止します。** `xe vm-shutdown uuid=<vm-uuid>` を使います。
5. **ディスクを使っている VM がないか確認します。** `vdi-destroy` の前に、`xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label` の結果が空であることを確認してください。
6. **システムのオブジェクトには触れません。** 制御ドメイン、テンプレート、ISO SR、名前のわからないディスクは削除しないでください。迷ったら残します。使っていないディスクは、場所を取るだけです。
7. **記録を残します。** 削除の前に、UUID と名前をメモに写してください。問題が起きたときに必要です。
8. **`--force` を付けません。** 付けなければ、`vm-uninstall` は削除するものの一覧を表示し、`yes` の入力を待ちます。一覧を読んでください。`yes` 以外を入力すると中止されます。

### VM とそのディスクの削除 {#delete-vm}

VM、ディスク、スナップショットを確認します。

```bash
xe vm-list uuid=<vm-uuid> params=uuid,name-label,power-state
xe vm-disk-list uuid=<vm-uuid> vdi-params=uuid,name-label,virtual-size
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label
```

停止してから、アンインストールします。

```bash
xe vm-shutdown uuid=<vm-uuid>
xe vm-uninstall uuid=<vm-uuid>
```

`vm-uninstall` は、削除する VM とディスクを表示してから `Type 'yes' to continue` と表示します。VM、そのスナップショット、VM が所有するディスクを削除します。ディスクと VM のつながりに `owner` フラグがあれば、そのディスクは VM の所有です。テンプレートから作った VM にはこのフラグがあります。次の 2 種類のディスクにはないため、SR に残ります。

- `vdi-create` と `vbd-create` で追加したディスク（[ディスクの追加](#vm-add-disk)）
- XVA ファイルからインポートした VM のディスク（XOA-HL のデプロイなど）

`vm-uninstall` の後は、次のセクションの方法でこれらのディスクを探してください。`xe vm-destroy` は使わないでください。VM だけを削除し、ディスクはすべて残します。XO Lite `0.21.0` の **Delete** も同じ動作です（[#452](https://github.com/Vagrantin/xcp-hl/issues/452)）。

### どの VM も使っていないディスクを探して削除する {#orphan-disks}

XO Lite の **Delete**、`vm-destroy`、所有していないディスクを持つ VM の `vm-uninstall`、キャンセルまたは失敗した XOA のデプロイ（[#453](https://github.com/Vagrantin/xcp-hl/issues/453)）の後には、ディスクが SR に残ります。どの VM にも接続されていない SR 上のディスクを一覧にします。

```bash
xe vdi-list sr-uuid=<sr-uuid> vbd-uuids= is-a-snapshot=false managed=true params=uuid,name-label,virtual-size
```

`vbd-uuids=` を付けると、VM とのつながりがないディスクだけが残ります。スナップショットのディスクと内部のコピーは表示されません。この一覧のディスクがすべて不要とは限りません。SR に置いた ISO ファイルや、意図して残したディスクも表示されます。名前、サイズ、メモで 1 つずつ確認してください。XOA-HL のデプロイのディスクは約 10 GB で、名前は `Packer-disk-0` です。

もう一度ディスクを確認してから削除します。

```bash
xe vdi-list uuid=<vdi-uuid> params=uuid,name-label,virtual-size,vbd-uuids
xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label
xe vdi-destroy uuid=<vdi-uuid>
```

`vbd-list` コマンドの結果は空でなければなりません。`vdi-destroy` は、成功しても何も表示せず、確認も求めません。

## ホストとネットワーク {#host-network}

```bash
xe host-list params=uuid,name-label,address
xe host-param-get uuid=<host-uuid> param-name=software-version param-key=product_version
xe host-compute-free-memory
xe host-list params=name-label,memory-total,memory-free
df -h /
```

メモリの値はバイト単位です。VM 用のメモリを確認するのに `free -m` を使わないでください。ホストでは、制御ドメイン自身のメモリしか表示しません。`df -h /` は、ホストのシステムパーティションの空き容量を表示します。

ネットワークと物理インターフェース（PIF）:

```bash
xe network-list params=uuid,name-label,bridge
xe pif-list params=device,MAC,IP,management,currently-attached
xe pif-list management=true params=device,IP,IP-configuration-mode
```

最後のコマンドは、管理インターフェースとそのアドレスを表示します。XO Lite を開くときに使うアドレスです。このアドレスの変更は、このページでは扱いません。間違えるとホストに接続できなくなることがあります。

### ツールスタックを再起動する {#toolstack-restart}

ホストは動いているのに XO Lite と `xe` コマンドが応答しなくなった場合は、管理サービスを再起動できます。

```bash
xe-toolstack-restart
```

実行中の VM は動き続けます。XO Lite と `xe` は少しの間止まり、コピーやインポートなど実行中のタスクは失敗します。普段の対処として使わないでください。まず問題を記録し、[トラブルシューティング](/docs/guides/troubleshooting/)を参照してください。

## ホストの更新 {#host-updates}

ホストは、XCP-ng と XCP-hl のリポジトリから `yum` で更新します。XOA-HL がない場合は **Patches** タブがないので、[コマンドラインでホストを更新する](/docs/guides/updates/#xcp-hlホストのアップデート)手順に従ってください。XOA-HL アプライアンスは、アプライアンスの VM の中で `dnf` を使って別に更新します。ホストで `dnf` コマンドを実行したり、アプライアンスでホスト用の `yum` コマンドを実行したりしないでください。

## データを変更または削除するコマンド {#destructive}

| コマンド | 動作 |
| --- | --- |
| `vm-shutdown --force`、`vm-reboot --force` | 停電のように VM を止めます。ゲストで保存していないデータは失われます。 |
| `snapshot-revert` | VM をスナップショットの状態に戻します。その後に書き込んだ内容はすべて失われます。 |
| `snapshot-uninstall` | スナップショットとそのディスクを削除します。 |
| `vm-uninstall` | VM、そのスナップショット、VM が所有するディスクを削除します。 |
| `vm-destroy` | VM を削除し、ディスクはすべて SR に残します。 |
| `vdi-destroy` | 確認なしでディスクとそのデータを削除します。停止中の VM に接続されたディスクも削除します。 |
| ISO ライブラリのフォルダーでの `rm` | ISO ファイルを削除します。 |
| `mkfs.ext4` | 指定したディスク全体を消去します。 |
| `xe-toolstack-restart` | インポートやコピーなど、実行中のタスクを止めます。 |
| `uuid=` のない `xe vm-` コマンド | すべての VM に対して実行されることがあります。 |

削除の前に、[安全のための規則](#delete-safety)を読んでください。SR を削除または切り離すコマンド（`sr-destroy`、`sr-forget`）や、ホストのネットワーク設定を変えるコマンドは、このページでは扱いません。テスト済みの復旧手順がないまま実行しないでください。

## よくある問題 {#problems}

| 問題 | 確認すること |
| --- | --- |
| コマンドが何も見つけない、または UUID が無効と表示される | もう一度一覧を表示して、UUID をコピーします。名前は大文字と小文字を区別します。スナップショットの UUID は VM の UUID ではありません。 |
| 新しい ISO が `xe cd-list` に表示されない | ファイル名が `.iso` で終わっていること、ライブラリのフォルダーにあることを確認します。もう一度 `xe sr-scan` を実行します。 |
| 内蔵ライブラリが空に見える | `mount /var/opt/xen/xcp-hl-iso` を実行してから、`xe sr-scan` を実行します。ホストを再起動せずに SR を切断して再接続した後に起きることがあります。 |
| コピー中に `No space left on device` と表示される | コピー先のフォルダーで `df -h` を実行します。途中までのファイルを削除します。空き容量を増やすか、もっと大きいライブラリを使います。 |
| `vm-cd-insert` が失敗する | `xe vm-cd-list` を実行します。先に今の CD を取り出すか、[ISO の挿入と取り出し](#vm-cd)のとおりにドライブを追加します。 |
| サイズ変更の後に VM が起動しない | ホストの空きメモリが足りない可能性があります。`vm-memory-limits-set` でメモリを減らすか、ほかの VM を停止します。 |

## 次のステップ {#next-steps}

- [XOA-HL から NFS ISO ライブラリを接続する](/docs/guides/storage-networks/#nfs-iso-library)
- [XOA-HL で VM を管理する](/docs/guides/vm-operations/)
- [ホストを更新する](/docs/guides/updates/#xcp-hlホストのアップデート)
- [トラブルシューティング](/docs/guides/troubleshooting/)

{{< details title="出典" closed="true" >}}
- **内蔵 ISO ライブラリ:** [ISO SR を作成する初回起動スクリプト](https://github.com/Vagrantin/xcp-ng-ce-iso/blob/ef74c7dc089dbf46bbd827b690b5cdbf14c7313e/patches/host-installer-iso-sr.patch)と[ISO ストレージ機能の説明](/docs/features/#iso-storage)。
- **NFS と SMB の ISO 設定:** [Xen Orchestra での ISO SR の作成](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/sr.mjs)と[NFS ISO のアドレス形式](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/new/sr/index.js)。
- **XO Lite の画面:** XO Lite 0.21.0 の [VM のメニュー](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmHeader.vue)と[VM のストレージタブ](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/pages/vm/%5Buuid%5D/storage.vue)。
- **コマンドの書式:** XCP-ng 8.3.0 での `xe help <command>`。
- **削除の動作:** 2026-12-20 に XCP-ng 8.3.0 の使い捨ての VM で、`vm-uninstall`、`vdi-destroy`、`vbd-uuids=` フィルターを実行しました。XO Lite 0.21.0 の[VM のアクションバー](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmsActionsBar.vue)と[削除の処理](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/libs/xen-api/operations/vm-operations.ts)。
{{< /details >}}
