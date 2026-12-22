---
title: Envoi des ISO pendant les builds
weight: 6
translationKey: iso-uploads
---

Tout outil qui construit pour XCP-hl envoie ses ISO d'installation dans la
bibliothèque intégrée de l'hôte, **XCP-HL ISO library**, et non dans
`Local storage`. Seul un hôte sans ce SR se rabat sur le SR qui porte les
disques des VM.
{class="lead"}

## La bibliothèque d'ISO {#iso-library}

| Propriété | Valeur |
|---|---|
| Nom du SR | `XCP-HL ISO library`, écrit exactement ainsi : XAPI compare les noms de SR en respectant la casse |
| Type | `iso`, type de contenu `iso`, `legacy_mode=true` |
| Répertoire | `/var/opt/xen/xcp-hl-iso`, sur sa propre partition ext4 de 20 Go nommée `xcphl-iso` |
| Marqueur | `other-config:xcp-hl-managed=iso-store` |
| Créée par | L'installateur et l'unité de premier démarrage `xcp-hl-iso-store.service`, dans les versions de l'ISO à partir de ce30 |

Un hôte n'a pas de bibliothèque s'il a été installé sur un disque de moins de
100 Go, installé depuis XCP-ng standard, ou s'il avait déjà un SR d'ISO créé
par l'utilisateur au premier démarrage. Voir
[Stockage ISO](/docs/features#iso-storage).

## La règle {#rule}

Avant de lancer Packer, le build cherche le SR d'envoi sur l'hôte cible :

| Sur l'hôte cible | Ce que fait le build |
|---|---|
| La bibliothèque existe, est attachée et a la place pour l'ISO | Il y envoie l'ISO |
| Aucun SR ne porte ce nom | Il envoie l'ISO sur le SR des disques des VM (`sr_name`, en général `Local storage`) et journalise un avertissement |
| La bibliothèque a moins d'espace libre que la taille de l'ISO | Il s'arrête et affiche l'espace libre, la taille de l'ISO et comment libérer de la place |
| La bibliothèque n'est pas attachée (PBD débranché), ou deux SR portent son nom | Il s'arrête et indique comment corriger |

Une bibliothèque pleine ou débranchée n'est jamais une raison de se rabattre
ailleurs. C'est un hôte à corriger, et un repli silencieux remettrait les ISO
sur `Local storage`.

L'espace libre est `physical_size` moins `physical_utilisation` du SR, lus
après un `SR.scan`. La taille de l'ISO vient d'une requête `HEAD` sur l'URL de
l'ISO, ou du fichier local. Si l'une des deux valeurs est inconnue, la
vérification est sautée avec un avertissement. La bibliothèque fait 20 Go en
tout : supprimez les ISO dont vous n'avez plus besoin.

```bash
xe vdi-list sr-name-label="XCP-HL ISO library" params=uuid,name-label,virtual-size
xe vdi-destroy uuid=<uuid>
```

Si la partition de la bibliothèque n'est pas montée, XAPI montre toujours le
SR comme attaché et indique la taille du système de fichiers racine du dom0 :
un envoi atterrit alors sur le disque racine. [Stockage ISO](/docs/features#iso-storage)
cite comme cause un PBD rebranché sans redémarrage ; avec
`xcp-hl-release-0.0.5-5`, un simple `xe pbd-unplug` suivi de `xe pbd-plug` a
laissé la partition montée (2026-12-22). En cas de doute, lancez
`mountpoint /var/opt/xen/xcp-hl-iso` avant un build.

## Packer : renseigner `sr_iso_name` {#packer}

Avec le plugin
[`ddelnano/xenserver`](https://github.com/ddelnano/packer-plugin-xenserver),
`sr_name` porte les disques de la VM et `sr_iso_name` reçoit tous les disques
que le plugin envoie : l'ISO, un CD `cd_files` et une disquette
`floppy_files`. Renseignez les deux, avec le nom trouvé par le build :

```json
"sr_name": "Local storage",
"sr_iso_name": "XCP-HL ISO library",
```

Un `sr_iso_name` vide ne veut pas dire `sr_name` : le plugin v0.11.4 envoie
alors sur le SR par défaut du pool. Écrivez toujours le nom trouvé.

Le plugin cherche un disque à réutiliser (`iso_name`) par son libellé sur tous
les SR : un disque déjà dans la bibliothèque est trouvé comme un disque sur
`Local storage`.

Le 2026-12-22, sur un hôte XCP-hl avec `xcp-hl-release-0.0.5-5`, un vrai
lancement de Packer avec le plugin v0.11.4 a placé l'ISO et une disquette
`floppy_files` dans la bibliothèque (même sha256), et seul le disque de la VM
sur `Local storage`. Avec la bibliothèque renommée, le même lancement a placé
les trois sur `Local storage`. Le marqueur `temp=temp` et un libellé renommé
survivent à un `SR.scan`.

## Outils qui suivent la règle {#tools}

| Outil | Réglage |
|---|---|
| `xoa-vm-agent` dans [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration), qui construit l'image XOA-HL publiée. À partir de xoa-vm-agent 0.3.9.6 ([xcp-orchestrator-v0.3.9.6](https://github.com/Vagrantin/buildorchestration/releases/tag/xcp-orchestrator-v0.3.9.6), [buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52)) | `SR_ISO_NAME` dans son build.config (par défaut `XCP-HL ISO library` ; `""` envoie les ISO sur `SR_NAME`) |

Un nouvel outil qui envoie des ISO sur un hôte XCP-hl suit la même règle et
documente son réglage ici.
