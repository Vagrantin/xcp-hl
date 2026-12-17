---
title: xoa-proxy
weight: 1
translationKey: xoa-proxy
aliases: ["/fr/developers/xoa-proxy.html"]
---

Proxy HTTP/HTTPS en Rust qui transmet une image XOA à XAPI en flux continu.
{class="lead"}

**Dépôt :** [Vagrantin/xoa-proxy](https://github.com/Vagrantin/xoa-proxy)
· Langage : Rust · Licence : AGPL-3.0

## Objectif

Le `VM.import` de XAPI ne sait lire qu’un fichier XVA non compressé, en HTTP simple. Il ne peut pas joindre une source HTTPS ni lire une image compressée en gzip. Certaines images XOA, comme celle de Ronivay, sont des fichiers gzip disponibles uniquement en HTTPS.

xoa-proxy s’exécute sur l’hôte (dom0) et comble ce manque. Il télécharge l’image en HTTP ou en HTTPS, y compris depuis un serveur avec un certificat auto-signé, décompresse le gzip à la volée et transmet un flux XVA simple à XAPI. XO Lite CE peut ainsi déployer une image XOA depuis GitHub, depuis une autre source publique ou depuis un serveur de votre réseau local.

Cette page décrit xoa-proxy au commit [`ffd1e24`](https://github.com/Vagrantin/xoa-proxy/tree/ffd1e24), livré sous la forme `xoa-proxy-0.1.3.2-74.gffd1e24` dans v8.3-ce56 et v8.3-ce57.

---

## Conception

### Choix technologiques

| Choix | Justification |
|---|---|
| **Rust** | Sûreté mémoire pour un processus qui tourne dans le dom0 |
| **tokio et axum** | Serveur HTTP asynchrone qui transmet de grandes images en flux, sans les garder en mémoire |
| **reqwest avec rustls** | HTTPS sans OpenSSL : le binaire peut être un build musl statique qui ne dépend pas de l’ancien OpenSSL du dom0 |

### Cheminement d'une requête

```
XO Lite CE (navigateur)
    │  VM.import, url = http://127.0.0.1:9001/image.xva?src=<URL de l'image>
    ▼
XAPI sur l'hôte
    │  HTTP GET http://127.0.0.1:9001/image.xva?src=<URL de l'image>
    ▼
xoa-proxy sur l'hôte (127.0.0.1:9001)
    │  Détecte le format (fin du nom de fichier, requête HEAD si inconnu)
    │  Télécharge l'image en HTTP ou en HTTPS
    │  Décompresse le gzip à la volée si nécessaire
    ▼
XAPI VM.import
    │  Écrit les disques sur le SR choisi
    ▼
VM XOA créée
```

C’est l’hôte qui télécharge l’image, pas le navigateur. L’URL de l’image doit donc être joignable depuis l’hôte. Pour déployer depuis un serveur de votre réseau local, voir [Déployer XOA-HL sans accès à Internet](/docs/guides/offline-deploy/).

### HTTP et HTTPS

xoa-proxy prend en charge HTTP et HTTPS (certificats auto-signés compris) lorsqu’il récupère l’image XOA en amont. Pendant le téléchargement, les images compressées en gzip sont décompressées à la volée, de sorte que XAPI reçoit toujours un flux XVA brut, non compressé. Seules les URL source en `http://` et `https://` sont acceptées ; tout autre schéma reçoit une réponse HTTP 400.

La vérification du certificat des sources HTTPS se règle pour chaque requête avec le paramètre `verify_ssl`. Elle est activée par défaut. XO Lite CE ajoute `verify_ssl=false` quand l’interrupteur **Verify if ssl certificate is valid** est désactivé.

Le passage de relais vers XAPI via `VM.import` se fait délibérément en HTTP/1.0 : XAPI ne prend pas en charge le codage de transfert par blocs (*chunked transfer encoding*, une fonctionnalité de HTTP/1.1), et le découpage HTTP/1.1 corromprait l’import. Le proxy gère cette contrainte en interne ; l’appelant n’a rien à configurer.

Un seul import peut tourner à la fois. Une deuxième requête pendant un import reçoit une réponse HTTP 409. Un téléchargement en échec reçoit une réponse HTTP 502. Les erreurs sont écrites dans `/var/log/xoa-proxy.log`.

---

## Structure du code

```
xoa-proxy/
├── src/
│   ├── main.rs        ← point d'entrée, journalisation, arrêt propre
│   ├── lib.rs         ← définition des routes (/image.xva)
│   ├── config.rs      ← réglages lus dans les variables d'environnement
│   ├── lifecycle.rs   ← activation par socket systemd et arrêt après inactivité
│   ├── state.rs       ← état partagé : deux clients HTTP et le verrou d'import
│   ├── stream.rs      ← chaîne de téléchargement et gestion des formats
│   ├── handler.rs     ← gestionnaires de requêtes
│   └── error.rs       ← conversion des erreurs en réponses HTTP
├── tests/             ← tests d'intégration
├── packaging/         ← unités systemd socket et service, logrotate, preset
└── SPECS/             ← spec RPM
```

---

## Construction

Tous les builds s’exécutent dans GitHub Actions. `.github/workflows/xoa-proxy.yml` construit le binaire statique `x86_64-unknown-linux-musl` et le RPM signé. Le binaire ne dépend d’aucune bibliothèque partagée ; il fonctionne donc dans l’environnement dom0 de XCP-ng.

---

## Fonctionnement à la demande

Le RPM active l’unité systemd `xoa-proxy.socket`, qui écoute sur `127.0.0.1:9001`. Aucun processus proxy ne tourne au démarrage. La première connexion lance `xoa-proxy.service`. Le proxy s’arrête 60 secondes après la fin de la dernière requête, y compris pour un import en échec ou annulé, et le socket reste à l’écoute pour le déploiement suivant.

`xoa-proxy.socket` doit être `active`. Un `xoa-proxy.service` `inactive` est normal entre deux déploiements. Pour couper l’accès au déploiement, arrêtez **les deux** unités ; arrêter seulement le service laisse l’activation en place :

```bash
systemctl is-active xoa-proxy.socket
systemctl stop xoa-proxy.socket xoa-proxy.service
systemctl start xoa-proxy.socket
```

---

## Configuration

| Réglage | Par défaut | Comment le modifier |
|---|---|---|
| Adresse d'écoute | `127.0.0.1:9001` | Drop-in du socket systemd (`ListenStream=`) |
| Point d'accès | `/image.xva?src=<URL>`, avec `&verify_ssl=false` en option | Fixe |
| Délai d'arrêt après inactivité | 60 secondes | `XOA_PROXY_IDLE_SECONDS` dans un drop-in du service |
| Fichier journal | `/var/log/xoa-proxy.log` | Fixe |

Ne changez pas le port d’écoute sur un hôte XCP-hl. XO Lite CE utilise toujours le port 9001 : le déploiement ne fonctionne plus si le proxy écoute ailleurs. En mode socket, les variables d’environnement `XOA_PROXY_BIND` et `XOA_PROXY_PORT` ne modifient pas l’écoute ; elles ne s’appliquent que lorsque le binaire tourne sans systemd.

---

## Signature GPG

Le RPM `xoa-proxy` est signé avec la **signing subkey RPM** de la paire
de clés XCP-hl. La même sous-clé signe aussi les RPM `xo-lite-ce` et
`xcp-hl-release` : une seule sous-clé est partagée par les trois RPM.

Le projet publie sa [clé publique](https://www.xcp-hl.org/xcp-ng-ce-public.asc)
à la racine du site de production. Vérifiez l’empreinte de la clé principale avant
de l’importer. Les commandes ci-dessous nécessitent une version de RPM prenant
en charge les sous-clés de signature. Le Dom0 de XCP-ng 8.3 utilise RPM 4.11 ;
les hôtes valident donc les métadonnées signées avec `repo_gpgcheck=1`. Conservez
les paramètres de dépôt décrits dans [Mises à jour](/docs/guides/updates).

Pour vérifier le RPM en local :

```bash
curl -fLO https://www.xcp-hl.org/xcp-ng-ce-public.asc
gpg --show-keys --with-fingerprint xcp-ng-ce-public.asc
# 2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A
rpm --import xcp-ng-ce-public.asc
rpm --checksig xoa-proxy-*.rpm
```

---

## Intégration avec XO Lite CE

Le correctif de déploiement de [`xolite-ce`](/docs/components/xolite-ce) (`010-xoa-deploy.patch`) fixe le port du proxy à 9001. Pour les sources XOA-HL, Ronivay et **Custom URL**, il appelle `VM.import` avec `http://127.0.0.1:9001/image.xva?src=<URL de l'image>`. C’est l’adresse sur laquelle écoute `xoa-proxy.socket`. L’image Vates est importée directement, sans le proxy, comme dans XO Lite d’origine.

---

## Tests

`.github/workflows/check-rust.yml` s’exécute sur les pull requests. Il lance les tests unitaires et d’intégration, teste le vrai cycle de vie du socket systemd et compare l’utilisation du CPU et de la mémoire avant et après la modification, avec un serveur amont synthétique.

---

## Contribuer

Pour signaler un problème ou proposer une modification, ouvrez un ticket sur
[Vagrantin/xcp-hl](https://github.com/Vagrantin/xcp-hl/issues).
