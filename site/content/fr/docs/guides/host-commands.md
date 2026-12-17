---
title: "Commandes de l’hôte pour les utilisateurs de XO Lite"
linkTitle: "Commandes de l’hôte"
description: "Commandes xe prêtes à copier pour la console de l’hôte : trouver les UUID, ajouter des ISO, gérer les VM, vérifier l’hôte et son réseau."
weight: 93
translationKey: xoa-manual-host-commands
translationStatus: reviewed
sourceRevision: sha256:0e23aeaa15c3b899f3c2fd9eb2f0d5dcd660744799aa299d669b4a8ae8eb1550
glossaryTerms: ["host", "sr", "vm", "snapshot", "xo-lite"]
---

Sans XOA-HL, certaines tâches n’ont pas encore d’écran dans XO Lite : ajouter des fichiers ISO, insérer un CD dans une VM existante, changer le CPU ou la mémoire, ajouter un disque ou revenir à un instantané. Cette page donne les commandes de ces tâches. Vous les tapez dans la console de l’hôte, en tant qu’utilisateur `root`.

{{< callout type="info" >}}
**S’applique aux** hôtes XCP-hl basés sur XCP-ng 8.3, avec XO Lite CE `0.21.0-40` et `xcp-hl-release` `0.0.5` (les paquets livrés avec les versions ISO `v8.3-ce56` et `v8.3-ce57`). La syntaxe des commandes a été vérifiée avec `xe help` et des commandes de liste en lecture seule sur un hôte de laboratoire XCP-ng 8.3.0 le 2026-12-17. Les commandes qui modifient quelque chose n’ont pas été exécutées pour cette page. Entraînez-vous d’abord sur une VM de test.
{{< /callout >}}

## Avant de commencer {#before-you-begin}

- **Ouvrez la console.** Dans XO Lite, sélectionnez l’hôte, puis ouvrez l’onglet **Console**. Si vous pouvez joindre l’hôte en SSH en tant que `root`, un client SSH est plus pratique : vous pouvez coller les commandes.
- **Remplacez les valeurs d’exemple.** Remplacez `<vm-uuid>`, `<sr-uuid>` et les autres valeurs entre chevrons par vos propres valeurs. Ne tapez pas les chevrons.
- **Nommez toujours la VM.** Donnez `uuid=<vm-uuid>` à chaque commande de VM. Le texte de `xe help` indique qu’une commande de VM sans sélecteur s’applique à toutes les VM.
- **Une commande à la fois.** Lisez le résultat avant de taper la commande suivante. La plupart des commandes n’affichent rien, ou seulement un UUID, quand elles réussissent.

## Utiliser XO Lite quand il sait le faire {#xo-lite-first}

XO Lite montre ce qu’il modifie, et le risque d’erreur est plus faible. N’utilisez une commande que si l’écran n’existe pas.

| Tâche | Dans XO Lite `0.21.0` | Commande sur cette page |
| --- | --- | --- |
| Démarrer, arrêter ou redémarrer une VM | Page de la VM, menu **Changer l'état** | [Démarrer, arrêter et redémarrer](#vm-power) |
| Prendre un instantané | Page de la VM, menu **Plus d'actions**, **Instantané** | [Instantanés](#vm-snapshots) |
| Créer une VM à partir d’une ISO | Page du pool, **Nouvelle VM**, champ **ISO/DVD** | Non traité |
| Insérer ou éjecter un CD dans une VM existante | Pas d’écran (l’onglet **Stockage** de la VM n’est pas encore disponible) | [Insérer ou éjecter une ISO](#vm-cd) |
| Changer les vCPU ou la mémoire | Pas d’écran (l’onglet **Système** de la VM affiche seulement les valeurs) | [Changer les vCPU et la mémoire](#vm-resources) |
| Ajouter un disque, revenir à un instantané, ajouter des ISO | Pas d’écran | Cette page |
| Vérifier la mémoire et les réseaux de l’hôte | Onglets **Tableau de bord** et **Réseau** de l’hôte | [Hôte et réseau](#host-network) |

## Trouver les UUID {#find-uuids}

La plupart des commandes ont besoin de l’UUID d’un objet. Listez les objets avec `params=` pour choisir les colonnes affichées :

```bash
xe vm-list is-control-domain=false params=uuid,name-label,power-state
xe sr-list params=uuid,name-label,type,content-type
xe host-list params=uuid,name-label,address
xe network-list params=uuid,name-label,bridge
```

`--minimal` affiche seulement les valeurs, séparées par des virgules, sans libellés. Utilisez-le avec une seule colonne. Vous pouvez garder le résultat dans une variable du shell pour ne pas retaper un long UUID :

```bash
xe vm-list name-label="My test VM" params=uuid --minimal
VM=$(xe vm-list name-label="My test VM" params=uuid --minimal)
echo "$VM"
```

Le nom doit correspondre exactement, majuscules comprises. Si `echo` affiche deux UUID séparés par une virgule, deux VM portent le même nom : copiez plutôt le bon UUID depuis `xe vm-list`. Ensuite, vous pouvez écrire `uuid=$VM` à la place de `uuid=<vm-uuid>`. La variable est perdue quand vous fermez la console.

`xe vm-list` n’affiche ni les instantanés ni les modèles. `is-control-domain=false` masque le domaine de contrôle de l’hôte.

## Ajouter des fichiers ISO {#iso-library}

Une bibliothèque ISO est un SR (dépôt de stockage) qui contient des images d’installation. Les VM lisent l’ISO comme un CD.

### Trouver la bibliothèque ISO {#find-iso-library}

```bash
xe sr-list content-type=iso params=uuid,name-label,type
xe sr-list other-config:xcp-hl-managed=iso-store params=uuid --minimal
df -h /var/opt/xen/xcp-hl-iso
```

Un hôte installé depuis une ISO XCP-hl sur un disque de 100 Go ou plus a une bibliothèque intégrée nommée **XCP-HL ISO library**. C’est une partition de 20 Go montée sur `/var/opt/xen/xcp-hl-iso`. La deuxième commande affiche son UUID. Si elle n’affiche rien, cet hôte n’a pas de bibliothèque intégrée : voir [Pas de bibliothèque intégrée](#no-iso-library).

**XCP-ng Tools** contient les outils invités. **DVD drives** est le lecteur physique de l’hôte. N’y placez pas vos fichiers.

### Copier une ISO dans la bibliothèque intégrée {#copy-iso}

Choisissez une façon de copier le fichier :

- **Depuis un autre ordinateur**, avec un accès SSH à l’hôte. Lancez ceci sur l’autre ordinateur (Linux, macOS, ou Windows 10 et suivants dans un terminal) :

  ```bash
  scp ./debian-13.2.0-amd64-netinst.iso root@<host-ip>:/var/opt/xen/xcp-hl-iso/
  ```

- **Depuis Internet**, si l’hôte y a accès. Lancez ceci sur l’hôte, avec l’adresse de téléchargement du site de l’éditeur :

  ```bash
  cd /var/opt/xen/xcp-hl-iso
  curl -fLO https://<vendor-site>/<file>.iso
  ```

Ensuite, sur l’hôte :

1. Comparez la somme de contrôle avec celle publiée par l’éditeur :

   ```bash
   sha256sum /var/opt/xen/xcp-hl-iso/<file>.iso
   ```

2. Relancez l’analyse de la bibliothèque pour que XCP-ng voie le nouveau fichier :

   ```bash
   xe sr-scan uuid=<iso-sr-uuid>
   ```

3. Listez les fichiers ISO que les VM peuvent utiliser :

   ```bash
   xe cd-list
   ```

**Vérification :** le nom du fichier apparaît dans `xe cd-list` et dans le champ **ISO/DVD** du formulaire **Nouvelle VM** de XO Lite.

Copiez les fichiers uniquement dans le dossier de la bibliothèque. Ne copiez jamais une ISO dans `/root`, `/tmp` ou un autre dossier du disque système de l’hôte : il est petit, et un disque système plein peut empêcher l’hôte de fonctionner.

Pour supprimer une ISO, vérifiez d’abord qu’aucune VM ne l’utilise avec `xe vbd-list type=CD empty=false params=vm-name-label,vdi-name-label`. Ensuite, supprimez le fichier et relancez l’analyse :

```bash
rm /var/opt/xen/xcp-hl-iso/<file>.iso
xe sr-scan uuid=<iso-sr-uuid>
```

### Pas de bibliothèque intégrée {#no-iso-library}

La partition système de l’hôte ne fait qu’environ 18 Go, et l’hôte a besoin de cet espace pour ses journaux et ses mises à jour. Ne la remplissez pas avec des fichiers ISO. Choisissez un emplacement pour la bibliothèque, dans cet ordre :

1. **Un partage NFS ou SMB** sur un NAS ou un autre serveur. Les fichiers ISO restent hors de l’hôte.
2. **Un disque libre** dans l’hôte, réservé aux fichiers ISO.
3. **Un dossier sur le disque système**, seulement en dernier recours, pour une petite ISO à la fois. Supprimez l’ISO après l’installation.

**Partage NFS.** Remplacez le serveur et le chemin d’export :

```bash
xe sr-create host-uuid=<host-uuid> name-label="NFS ISO library" type=iso content-type=iso shared=true device-config:location=<nfs-server>:/<export-path>
```

**Partage SMB.** Le mot de passe est visible à l’écran, reste dans l’historique du shell et est enregistré dans les paramètres du SR. Utilisez un compte qui peut seulement lire ce partage :

```bash
xe sr-create host-uuid=<host-uuid> name-label="SMB ISO library" type=iso content-type=iso shared=true device-config:location=//<server>/<share> device-config:type=cifs device-config:username=<user> device-config:cifspassword=<password>
```

Ces deux commandes utilisent les mêmes paramètres que ceux envoyés par Xen Orchestra pour créer une bibliothèque ISO NFS ou SMB. Elles n’ont pas été exécutées sur un hôte de laboratoire pour cette page. Copiez les fichiers ISO sur le partage depuis votre ordinateur, puis lancez `xe sr-scan` sur le nouveau SR.

**Disque libre.** `mkfs.ext4` efface tout le disque. N’utilisez un disque que si `lsblk` n’affiche pour lui aucune partition, aucun `FSTYPE` et aucun `MOUNTPOINT`, et si XO Lite ne l’affiche pas comme stockage. Dans ces commandes, `/dev/sdb` est un exemple : remplacez-le par votre disque.

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,MOUNTPOINT
mkfs.ext4 -L isolib /dev/sdb
mkdir -p /var/opt/xen/isolib
echo 'LABEL=isolib /var/opt/xen/isolib ext4 defaults,nofail 0 2' >> /etc/fstab
mount /var/opt/xen/isolib
df -h /var/opt/xen/isolib
```

Créez ensuite la bibliothèque sur ce dossier. Pour un dossier sur le disque système, utilisez la même commande avec un dossier comme `/var/opt/xen/iso-small`, après l’avoir créé avec `mkdir -p` :

```bash
xe sr-create host-uuid=<host-uuid> name-label="Local ISO library" type=iso content-type=iso shared=false device-config:location=/var/opt/xen/isolib device-config:legacy_mode=true
```

La commande affiche l’UUID du nouveau SR. Copiez les fichiers ISO dans le dossier comme dans [Copier une ISO](#copy-iso), avec votre dossier à la place de `/var/opt/xen/xcp-hl-iso`. Après le prochain redémarrage de l’hôte, vérifiez avec `df -h /var/opt/xen/isolib` que le disque est de nouveau monté.

## Gérer les VM {#vm-commands}

### Démarrer, arrêter et redémarrer {#vm-power}

```bash
xe vm-start uuid=<vm-uuid>
xe vm-shutdown uuid=<vm-uuid>
xe vm-reboot uuid=<vm-uuid>
xe vm-list uuid=<vm-uuid> params=name-label,power-state
```

`vm-shutdown` et `vm-reboot` demandent au système invité de s’arrêter proprement. Si l’invité ne répond pas, ils ne se terminent pas. Seulement dans ce cas, forcez l’opération :

```bash
xe vm-shutdown uuid=<vm-uuid> --force
xe vm-reboot uuid=<vm-uuid> --force
```

Un arrêt forcé revient à débrancher le câble d’alimentation : les données que l’invité n’a pas enregistrées sont perdues.

### Insérer ou éjecter une ISO {#vm-cd}

```bash
xe cd-list
xe vm-cd-list uuid=<vm-uuid>
xe vm-cd-insert uuid=<vm-uuid> cd-name="<file>.iso"
xe vm-cd-eject uuid=<vm-uuid>
```

`cd-name` est le nom du fichier exactement comme `xe cd-list` l’affiche. `vm-cd-insert` exige exactement un lecteur de CD vide dans la VM, et `vm-cd-eject` exactement un lecteur de CD.

Si la VM n’a pas de lecteur de CD, arrêtez la VM, listez ses numéros de périphérique libres, puis ajoutez un lecteur contenant l’ISO. Utilisez un numéro libre de la liste à la place de `3` :

```bash
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
xe vm-cd-add uuid=<vm-uuid> cd-name="<file>.iso" device=3
```

### Changer les vCPU et la mémoire {#vm-resources}

Arrêtez d’abord la VM : ces valeurs ne peuvent être modifiées que sur une VM arrêtée (halted). Vérifiez les valeurs actuelles :

```bash
xe vm-list uuid=<vm-uuid> params=power-state,VCPUs-max,VCPUs-at-startup,memory-static-max,memory-dynamic-max
```

**vCPU.** Pour donner 4 vCPU à la VM, réglez d’abord le maximum, puis le nombre au démarrage :

```bash
xe vm-param-set uuid=<vm-uuid> VCPUs-max=4
xe vm-param-set uuid=<vm-uuid> VCPUs-at-startup=4
```

Pour réduire le nombre, lancez les deux commandes dans l’ordre inverse : le nombre au démarrage ne peut pas dépasser le maximum.

**Mémoire.** Vérifiez la mémoire libre de l’hôte (le résultat est en octets), puis donnez à la VM une quantité fixe, ici 4 Gio :

```bash
xe host-compute-free-memory
xe vm-memory-limits-set uuid=<vm-uuid> static-min=4GiB dynamic-min=4GiB dynamic-max=4GiB static-max=4GiB
```

**Vérification :** relancez la commande `xe vm-list` ci-dessus, puis démarrez la VM. Si elle ne démarre pas faute de mémoire sur l’hôte, choisissez une valeur plus petite.

### Ajouter un disque {#vm-add-disk}

Arrêtez la VM. Trouvez un SR pour les disques de VM (`content-type` vaut `user`) et un numéro de périphérique libre :

```bash
xe sr-list content-type=user params=uuid,name-label,physical-size,physical-utilisation
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
```

Créez un disque de 20 Gio, puis attachez-le à la VM. La première commande affiche l’UUID du nouveau disque. Remplacez `1` par un numéro de périphérique libre :

```bash
xe vdi-create sr-uuid=<sr-uuid> name-label="<vm-name> data" virtual-size=20GiB type=user
xe vbd-create vm-uuid=<vm-uuid> vdi-uuid=<vdi-uuid> device=1 bootable=false mode=RW type=Disk
```

Notez que `vbd-create` désigne la VM avec `vm-uuid=`, et non `uuid=`. Démarrez la VM. Le nouveau disque est vide : partitionnez-le et formatez-le dans le système invité.

### Instantanés {#vm-snapshots}

```bash
xe vm-snapshot uuid=<vm-uuid> new-name-label="before-update"
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label,snapshot-time
```

Pour revenir à un instantané, arrêtez la VM, revenez à l’instantané, puis démarrez la VM. Tout ce qui a été écrit après l’instantané est perdu :

```bash
xe vm-shutdown uuid=<vm-uuid>
xe snapshot-revert snapshot-uuid=<snapshot-uuid>
xe vm-start uuid=<vm-uuid>
```

Pour supprimer un instantané et ses disques :

```bash
xe snapshot-uninstall snapshot-uuid=<snapshot-uuid>
```

Un instantané est stocké sur le même SR que la VM. Ce n’est pas une sauvegarde : si le SR est perdu, l’instantané l’est aussi.

## Hôte et réseau {#host-network}

```bash
xe host-list params=uuid,name-label,address
xe host-param-get uuid=<host-uuid> param-name=software-version param-key=product_version
xe host-compute-free-memory
xe host-list params=name-label,memory-total,memory-free
df -h /
```

Les valeurs de mémoire sont en octets. N’utilisez pas `free -m` pour vérifier la mémoire des VM : sur l’hôte, cette commande ne montre que la mémoire du domaine de contrôle. `df -h /` montre l’espace libre sur la partition système de l’hôte.

Réseaux et interfaces physiques (PIF) :

```bash
xe network-list params=uuid,name-label,bridge
xe pif-list params=device,MAC,IP,management,currently-attached
xe pif-list management=true params=device,IP,IP-configuration-mode
```

La dernière commande montre l’interface de gestion et son adresse : celle que vous utilisez pour ouvrir XO Lite. La modifier n’est pas traité ici. Une erreur peut vous couper de l’hôte.

### Redémarrer la pile de gestion {#toolstack-restart}

Si XO Lite et les commandes `xe` ne répondent plus alors que l’hôte est allumé, vous pouvez redémarrer les services de gestion :

```bash
xe-toolstack-restart
```

Les VM en cours d’exécution continuent de tourner. XO Lite et `xe` s’arrêtent un court moment, et les tâches en cours, comme une copie ou un import, échouent. Ne l’utilisez pas comme solution habituelle : notez d’abord le problème, puis consultez le [dépannage](/docs/guides/troubleshooting/).

## Mises à jour de l’hôte {#host-updates}

L’hôte se met à jour avec `yum`, depuis les dépôts XCP-ng et XCP-hl. Sans XOA-HL, il n’y a pas d’onglet **Patches** : suivez [Mettre à jour l’hôte en ligne de commande](/docs/guides/updates/#mettre-à-jour-xcp-hl-lhôte). L’appliance XOA-HL se met à jour séparément, avec `dnf`, dans la VM de l’appliance. N’exécutez jamais de commandes `dnf` sur l’hôte, ni les commandes `yum` de l’hôte dans l’appliance.

## Commandes qui modifient ou suppriment des données {#destructive}

| Commande | Effet |
| --- | --- |
| `vm-shutdown --force`, `vm-reboot --force` | Arrête la VM comme une coupure de courant. Les données non enregistrées dans l’invité sont perdues. |
| `snapshot-revert` | Ramène la VM à l’instantané. Tout ce qui a été écrit après est perdu. |
| `snapshot-uninstall` | Supprime l’instantané et ses disques. |
| `rm` dans un dossier de bibliothèque ISO | Supprime le fichier ISO. |
| `mkfs.ext4` | Efface tout le disque indiqué. |
| `xe-toolstack-restart` | Interrompt les tâches en cours, comme les imports et les copies. |
| Toute commande `xe vm-` sans `uuid=` | Peut agir sur toutes les VM. |

Cette page ne traite pas des commandes qui suppriment des VM, des disques ou des SR (`vm-uninstall`, `vdi-destroy`, `sr-destroy`, `sr-forget`), ni de celles qui changent les réglages réseau de l’hôte. Ne les lancez pas sans un plan de reprise testé.

## Problèmes courants {#problems}

| Problème | À vérifier |
| --- | --- |
| Une commande ne trouve rien, ou indique qu’un UUID n’est pas valide | Listez de nouveau les objets et copiez l’UUID. Les noms tiennent compte des majuscules. L’UUID d’un instantané n’est pas celui d’une VM. |
| Une nouvelle ISO n’apparaît pas dans `xe cd-list` | Vérifiez que le nom du fichier se termine par `.iso` et qu’il se trouve dans le dossier de la bibliothèque. Relancez `xe sr-scan`. |
| La bibliothèque intégrée semble vide | Lancez `mount /var/opt/xen/xcp-hl-iso`, puis `xe sr-scan`. Cela peut arriver quand le SR a été déconnecté puis reconnecté sans redémarrage de l’hôte. |
| `No space left on device` pendant la copie | Lancez `df -h` sur le dossier cible. Supprimez le fichier incomplet. Libérez de l’espace ou utilisez une bibliothèque plus grande. |
| `vm-cd-insert` échoue | Lancez `xe vm-cd-list`. Éjectez d’abord le CD actuel, ou ajoutez un lecteur comme dans [Insérer ou éjecter une ISO](#vm-cd). |
| La VM ne démarre pas après un changement de taille | L’hôte manque peut-être de mémoire libre. Réduisez la mémoire avec `vm-memory-limits-set`, ou arrêtez une autre VM. |

## Étapes suivantes {#next-steps}

- [Connecter une bibliothèque ISO NFS depuis XOA-HL](/docs/guides/storage-networks/#nfs-iso-library)
- [Gérer les VM depuis XOA-HL](/docs/guides/vm-operations/)
- [Mettre à jour l’hôte](/docs/guides/updates/#mettre-à-jour-xcp-hl-lhôte)
- [Dépannage](/docs/guides/troubleshooting/)

{{< details title="Sources" closed="true" >}}
- **Bibliothèque ISO intégrée** : [script de premier démarrage qui crée le SR ISO](https://github.com/Vagrantin/xcp-ng-ce-iso/blob/ef74c7dc089dbf46bbd827b690b5cdbf14c7313e/patches/host-installer-iso-sr.patch) et la [description du stockage ISO](/docs/features/#iso-storage).
- **Paramètres ISO NFS et SMB** : [création d’un SR ISO dans Xen Orchestra](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/sr.mjs) et le [format d’adresse NFS ISO](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/new/sr/index.js).
- **Écrans de XO Lite** : [menus de la VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmHeader.vue) et [onglet Stockage de la VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/pages/vm/%5Buuid%5D/storage.vue) dans XO Lite 0.21.0.
- **Syntaxe des commandes** : `xe help <command>` sur XCP-ng 8.3.0.
{{< /details >}}
