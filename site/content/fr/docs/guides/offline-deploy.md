---
title: "Déployer XOA-HL sans accès à Internet"
linkTitle: "Déployer sans Internet"
description: "Téléchargez l’image XOA-HL sur un autre ordinateur, partagez-la sur votre réseau et déployez-la depuis XO Lite avec une URL personnalisée."
weight: 5
translationKey: xoa-manual-offline-deploy
translationStatus: reviewed
sourceRevision: sha256:e9bea36508573ec9ec1cf68a6bb87c5fe718e71c1c5185bc955e8a242b10f28a
glossaryTerms: ["appliance", "host", "sr", "vm", "xo-lite"]
---

Suivez ce guide si l’hôte a une connexion Internet lente ou absente. Vous téléchargez une seule fois l’image XOA-HL sur un autre ordinateur, vous la partagez sur votre réseau local, puis vous la déployez depuis XO Lite avec **Custom URL**.

{{< callout type="info" >}}
**S’applique à** l’image `xoa-image-20261208-6bff115` (fichier `XOA-hl.xva`), XO Lite `xo-lite-ce-0.21.0-40.gad43fa2` et `xoa-proxy-0.1.3.2-74.gffd1e24` sur XCP-hl 8.3 (livrés ensemble dans v8.3-ce56 et v8.3-ce57). Testé sur un hôte de laboratoire le 2026-12-17 : l’hôte a téléchargé l’image depuis un serveur HTTP simple du réseau local, a créé la VM, et l’appliance a démarré et obtenu une adresse. Le formulaire XO Lite lui-même n’a pas servi pendant ce test. L’hôte de laboratoire utilisait `xoa-proxy-0.1.3.1-73.g1b44984`, dont le code est identique. D’autres versions peuvent différer. Le lien de téléchargement de l’étape 1 donne toujours l’image publiée la plus récente, qui peut être plus récente que celle testée.
{{< /callout >}}

## Pourquoi le choix par défaut a besoin d’Internet {#why}

Avec **XOA HomeLab Edition (latest build)**, votre navigateur demande d’abord à GitHub l’image la plus récente. Ensuite, c’est l’**hôte** qui télécharge l’image depuis GitHub. Sans accès à Internet, le déploiement ne démarre pas ou le téléchargement échoue.

Avec **Custom URL**, rien n’est récupéré sur Internet. L’hôte télécharge l’image depuis l’adresse que vous saisissez. L’hôte doit pouvoir joindre cette adresse. Il ne suffit pas que votre navigateur la joigne.

| Qui se connecte | À quoi |
| --- | --- |
| Votre navigateur | XO Lite sur l’hôte |
| L’hôte | Le serveur web de votre ordinateur, via `http://<adresse-ordinateur>:8000/` |

## Avant de commencer {#before}

- Un ordinateur avec accès à Internet, pour télécharger l’image une fois (environ 900 Mo).
- Un ordinateur sur le même réseau que l’interface de gestion de l’hôte. Ce peut être le même ordinateur. Il lui faut un serveur web qui sert des fichiers simples en HTTP : ce guide utilise Python 3, mais vous pouvez en utiliser un autre.
- Environ 20 Go libres sur le dépôt de stockage (SR) de l’hôte qui recevra l’appliance.
- L’adresse e-mail et le mot de passe administrateur souhaités pour Xen Orchestra. XO Lite les transmet à l’appliance pendant le déploiement, comme avec le choix par défaut.
- Le mot de passe `root` de l’hôte, pour XO Lite et pour une vérification facultative depuis le shell de l’hôte.

## 1. Télécharger l’image et la vérifier {#download}

1. Sur un ordinateur avec accès à Internet, téléchargez [XOA-hl.xva]({{< latest-xoa-image url >}}) (image la plus récente, `{{< latest-xoa-image tag >}}`, environ 900 Mo). Gardez ce nom de fichier : l’hôte utilise l’extension `.xva` pour reconnaître le format de l’image.
2. Calculez la somme de contrôle de votre copie :

   ```bash
   sha256sum XOA-hl.xva                          # Linux
   shasum -a 256 XOA-hl.xva                      # macOS
   Get-FileHash .\XOA-hl.xva -Algorithm SHA256   # Windows PowerShell
   ```

**Vérification :** le résultat est {{< latest-xoa-image sha256 >}}. S’il diffère, téléchargez de nouveau le fichier.

Le lien et cette valeur sont mis à jour chaque jour vers l’image la plus récente. Les images plus anciennes se trouvent sur la page des [versions de l’image XOA-HL](https://github.com/Vagrantin/build-xoa-hl/releases), chacune avec sa propre valeur SHA-256.

## 2. Partager l’image sur votre réseau {#serve}

1. Copiez `XOA-hl.xva` sur l’ordinateur du réseau de l’hôte, par exemple avec une clé USB.
2. Placez-le dans un dossier qui ne contient rien d’autre. Le serveur web montre chaque fichier de ce dossier à tout le réseau.
3. Lancez un serveur web dans ce dossier, sur le port 8000. Nous proposons Python, car il est souvent déjà installé, mais vous pouvez utiliser tout serveur web qui sert des fichiers simples en HTTP. Avec Python, ouvrez un terminal dans ce dossier et lancez :

   ```bash
   python3 -m http.server 8000    # sous Windows : py -m http.server 8000
   ```

   Avec un autre serveur web ou un autre port, adaptez l’URL de l’image et la vérification ci-dessous.

4. Si l’ordinateur a un pare-feu, autorisez les connexions entrantes sur le port 8000 depuis votre réseau local uniquement.
5. Notez l’adresse IP de cet ordinateur, par exemple `192.168.1.50`. L’URL de votre image est alors `http://192.168.1.50:8000/XOA-hl.xva`. Utilisez l’adresse IP plutôt qu’un nom, car l’hôte ne résout pas forcément les noms locaux.

**Vérification :** dans un shell root sur l’hôte (console ou SSH), lancez `curl -I http://192.168.1.50:8000/XOA-hl.xva` avec votre adresse. La réponse contient `200 OK` et indique la taille du fichier dans `Content-Length`.

Le HTTP simple n’est pas chiffré. Utilisez-le uniquement sur un réseau de gestion de confiance, et arrêtez le serveur à la fin du déploiement.

## 3. Déployer depuis XO Lite avec l’URL personnalisée {#deploy}

1. Ouvrez XO Lite à l’adresse `https://<adresse-hôte>` et connectez-vous en `root`. Sélectionnez **Deploy XOA**.
2. Dans **XOA Image URL**, sélectionnez **Custom URL**. Saisissez l’URL de votre image dans le champ qui apparaît.
3. Laissez **Verify if ssl certificate is valid** activé. Ce réglage ne concerne que les adresses `https://` ; il n’a aucun effet sur une URL `http://`.
4. Choisissez le stockage (20 Go requis) et le réseau. Pour une adresse statique, saisissez des serveurs DNS et une passerelle qui existent sur votre réseau. Si vous avez un serveur de temps local, saisissez-le dans le champ des serveurs NTP.
5. Remplissez le compte administrateur de la XOA et, si vous voulez un accès SSH, le compte SSH de la XOA.
6. Lancez le déploiement. Gardez l’onglet XO Lite ouvert jusqu’à ce qu’il affiche l’adresse de l’appliance.

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="Le formulaire Deploy XOA dans XO Lite. La liste XOA Image URL en haut propose aussi Custom URL" >}}

Sur un réseau à 1 Gbit/s, l’hôte de laboratoire a téléchargé et importé l’image de 900 Mo en environ 20 secondes. L’appliance a ensuite besoin de quelques minutes pour son premier démarrage.

**Vérification :** XO Lite affiche l’adresse de l’appliance. Continuez avec [Première connexion](/docs/guides/first-login/). Arrêtez ensuite le serveur web avec **Ctrl+C**. Gardez le fichier et sa somme de contrôle si vous risquez de redéployer.

Les mises à jour ultérieures de l’appliance et de l’hôte téléchargent des paquets depuis leurs dépôts sur Internet. Consultez le [guide des mises à jour](/docs/guides/updates/).

## En cas de problème {#troubleshooting}

| Problème | Que vérifier |
| --- | --- |
| Le déploiement échoue tout de suite avec une erreur d’import qui mentionne `502 Bad Gateway` | L’hôte n’a pas pu télécharger le fichier. Vérifiez l’URL, le port, le pare-feu et que le serveur web tourne toujours. Faites la vérification `curl -I` depuis le shell de l’hôte, pas depuis votre navigateur. Sur l’hôte, `tail /var/log/xoa-proxy.log` montre la cause, par exemple `Failed to connect to upstream`. |
| Le choix par défaut échoue ou ne démarre jamais | Il a besoin d’Internet pour le navigateur et pour l’hôte. Utilisez **Custom URL** comme décrit plus haut. |
| Une URL `https://` échoue avec une erreur de certificat | Utilisez `http://` sur un réseau local de confiance. Ne désactivez la vérification du certificat que pour votre propre serveur, et seulement si vous savez pourquoi son certificat n’est pas reconnu. |
| L’import échoue pendant qu’un autre déploiement tourne | L’hôte n’importe qu’une image à la fois. `/var/log/xoa-proxy.log` indique le statut `409`. Attendez la fin de l’autre import, puis réessayez. |
| L’import échoue tout de suite et le journal indique le statut `400` | L’URL doit commencer par `http://` ou `https://`. Un chemin de fichier ou un dossier partagé (SMB, NFS) ne fonctionne pas. |
| L’import est terminé, mais XO Lite indique que la XOA ne répond pas | Vérifiez les valeurs de réseau, de DNS et de passerelle du formulaire. Suivez ensuite [Première connexion](/docs/guides/first-login/#older-images) pour examiner les services du premier démarrage depuis la console de la VM. |

## Étapes suivantes

[Se connecter pour la première fois et connecter l’hôte](/docs/guides/first-login/).

{{< details title="Sources" closed="true" >}}
Vérifié avec : [version de l’image `xoa-image-20261208-6bff115`](https://github.com/Vagrantin/build-xoa-hl/releases/tag/xoa-image-20261208-6bff115) ; [formulaire de déploiement et choix d’image dans xolite-ce@ad43fa2](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/010-xoa-deploy.patch) ; [libellés du formulaire dans la même version](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/en-hl.json) ; [étapes du déploiement dans XO Lite v0.21.0](https://github.com/vatesfr/xen-orchestra/blob/13f987ff3d34504a90b89178489e15fa2293d1b3/@xen-orchestra/lite/src/pages/xoa-deploy.vue) ; [contrôles d’URL et erreurs dans xoa-proxy@ffd1e24](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/handler.rs) ; [chaîne de téléchargement dans la même version](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/stream.rs).
- [#441 : déploiement sans Internet](https://github.com/Vagrantin/xcp-hl/issues/441)
{{< /details >}}
