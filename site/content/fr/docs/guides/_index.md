---
title: Guides
weight: 2
translationKey: xoa-manual-home
aliases: ["/fr/docs/xoa-hl/"]
translationStatus: reviewed
sourceRevision: sha256:843a6c8ec44d4485a063be09897d57f3c466f1e5b7bac966578b4cf214b9651d
glossaryTerms: ["appliance", "backup", "host", "pool", "snapshot", "sr", "vm", "xo-lite"]
---

XOA-HL est l’appliance, une machine virtuelle prête à l’emploi, qui exécute Xen Orchestra. Depuis votre navigateur, elle vous permet de gérer vos hôtes XCP-hl et vos machines virtuelles. Ces guides expliquent comment la mettre en service, faire fonctionner vos VM, les protéger et tout maintenir à jour.

{{< callout type="info" >}}
**S’applique à** XOA-HL `v5.113.2_e281c536-ce40` (Xen Orchestra 5.113.2). Ces guides suivent le code publié, mais n’ont pas encore été testés de bout en bout sur un laboratoire. Entraînez-vous d’abord sur des VM de test.
{{< /callout >}}

## Pour commencer

Vous découvrez XOA-HL ? Suivez ces trois guides dans l’ordre.

{{< cards >}}
  {{< card link="first-login/" title="1. Première connexion" subtitle="Connectez-vous, changez le mot de passe, choisissez la langue et ajoutez votre hôte." >}}
  {{< card link="create-vm/" title="2. Première VM" subtitle="Importez un ISO d’installation et installez une VM de test." >}}
  {{< card link="backup-restore/" title="3. Sauvegarde et restauration" subtitle="Sauvegardez la VM, puis vérifiez qu’une copie restaurée fonctionne." >}}
{{< /cards >}}

XOA-HL n’est pas encore déployée ? Commencez par [la déployer depuis XO Lite](/docs/start/#start-deploy-xoa). Pour comprendre le rôle de l’hôte, de XO Lite et de l’appliance, lisez la [présentation de l’architecture](/docs/start/#start-architecture).

## Machines virtuelles

- [Gérer les VM](/docs/guides/vm-operations/) : démarrage et arrêt, snapshots, copies, CPU et mémoire, suppression.
- [Utiliser la console d’une VM](/docs/guides/vm-operations/#vm-console) et corriger un écran noir.
- [Créer un snapshot et revenir en arrière](/docs/guides/vm-operations/#stopped-snapshot).
- [Installer les outils invités Linux](/docs/guides/guest-tools/).
- [Créer et utiliser des modèles de VM](/docs/guides/templates/).
- [Migrer, exporter et importer une VM](/docs/guides/vm-transfer/).

## Stockage et réseaux

- [Ajouter des disques et des interfaces réseau](/docs/guides/storage-networks/).
- [Créer un stockage NFS pour les disques de VM](/docs/guides/storage-networks/#nfs-vm-storage).
- [Créer un réseau VLAN](/docs/guides/storage-networks/#host-vlan-network).
- [Diagnostiquer un problème réseau](/docs/guides/troubleshooting/#network-connectivity).

## Sauvegarde et récupération

- [Planifier les sauvegardes et régler la rétention](/docs/guides/backup-restore/#backup-schedules).
- [Utiliser les sauvegardes incrémentales](/docs/guides/backup-restore/#delta-backups).
- [Récupérer un seul fichier](/docs/guides/backup-restore/#file-restore).
- [Copier une VM vers un autre pool (réplique DR)](/docs/guides/backup-restore/#dr-replica).
- [Sauvegarder sur un partage Windows Server (SMB)](/docs/guides/backup-restore/#smb-remote).
- [Corriger une sauvegarde en échec](/docs/guides/troubleshooting/#backup-failures).

## Hôtes, utilisateurs et sécurité

- [Gérer les hôtes et les pools](/docs/guides/hosts-pools/) : connexions, bouton XO Lite et statistiques.
- [Ajouter un hôte à un pool](/docs/guides/hosts-pools/#pool-join).
- [Mettre un hôte en mode maintenance](/docs/guides/hosts-pools/#host-maintenance-mode).
- [Gérer les utilisateurs, les groupes et les droits](/docs/guides/permissions/).
- [Déléguer des ressources avec un quota](/docs/guides/permissions/#resource-set-delegation).
- [Ajouter un code à usage unique à la connexion](/docs/guides/sign-in-otp/).

## Maintenir XOA-HL en service

- [Mettre à jour l’appliance](/docs/guides/updates/#mettre-à-jour-xoa-hl-lappliance) et [mettre à jour l’hôte](/docs/guides/updates/#mettre-à-jour-xcp-hl-lhôte).
- [Préparer la maintenance et vérifier le résultat](/docs/guides/maintenance/).
- [Exporter la configuration XO](/docs/guides/configuration-backup/).
- [Sauvegarder les métadonnées du pool](/docs/guides/configuration-backup/#pool-metadata).
- [Dépanner un problème](/docs/guides/troubleshooting/).
- [Voir le contenu de chaque version](/docs/reference/release-matrix/) et [lire le journal des modifications](/docs/reference/changelog/).

## Référence

- [Concepts et périmètre fonctionnel](/docs/guides/concepts/)
- [Paramètres du service](/docs/guides/configuration/)
- [Automatisation avec xo-cli](/docs/guides/automation/)
- [Commandes de l’hôte pour les utilisateurs de XO Lite](/docs/guides/host-commands/)
- [Glossaire](/docs/guides/glossary/)
- [Pages pour les contributeurs](/docs/components/)

## Aide et retours

L’interface de XOA-HL et cette documentation ont chacune leur propre réglage de langue. Utilisez le sélecteur en haut de cette page pour changer la langue de la documentation. L’[état de relecture des pages](/docs/guides/translation-status/) indique quelles pages ont été relues.

[Signaler un problème dans la documentation](https://github.com/Vagrantin/xcp-hl/issues/new?title=Documentation%3A%20Guides). Indiquez l’adresse de la page, l’étape à corriger et la version de votre appliance. N’y mettez jamais de mot de passe ni de donnée privée.
