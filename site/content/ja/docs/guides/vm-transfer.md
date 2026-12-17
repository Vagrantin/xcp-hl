---
title: "VM の移行（マイグレーション）、エクスポート、インポート"
linkTitle: "VM の移行"
description: "VM をプール内の別のホストへ移行し、XVA ファイルにエクスポートして、コピーをインポートします。"
weight: 43
translationKey: xoa-manual-vm-transfer
aliases: ["/ja/docs/xoa-hl/vm-transfer/"]
translationStatus: draft
sourceRevision: sha256:ff5a6d873222c2c83fc1bf3f90891bc9441cca534577d8dd56f556476d5464f5
glossaryTerms: ["vm", "host", "pool", "sr", "snapshot", "backup"]
---

本番データを含まない使い捨ての VM を使用します。管理者として **XOA-HL アプライアンス**にログインし、ホスト、ストレージ、VM が利用できることを確認してください。移行とエクスポートは VM 全体を移動またはコピーする操作であり、どちらも独立した[バックアップと復元テスト](/docs/guides/backup-restore/)の代わりにはなりません。

{{< callout type="info" >}}
**対象:** イメージ `xoa-image-20261022-a280852`、パッケージ `v5.113.2_e281c536-ce40`（Xen Orchestra 5.113.2）。公開済みのコードに基づく手順で、移行、エクスポート、インポートは検証環境でまだテストしていません。今後のバージョンでは異なる場合があります。
{{< /callout >}}

## 1. 操作を選ぶ

| 目的 | 操作 | 結果 |
| --- | --- | --- |
| 同じ VM をプール内の別のホストで実行する | **移設(マイグレーション)** | 同じ VM オブジェクト。ディスクは共有ストレージに残るか、選択した SR にコピーされる |
| 停止中の VM を持ち運べるファイルとして保存する | XVA として**エクスポート** | ブラウザーが保存するファイル。スケジュール、保持期間、復元確認はない |
| XVA ファイルから別の VM を作成する | **インポート** | ゲストの識別情報をコピーした新しい VM オブジェクト。クローンと同様に隔離する |
| 障害後に復旧する | [バックアップと復元](/docs/guides/backup-restore/) | 隔離した復元で確認した独立コピー |

このガイドは、**同じプール**内のホスト間の移行、圧縮なしの XVA エクスポート、XVA ファイルのインポートを扱います。プール間の移行、ネットワークの再割り当て、OVA ファイル、URL からのインポート、ディスク単体のインポート・エクスポート、VMware からのインポートは対象外です。HomeLab のメニューでは VMware インポートの項目が非表示になっています。

公開済みのコードに基づくその他の転送方法は、[その他の転送モード](#transfer-modes)を参照してください。インストール済みアプライアンスではまだテストしていません。

## 2. プール内で VM を移行する

開始前に確認する前提条件：

- プールに接続済みのホストが 2 台以上あり、VM と移行先ホストに対する管理権限を持っていること。
- 移行先ホストから VM のネットワークとストレージに到達できること。共有 SR 上のディスクはコピーされません。ローカル SR など、移行先から到達できないストレージ上のディスクはコピーされます。
- メンテナンス時間を確保すること。ライブマイグレーション中は実行中のゲストが短時間停止します。ディスクのコピーには時間がかかり、移行先 SR の空き容量が必要です。
- VM の ID、現在のホスト、各ディスクとその SR を記録し、コンソールへのログインやアプリケーションのテストなど、ゲストの確認方法を用意すること。

1. VM を開き、**移設(マイグレーション)** を選びます。実行中と停止中の VM で表示され、サスペンド中や一時停止中の VM では表示されません。セルフサービスのユーザーには表示されません。
2. **Migrate VM** で、**Select a destination host:** から同じプールの別のホストを選びます。このバージョンでは、移行ダイアログのラベルは翻訳されていません。一覧には現在のホストは含まれません。接続済みの別のプールのホストが表示される場合もありますが、この練習では選ばないでください。
3. ストレージの項目を確認します。すべてのディスクが共有 SR 上にあれば、SR の選択は不要です。そうでない場合、XO はメインの SR (**Select main SR…**) を要求し、VDI ごとに SR を選択できます。十分な空き容量がある書き込み可能な SR を選んでください。これらのディスクはコピーされます。
4. **Select a migration network:** はプール内の移行では省略できます。移行先ホストがプールに設定された移行用ネットワーク上にアドレスを持つ場合、XO はそのネットワークを事前に選択します。ネットワークを選択すると、XO は単純なプール内移行ではなくストレージ移行の処理を使います。プールの設計で別のネットワークが指定されていない限り、提示された値のままにしてください。
5. 確認してタスクの完了を待ちます。移行中に繰り返しクリックしないでください。
6. VM の**一般**タブを再読み込みします。ホスト、電源状態、コンソール、ゲストのネットワーク、アプリケーションを確認します。ディスクをコピーした場合は、各ディスクの配置先と両方の SR の空き容量を確認します。

{{< callout type="warning" >}}
VM が移行先ホストと互換性がないと XAPI が報告すると、XO は **Force migration** を提示します。この練習ではキャンセルし、CPU とホストの互換性を調べてください。強制移行によってゲストが使用できなくなる場合があります。
{{< /callout >}}

単純なプール内移行で SR が必要と報告されると、XO は自動的にストレージ移行として再試行します。このとき、移行先ホストに接続された SR、またはプールのデフォルト SR が使われます。短時間で終わると想定した移行が、ディスクのコピーになる場合があります。移行が失敗した場合は、タスクのエラーを保存し、再試行する前に VM のホスト、電源状態、関係するすべての SR 上のディスクを確認してください。強制オプションで再試行しないでください。

## 3. 停止中の VM を XVA ファイルにエクスポートする

VM に対する管理権限と、ブラウザーを実行するコンピューターの十分な空き容量が必要です。

1. ゲストを正常にシャットダウンし、**Halted** を確認します。VM の ID、名前、ディスクとその合計サイズを記録します。
2. **エクスポート**を選びます。**Type** は `xva` のままにします。**圧縮**は既定値の **Disabled** のままにします。その他の選択肢は GZIP (very slow) と、XCP-ng ホストでの Zstd です。圧縮した XVA のインポートはこのガイドの対象外です。
3. 確認します。**Download VM** には、ダウンロードリンク、**OK**、**キャンセル**が表示されます。リンクと **OK** は同じ URL を開き、メッセージではこの URL は短時間に一度だけ有効と説明されています。どちらか一方だけを使ってください。リンクを選んだ後、**キャンセル**でダイアログを閉じます。URL には一回限りのアクセストークンが含まれるため、使用するまで秘密情報として扱ってください。
4. ブラウザーは `<日付> - <VM 名>.xva` という名前のファイルを保存します。ダウンロードは最後まで続けてください。キャンセルするとエクスポートも停止します。記録したディスクサイズと比べて、ファイルサイズが妥当か確認します。
5. ブラウザーを実行するコンピューターで、`sha256sum "<ファイル>.xva"` などでファイルのチェックサムを記録します。インポート前のファイル確認に使います。

既定では、1 つのプールで同時に実行できる XVA エクスポートは 2 件までです。それを超えるダウンロードは待機せずに失敗します。実行中のエクスポートが終わってから、新しいリンクを取得してください。

XVA には VM のディスクと構成が含まれます。中のデータと同じように保管し、テストが終わったら削除してください。エクスポートファイルにはスケジュール、保持期間、復元の確認がないため、バックアップジョブではありません。

{{< callout type="warning" >}}
実行中の VM もエクスポートできますが、その場合 XO は `[XO Export] <VM 名>` という一時スナップショットをエクスポートします。このコピーはアプリケーションの整合性を保証しません。XO はダウンロード終了時にスナップショットを削除します。削除に失敗しても警告をログに記録するだけで、スナップショットが SR に残る場合があります。実行中の VM をエクスポートした後は、VM の**スナップショット**タブを確認してください。このガイドでは停止中の VM を使います。
{{< /callout >}}

## 4. XVA を隔離したコピーとしてインポートする

1. **インポート** > **VM** (`/#/import/vm`) を開きます。このメニュー項目は、少なくとも 1 つのプールを操作できる場合にだけ表示されます。
2. **作成先プール:** で対象のプールを選びます。**作成先SR:** にはプールのデフォルト SR が提示されます。十分な空き容量がある書き込み可能な SR を選んでください。
3. **OVA、あるいはXVAファイルをドラッグアンドドロップしてください。** と表示された領域に `.xva` ファイルをドロップします。一覧でファイル名とサイズを確認します。拡張子が `.xva` または `.ova` でないファイルは無視されます。**From URL** は無効のままにします。
4. **インポート**を選び、アップロードが終わるまでブラウザーのタブを開いたままにします。ファイルが 1 つの場合、成功すると XO は新しい VM のページを開きます。
5. インポートした VM は停止したままにします。ID を記録してください。名前が同じでも、元の VM とは別のオブジェクトです。混同しないよう名前を変更します。
6. 初回起動の前に**ネットワーク**を開き、[すべての仮想インターフェースを削除](/docs/guides/storage-networks/)するか、確認済みの外部隔離を用意します。コピーには、元の VM と同じゲスト OS、IP 設定、ホスト名、認証情報、アプリケーションの識別情報が含まれます。
7. コピーを起動し、コンソールと記録したテストデータを確認します。

{{< screenshot src="guides/import-vm.png" alt="Import ページ：インポート先のプールと SR、XVA ファイルのドロップ領域" >}}

インターフェースの MAC アドレスが、同じ VM の別のインターフェースや実行中の VM のインターフェースと重複している場合、XO は VM の起動を拒否します。エラーコードは `DUPLICATED_MAC_ADDRESS` です。強制起動はせず、先にインターフェースを削除または隔離してください。

インポートが失敗した場合 (**仮想マシン(VM)のインポートに失敗しました。**)、オブジェクトが残っている場合があります。再試行する前に、移行先 SR のディスクと VM 一覧で、試行中に作成されたオブジェクトを確認してください。確実に特定できた残りのオブジェクトだけを、[使い捨て VM の削除手順](/docs/guides/vm-operations/#delete-vm)で削除します。

## 5. 後片付け

1. インポートしたテスト VM を[使い捨て VM の削除手順](/docs/guides/vm-operations/#delete-vm)で削除します。
2. コンピューターと一時的な保存場所から XVA ファイルを削除します。
3. 元の VM が想定したホスト上に残っており、ディスクとデータが変わっていないことを確認します。

想定と異なる点があれば、記録を保存し、バージョンと機密情報を除いた ID を添えて[問題を報告](/docs/guides/troubleshooting/)してください。

{{< details title="出典" closed="true" >}}
XO 5 のコミット `e281c536` と公開済みの HomeLab パッチで確認：[VM 操作バー](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/vm/action-bar.js)、[移行・エクスポート・インポートの操作](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/xo/index.js)、[移行ダイアログ](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/xo/migrate-vm-modal/index.js)、[既定の移行用ネットワーク](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/xo/utils.js)、[エクスポートダイアログ](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/xo/export-vm-modal/index.js)、[圧縮の選択肢](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/select-compression.js)、[インポート画面](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/vm-import/index.js)、[VM API](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/vm.mjs)、[XAPI の移行・インポート・起動時の確認](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/xapi/index.mjs)、[エクスポート用スナップショットの処理](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/@xen-orchestra/xapi/vm.mjs)、[同時エクスポート数](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/config.toml)、[画面のラベル](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/common/intl/messages.js)。HomeLab のメニュー変更：[VMware インポートの項目](https://github.com/Vagrantin/xoa-hl/blob/a28085219cdfe9d20700e6060377f5059e42e6b5/patches/zzzzzzzzz-xoa-hl-hide-vmware-and-support-alert.patch)。
{{< /details >}}
## その他の転送モード {#transfer-modes}

対象：XOA-HL ce40 と ce47 の Xen Orchestra 5.113.2（`e281c536`）。管理者アカウントと、コンソールから操作できる使い捨ての VM を使います。VM は通常のディスクを持ち、チェックサムを控えたサンプルを同期済みで、VIF がない状態にします。ジョブはオフにし、一時的なスナップショットとインポートに十分な空き容量を確保します。独立したバックアップは残しておきます。以下の各方法は、検証環境でそれぞれ別にテストします。

1. **実行中のエクスポート：** サンプルを同期し、隔離した VM を実行したまま、**Export** を選び、種類を **XVA**、圧縮を **Disabled** にします。ファイルを最後までダウンロードし、サイズとハッシュを記録します。実行中のエクスポートでは、一時的な `[XO Export]` スナップショットが使われます。完了後や取り消し後に、このスナップショットが削除されたことと、コピー元の状態を確認します。これはアプリケーションの整合性を保つエクスポートでも、メモリを含むエクスポートでもありません。
2. **圧縮した XVA：** 圧縮を **GZIP (very slow)**（`native`）にして繰り返します。**Zstd** は、ホストが対応を示している場合にだけ別にテストします。選んだ値を正確に記録します。拡張子は `.xva` のままにします。XVA の手順と同じように、完成した各ファイルを **Import → VM** から使い捨ての SR にインポートします。非圧縮のインポートが成功しても、圧縮したファイルのインポートが受け付けられるとは考えないでください。
3. **OVA：** 同じ隔離した VM を、種類 **OVA** でエクスポートします。XVA の圧縮の選択は適用されません。**Import → VM** でダウンロードした `.ova` を選び、読み取られた名前、CPU、RAM、ディスク、ネットワークを確認します。SR を選んで、1 回だけインポートします。読み取りに成功しても、ゲストが起動することや、元の VM が正確に再現されることの証明にはなりません。対応していないディスクや形式のエラーは記録してください。通すために変換したり、ディスクを黙って除外したりしないでください。
4. **URL からのインポート：** 完成してハッシュを確認した XVA を、所有者が管理し、アプライアンスから到達できる URL に置きます。**Import → VM → From URL** を使い、種類 **XVA**、正確な URL、テスト用の SR を指定します。URL を取得するのはアプライアンスなので、ブラウザーからアクセスできるだけでは不十分です。URL に認証情報を含めないでください。このバージョンでは、XVA 以外の URL からの VM のインポートは拒否されます。失敗したリクエストがオブジェクトを残すことがあるため、再試行の前に一覧を確認します。
5. **ディスクだけのインポート：** **Import → Disk** を使い、書き込み可能なテスト用の SR と、内容の分かっている `.vhd`、`.vmdk`、`.raw` のファイルを選びます（ISO には別の SR の条件があります）。名前、形式、サイズ、作成された VDI の UUID を確認します。これで作られるのはディスクであり、起動できる VM ではありません。停止した復旧用 VM の空いている位置に接続し、VIF をすべて削除してから起動し、サンプルを確認します。コピー元 VM の **Disks** タブにあるディスクのダウンロード操作では、VDI が 1 つエクスポートされます。表示される対応形式を選んで保存し、ハッシュを確認してから、別にインポートして同じ確認を行います。この画面のディスクの URL インポートで選べるのは **ISO** だけです。VM の URL インポートや、任意のディスクの変換には使えません。

インポートしたすべての VM について、UUID が元と異なること、ディスクの数、サイズ、SR、電源状態を確認します。停止したまま、引き継いだ VIF をすべて削除してから起動します。コンソールで起動を確認し、サンプルのチェックサムを確認します。確認が済んだら、特定したテスト用のコピーと VDI だけを削除します。中断した場合は、ファイルとエラーを保存し、コピー元、転送先、スナップショット、容量の一覧を比べます。ダウンロードしたファイル名や成功の通知だけでは、復元のテストにはなりません。

固定ソース: [packages/xo-server/src/api/vm.mjs](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/vm.mjs), [@xen-orchestra/xapi/vm.mjs](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/@xen-orchestra/xapi/vm.mjs), [packages/xo-server/src/xapi/index.mjs](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/xapi/index.mjs), [packages/xo-web/src/xo-app/vm-import/index.js](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/vm-import/index.js), [packages/xo-web/src/xo-app/disk-import/index.js](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/disk-import/index.js), [packages/xo-web/src/xo-app/vm/tab-disks.js](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/vm/tab-disks.js), [packages/xo-server/src/api/disk.mjs](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/disk.mjs).

**ラボ結果、2026-11-03（一部、ブラウザーではなく API で確認）:** これらのページが使う REST と JSON-RPC のエクスポートとインポートのメソッドで確認しました。ラボのゲスト（4 GiB のディスク）の実行中のエクスポートは、非圧縮で 3,251,286,528 バイトで完了しました。`vm.export` の `compress` に `gzip` と `zstd` を指定すると、同じアーカイブのファイル全体を包む gzip（323,244,900 バイト）と zstd（295,357,297 バイト）になりました。チャンク単位の圧縮ではありません。どちらも展開すると 3,251,286,528 バイトです。REST のエクスポートの `compress` は真偽値だけを受け付けます。両方の圧縮ファイルの URL からのインポートは成功しました（新しい MAC アドレスを持つ、停止状態の新しい VM）。実行中のゲストの OVA エクスポートでは `metadata.ovf` と VMDK が 1 つ作られましたが、その OVA をインポート先にアップロードする処理は 9 分以上止まり、途中まで作られた `[Importing...]` VM が残りました。このため、OVA のインポートは受け入れていません。ディスクの URL インポートが受け付けたのは VHD と raw だけで、VMDK と QCOW2 の URL インポートは拒否され、QCOW2 のエクスポートは HTTP 500（`unknown error`）を返しました。VHD ファイルを `raw` としてインポートすると、2 MiB の誤ったディスクが作られました。形式は正しく指定してください。ゲストの起動とデータのチェックサムは確認していないため、このケースはまだ十分にテストされていません。
