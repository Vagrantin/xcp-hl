---
title: "Guías"
weight: 2
translationKey: xoa-manual-home
aliases: ["/es/docs/xoa-hl/"]
translationStatus: reviewed
sourceRevision: sha256:843a6c8ec44d4485a063be09897d57f3c466f1e5b7bac966578b4cf214b9651d
glossaryTerms: ["appliance", "backup", "host", "pool", "snapshot", "sr", "vm", "xo-lite"]
---

XOA-HL es el appliance, una máquina virtual lista para usar, que ejecuta Xen Orchestra. Desde el navegador permite administrar sus hosts XCP-hl y sus máquinas virtuales. Estas guías explican cómo configurarlo, ejecutar VM, protegerlas y mantenerlo todo actualizado.

{{< callout type="info" >}}
**Aplicable a** XOA-HL `v5.113.2_e281c536-ce40` (Xen Orchestra 5.113.2). Estas guías siguen el código publicado, pero todavía no se han probado de principio a fin en un laboratorio. Practique primero con VM de prueba.
{{< /callout >}}

## Empieza aquí {#start-here}

¿Es su primera vez con XOA-HL? Siga estas tres guías en orden.

{{< cards >}}
  {{< card link="first-login/" title="1. Primer inicio de sesión" subtitle="Inicie sesión, establezca su contraseña, elija un idioma y conecte el host." >}}
  {{< card link="create-vm/" title="2. Su primera VM" subtitle="Cargue una ISO de instalación e instale una VM de prueba." >}}
  {{< card link="backup-restore/" title="3. Copia de seguridad y restauración" subtitle="Cree una copia de seguridad de la VM y compruebe que una copia restaurada funciona." >}}
{{< /cards >}}

¿Todavía no lo ha desplegado? Primero [despliega XOA-HL desde XO Lite](/docs/start/#start-deploy-xoa). Para comprender la relación entre el host, XO Lite y el appliance, lea la [descripción de la arquitectura](/docs/start/#start-architecture).

## Máquinas virtuales {#virtual-machines}

- [Administrar VM](/docs/guides/vm-operations/): arranque y apagado, instantáneas, copias, CPU y memoria, eliminación.
- [Usar la consola de la VM](/docs/guides/vm-operations/#vm-console) y solucionar una pantalla vacía.
- [Crear una instantánea y volver a ella](/docs/guides/vm-operations/#stopped-snapshot).
- [Instalar herramientas de invitado Linux](/docs/guides/guest-tools/).
- [Crear y utilizar plantillas](/docs/guides/templates/).
- [Migrar, exportar e importar una VM](/docs/guides/vm-transfer/).

## Almacenamiento y redes {#storage-and-networks}

- [Añadir discos e interfaces de red](/docs/guides/storage-networks/).
- [Crear almacenamiento NFS para los discos de las VM](/docs/guides/storage-networks/#nfs-vm-storage).
- [Crear una red VLAN](/docs/guides/storage-networks/#host-vlan-network).
- [Diagnosticar un problema de red](/docs/guides/troubleshooting/#network-connectivity).

## Copias de seguridad y recuperación {#backup-and-recovery}

- [Programar copias de seguridad y establecer la retención](/docs/guides/backup-restore/#backup-schedules).
- [Utilizar copias de seguridad incrementales](/docs/guides/backup-restore/#delta-backups).
- [Recuperar un solo archivo](/docs/guides/backup-restore/#file-restore).
- [Copiar una VM a otro pool (DR)](/docs/guides/backup-restore/#dr-replica).
- [Crear copias de seguridad en un recurso compartido de Windows Server (SMB)](/docs/guides/backup-restore/#smb-remote).
- [Solucionar una copia de seguridad fallida](/docs/guides/troubleshooting/#backup-failures).

## Hosts, usuarios y seguridad {#hosts-users-and-security}

- [Administrar hosts y pools](/docs/guides/hosts-pools/): conexiones, botón de XO Lite y estadísticas.
- [Añadir un host a un pool](/docs/guides/hosts-pools/#pool-join).
- [Poner un host en modo de mantenimiento](/docs/guides/hosts-pools/#host-maintenance-mode).
- [Administrar usuarios, grupos y permisos](/docs/guides/permissions/).
- [Delegar recursos con una cuota](/docs/guides/permissions/#resource-set-delegation).
- [Añadir un código de un solo uso al inicio de sesión](/docs/guides/sign-in-otp/).

## Mantener XOA-HL en funcionamiento {#keep-xoa-hl-running}

- [Actualizar el appliance](/docs/guides/updates/#updating-xoa-hl-the-appliance) y [actualizar el host](/docs/guides/updates/#updating-xcp-hl-the-host).
- [Planificar el mantenimiento y comprobar el resultado](/docs/guides/maintenance/).
- [Exportar la configuración de XO](/docs/guides/configuration-backup/).
- [Crear una copia de seguridad de los metadatos del pool](/docs/guides/configuration-backup/#pool-metadata).
- [Solucionar un problema](/docs/guides/troubleshooting/).
- [Consultar lo distribuido en cada versión](/docs/reference/release-matrix/) y [leer el registro de cambios](/docs/reference/changelog/).

## Referencia {#reference}

- [Conceptos y alcance funcional](/docs/guides/concepts/)
- [Configuración del servicio](/docs/guides/configuration/)
- [Automatización con xo-cli](/docs/guides/automation/)
- [Comandos del host para usuarios de XO Lite](/docs/guides/host-commands/)
- [Glosario](/docs/guides/glossary/)
- [Páginas para colaboradores](/docs/components/)

## Ayuda y comentarios {#help-and-feedback}

La interfaz de XOA-HL y esta documentación tienen ajustes de idioma independientes. Utilice el selector de la parte superior de esta página para cambiar el idioma de la documentación. El [estado de revisión de las páginas](/docs/guides/translation-status/) indica qué páginas se han revisado.

[Comunica un problema de documentación](https://github.com/Vagrantin/xcp-hl/issues/new?title=Documentation%3A%20Guides). Incluya la dirección de la página, el paso que necesita corregirse y la versión de su appliance. Nunca incluya contraseñas ni datos privados.
