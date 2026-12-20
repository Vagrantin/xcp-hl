---
title: "Comandos del host para usuarios de XO Lite"
linkTitle: "Comandos del host"
description: "Comandos xe listos para copiar en la consola del host: buscar UUID, añadir ISO, gestionar y eliminar con seguridad VM y discos, y revisar el host y su red."
weight: 93
translationKey: xoa-manual-host-commands
translationStatus: reviewed
sourceRevision: sha256:706498862a63c24c31543f1f8567e020e8d7b69079b008a35e6f5c339a24f017
glossaryTerms: ["host", "sr", "vm", "snapshot", "xo-lite"]
---

Sin XOA-HL, algunas tareas todavía no tienen pantalla en XO Lite: añadir archivos ISO, insertar un CD en una VM existente, cambiar la CPU o la memoria, añadir un disco o revertir una instantánea. Esta página indica los comandos para esas tareas. Usted los escribe en la consola del host, como usuario `root`.

{{< callout type="info" >}}
**Se aplica a** hosts XCP-hl basados en XCP-ng 8.3, con XO Lite CE `0.21.0-40` y `xcp-hl-release` `0.0.5` (los paquetes incluidos en las versiones ISO `v8.3-ce56` y `v8.3-ce57`). La sintaxis de los comandos se comprobó con `xe help` y con comandos de lista de solo lectura en un host de laboratorio con XCP-ng 8.3.0 el 2026-12-17. Los comandos que cambian algo no se ejecutaron para esta página, salvo los comandos de eliminación, que se ejecutaron en una VM desechable el 2026-12-20. Practique primero con una VM de prueba.
{{< /callout >}}

## Antes de empezar {#before-you-begin}

- **Abra la consola.** En XO Lite, seleccione el host y abra la pestaña **Consola**. Si puede conectarse al host por SSH como `root`, un cliente SSH es más cómodo: puede pegar los comandos.
- **Sustituya los valores de ejemplo.** Sustituya `<vm-uuid>`, `<sr-uuid>` y los demás valores entre corchetes angulares por sus propios valores. No escriba los corchetes angulares.
- **Indique siempre la VM.** Añada `uuid=<vm-uuid>` a cada comando de VM. El texto de `xe help` indica que un comando de VM sin selector se aplica a todas las VM.
- **Un comando cada vez.** Lea el resultado antes de escribir el siguiente comando. La mayoría de los comandos no muestran nada, o solo un UUID, cuando funcionan.

## Use XO Lite cuando pueda hacerlo {#xo-lite-first}

XO Lite muestra lo que cambia y es más difícil equivocarse. Use un comando solo cuando no exista la pantalla.

| Tarea | En XO Lite `0.21.0` | Comando en esta página |
| --- | --- | --- |
| Arrancar, apagar o reiniciar una VM | Página de la VM, menú **Cambiar estado** | [Arrancar, detener y reiniciar](#vm-power) |
| Crear una instantánea | Página de la VM, menú **Acciones adicionales**, **Instantánea** | [Instantáneas](#vm-snapshots) |
| Crear una VM desde una ISO | Página del pool, **Nueva VM**, campo **ISO/DVD** | No se trata aquí |
| Insertar o expulsar un CD en una VM existente | Sin pantalla (la pestaña **Amacenamiento** de la VM aún no está disponible) | [Insertar o expulsar una ISO](#vm-cd) |
| Cambiar las vCPU o la memoria | Sin pantalla (la pestaña **Sistema** de la VM solo muestra los valores) | [Cambiar las vCPU y la memoria](#vm-resources) |
| Añadir un disco, revertir una instantánea, añadir archivos ISO | Sin pantalla | Esta página |
| Revisar la memoria y las redes del host | Pestañas **Panel** y **Red** del host | [Host y red](#host-network) |
| Eliminar una VM | Lista **Máquinas virtuales**: seleccione la VM y luego **Eliminar**. Los discos se quedan en el SR ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)) | [Eliminar VM y discos](#delete) |

## Buscar los UUID {#find-uuids}

La mayoría de los comandos necesitan el UUID de un objeto. Liste los objetos con `params=` para elegir las columnas que se muestran:

```bash
xe vm-list is-control-domain=false params=uuid,name-label,power-state
xe sr-list params=uuid,name-label,type,content-type
xe host-list params=uuid,name-label,address
xe network-list params=uuid,name-label,bridge
```

`--minimal` muestra solo los valores, separados por comas y sin etiquetas. Úselo con una sola columna. Puede guardar el resultado en una variable del shell para no tener que escribir un UUID largo:

```bash
xe vm-list name-label="My test VM" params=uuid --minimal
VM=$(xe vm-list name-label="My test VM" params=uuid --minimal)
echo "$VM"
```

El nombre debe coincidir exactamente, también en mayúsculas y minúsculas. Si `echo` muestra dos UUID separados por una coma, hay dos VM con el mismo nombre: en ese caso, copie el UUID correcto de `xe vm-list`. Después, puede escribir `uuid=$VM` en lugar de `uuid=<vm-uuid>`. La variable se pierde al cerrar la consola.

`xe vm-list` no muestra instantáneas ni plantillas. `is-control-domain=false` oculta el dominio de control del propio host.

## Añadir archivos ISO {#iso-library}

Una biblioteca ISO es un SR (repositorio de almacenamiento) que contiene imágenes de instalación. Las VM leen la ISO desde ahí como un CD.

### Buscar la biblioteca ISO {#find-iso-library}

```bash
xe sr-list content-type=iso params=uuid,name-label,type
xe sr-list other-config:xcp-hl-managed=iso-store params=uuid --minimal
df -h /var/opt/xen/xcp-hl-iso
```

Un host instalado desde una ISO de XCP-hl en un disco de 100 GB o más tiene una biblioteca integrada llamada **XCP-HL ISO library**. Es una partición de 20 GB montada en `/var/opt/xen/xcp-hl-iso`. El segundo comando muestra su UUID. Si no muestra nada, este host no tiene biblioteca integrada: consulte [Sin biblioteca integrada](#no-iso-library).

**XCP-ng Tools** contiene las herramientas de invitado. **DVD drives** es la unidad física del host. No ponga sus archivos en ninguno de los dos.

### Copiar una ISO en la biblioteca integrada {#copy-iso}

Elija una forma de copiar el archivo:

- **Desde otro equipo**, con acceso SSH al host. Ejecute esto en el otro equipo (Linux, macOS, o Windows 10 y posteriores en una terminal):

  ```bash
  scp ./debian-13.2.0-amd64-netinst.iso root@<host-ip>:/var/opt/xen/xcp-hl-iso/
  ```

- **Desde Internet**, si el host tiene acceso. Ejecute esto en el host, con la dirección de descarga del sitio del proveedor:

  ```bash
  cd /var/opt/xen/xcp-hl-iso
  curl -fLO https://<vendor-site>/<file>.iso
  ```

Después, en el host:

1. Compare la suma de verificación con la que publica el proveedor:

   ```bash
   sha256sum /var/opt/xen/xcp-hl-iso/<file>.iso
   ```

2. Vuelva a analizar la biblioteca para que XCP-ng vea el archivo nuevo:

   ```bash
   xe sr-scan uuid=<iso-sr-uuid>
   ```

3. Liste los archivos ISO que pueden usar las VM:

   ```bash
   xe cd-list
   ```

**Comprobación:** el nombre del archivo aparece en `xe cd-list` y en el campo **ISO/DVD** del formulario **Nueva VM** de XO Lite.

Copie los archivos solo en la carpeta de la biblioteca. Nunca copie una ISO en `/root`, `/tmp` ni en otra carpeta del disco del sistema del host: es pequeño, y un disco del sistema lleno puede impedir que el host funcione.

Para eliminar una ISO, compruebe primero que ninguna VM la usa con `xe vbd-list type=CD empty=false params=vm-name-label,vdi-name-label`. Después, elimine el archivo y vuelva a analizar:

```bash
rm /var/opt/xen/xcp-hl-iso/<file>.iso
xe sr-scan uuid=<iso-sr-uuid>
```

### Sin biblioteca integrada {#no-iso-library}

La partición del sistema del host tiene solo unos 18 GB, y el host necesita ese espacio para sus registros y actualizaciones. No la llene con archivos ISO. Elija un lugar para la biblioteca, en este orden:

1. **Un recurso compartido NFS o SMB** en un NAS u otro servidor. Los archivos ISO quedan fuera del host.
2. **Un disco libre** en el host, usado solo para archivos ISO.
3. **Una carpeta en el disco del sistema**, solo como último recurso, para una ISO pequeña cada vez. Elimine la ISO después de la instalación.

**Recurso compartido NFS.** Sustituya el servidor y la ruta de exportación:

```bash
xe sr-create host-uuid=<host-uuid> name-label="NFS ISO library" type=iso content-type=iso shared=true device-config:location=<nfs-server>:/<export-path>
```

**Recurso compartido SMB.** La contraseña se ve en la pantalla, queda en el historial del shell y se guarda en la configuración del SR. Use una cuenta que solo pueda leer este recurso compartido:

```bash
xe sr-create host-uuid=<host-uuid> name-label="SMB ISO library" type=iso content-type=iso shared=true device-config:location=//<server>/<share> device-config:type=cifs device-config:username=<user> device-config:cifspassword=<password>
```

Estos dos comandos usan los mismos ajustes que envía Xen Orchestra al crear una biblioteca ISO NFS o SMB. No se ejecutaron en un host de laboratorio para esta página. Copie los archivos ISO al recurso compartido desde su equipo y después ejecute `xe sr-scan` en el SR nuevo.

**Disco libre.** `mkfs.ext4` borra todo el disco. Use un disco solo si `lsblk` no muestra para él ninguna partición, ningún `FSTYPE` y ningún `MOUNTPOINT`, y si XO Lite no lo muestra como almacenamiento. En estos comandos, `/dev/sdb` es un ejemplo: sustitúyalo por su disco.

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,MOUNTPOINT
mkfs.ext4 -L isolib /dev/sdb
mkdir -p /var/opt/xen/isolib
echo 'LABEL=isolib /var/opt/xen/isolib ext4 defaults,nofail 0 2' >> /etc/fstab
mount /var/opt/xen/isolib
df -h /var/opt/xen/isolib
```

Después, cree la biblioteca en esa carpeta. Para una carpeta en el disco del sistema, use el mismo comando con una carpeta como `/var/opt/xen/iso-small`, después de crearla con `mkdir -p`:

```bash
xe sr-create host-uuid=<host-uuid> name-label="Local ISO library" type=iso content-type=iso shared=false device-config:location=/var/opt/xen/isolib device-config:legacy_mode=true
```

El comando muestra el UUID del SR nuevo. Copie los archivos ISO en la carpeta como en [Copiar una ISO](#copy-iso), con su carpeta en lugar de `/var/opt/xen/xcp-hl-iso`. Después del siguiente reinicio del host, compruebe con `df -h /var/opt/xen/isolib` que el disco vuelve a estar montado.

## Gestionar las VM {#vm-commands}

### Arrancar, detener y reiniciar {#vm-power}

```bash
xe vm-start uuid=<vm-uuid>
xe vm-shutdown uuid=<vm-uuid>
xe vm-reboot uuid=<vm-uuid>
xe vm-list uuid=<vm-uuid> params=name-label,power-state
```

`vm-shutdown` y `vm-reboot` piden al sistema operativo invitado que se apague de forma ordenada. Si el invitado no responde, no terminan. Solo en ese caso, fuerce la operación:

```bash
xe vm-shutdown uuid=<vm-uuid> --force
xe vm-reboot uuid=<vm-uuid> --force
```

Un apagado forzado es como desenchufar el cable de alimentación: se pierden los datos que el invitado no ha guardado.

### Insertar o expulsar una ISO {#vm-cd}

```bash
xe cd-list
xe vm-cd-list uuid=<vm-uuid>
xe vm-cd-insert uuid=<vm-uuid> cd-name="<file>.iso"
xe vm-cd-eject uuid=<vm-uuid>
```

`cd-name` es el nombre del archivo tal como lo muestra `xe cd-list`. `vm-cd-insert` necesita exactamente una unidad de CD vacía en la VM, y `vm-cd-eject` exactamente una unidad de CD.

Si la VM no tiene unidad de CD, detenga la VM, liste sus números de dispositivo libres y añada una unidad con la ISO dentro. Use un número libre de la lista en lugar de `3`:

```bash
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
xe vm-cd-add uuid=<vm-uuid> cd-name="<file>.iso" device=3
```

### Cambiar las vCPU y la memoria {#vm-resources}

Detenga primero la VM: estos valores solo se pueden cambiar en una VM detenida (halted). Revise los valores actuales:

```bash
xe vm-list uuid=<vm-uuid> params=power-state,VCPUs-max,VCPUs-at-startup,memory-static-max,memory-dynamic-max
```

**vCPU.** Para dar 4 vCPU a la VM, ajuste primero el máximo y después el número al arrancar:

```bash
xe vm-param-set uuid=<vm-uuid> VCPUs-max=4
xe vm-param-set uuid=<vm-uuid> VCPUs-at-startup=4
```

Para reducir el número, ejecute los dos comandos en el orden inverso: el número al arrancar no puede ser mayor que el máximo.

**Memoria.** Revise la memoria libre del host (el resultado está en bytes) y después asigne a la VM una cantidad fija, aquí 4 GiB:

```bash
xe host-compute-free-memory
xe vm-memory-limits-set uuid=<vm-uuid> static-min=4GiB dynamic-min=4GiB dynamic-max=4GiB static-max=4GiB
```

**Comprobación:** ejecute de nuevo el comando `xe vm-list` anterior y arranque la VM. Si no arranca porque al host le falta memoria, use un valor menor.

### Añadir un disco {#vm-add-disk}

Detenga la VM. Busque un SR para discos de VM (`content-type` es `user`) y un número de dispositivo libre:

```bash
xe sr-list content-type=user params=uuid,name-label,physical-size,physical-utilisation
xe vm-param-get uuid=<vm-uuid> param-name=allowed-VBD-devices
```

Cree un disco de 20 GiB y conéctelo a la VM. El primer comando muestra el UUID del disco nuevo. Sustituya `1` por un número de dispositivo libre:

```bash
xe vdi-create sr-uuid=<sr-uuid> name-label="<vm-name> data" virtual-size=20GiB type=user
xe vbd-create vm-uuid=<vm-uuid> vdi-uuid=<vdi-uuid> device=1 bootable=false mode=RW type=Disk
```

Tenga en cuenta que `vbd-create` indica la VM con `vm-uuid=`, no con `uuid=`. Arranque la VM. El disco nuevo está vacío: particiónelo y formatéelo dentro del sistema operativo invitado.

### Instantáneas {#vm-snapshots}

```bash
xe vm-snapshot uuid=<vm-uuid> new-name-label="before-update"
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label,snapshot-time
```

Para volver a una instantánea, apague la VM, revierta y después arranque la VM. Todo lo escrito después de la instantánea se pierde:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe snapshot-revert snapshot-uuid=<snapshot-uuid>
xe vm-start uuid=<vm-uuid>
```

Para eliminar una instantánea y sus discos:

```bash
xe snapshot-uninstall snapshot-uuid=<snapshot-uuid>
```

Una instantánea se guarda en el mismo SR que la VM. No es una copia de seguridad: si se pierde el SR, también se pierde la instantánea.

## Eliminar VM y discos {#delete}

{{< callout type="warning" >}}
**Una eliminación no se puede deshacer.** No hay papelera, y XO Lite `0.21.0` no puede exportar una VM a un archivo: su menú **Exportar** solo guarda la tabla de VM. `vdi-destroy` no hace ninguna pregunta y elimina un disco incluso cuando está conectado a una VM detenida. Siga todas las reglas de abajo. Los comandos de esta sección se ejecutaron en una VM desechable el 2026-12-20.
{{< /callout >}}

### Reglas de seguridad {#delete-safety}

1. **Guarde primero lo que necesite.** Copie los archivos importantes fuera del invitado. Si el SR tiene espacio, conserve una copia completa: en XO Lite, seleccione la VM en la lista **Máquinas virtuales** y luego **Copiar**. Una instantánea no le protege: `vm-uninstall` también elimina las instantáneas de la VM.
2. **Compruebe antes de eliminar.** Ejecute primero el comando de lista con el UUID exacto. Compruebe que muestra un solo objeto, con el nombre que espera.
3. **Use siempre `uuid=`.** Nunca elimine por nombre ni omita el selector. Un comando sin selector actúa sobre todos los objetos.
4. **Detenga primero la VM** con `xe vm-shutdown uuid=<vm-uuid>`.
5. **Compruebe que ninguna VM usa el disco.** `xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label` no debe mostrar nada antes de ejecutar `vdi-destroy`.
6. **No toque los objetos del sistema.** Nunca elimine el dominio de control, una plantilla, un SR de ISO ni un disco cuyo nombre no conozca. Ante la duda, consérvelo: un disco sin usar solo ocupa espacio.
7. **Anótelo.** Copie los UUID y los nombres en una nota antes de eliminar. Los necesitará si algo sale mal.
8. **No añada `--force`.** Sin esta opción, `vm-uninstall` muestra la lista de lo que va a destruir y espera a que usted escriba `yes`. Lea esa lista. Cualquier otra respuesta cancela.

### Eliminar una VM y sus discos {#delete-vm}

Compruebe la VM, sus discos y sus instantáneas:

```bash
xe vm-list uuid=<vm-uuid> params=uuid,name-label,power-state
xe vm-disk-list uuid=<vm-uuid> vdi-params=uuid,name-label,virtual-size
xe snapshot-list snapshot-of=<vm-uuid> params=uuid,name-label
```

Apáguela y luego desinstálela:

```bash
xe vm-shutdown uuid=<vm-uuid>
xe vm-uninstall uuid=<vm-uuid>
```

`vm-uninstall` muestra las VM y los discos que va a destruir y luego `Type 'yes' to continue`. Elimina la VM, sus instantáneas y los discos que pertenecen a la VM. Un disco pertenece a la VM cuando su enlace con la VM lleva un indicador `owner`. Las VM creadas a partir de una plantilla lo tienen. Dos tipos de disco no lo tienen, así que se quedan en el SR:

- un disco que usted añadió con `vdi-create` y `vbd-create` ([Añadir un disco](#vm-add-disk));
- el disco de una VM importada desde un archivo XVA, como un despliegue de XOA-HL.

Después de `vm-uninstall`, busque estos discos como se indica en la sección siguiente. No use `xe vm-destroy`: solo elimina la VM y conserva todos los discos. La acción **Eliminar** de XO Lite `0.21.0` hace lo mismo ([#452](https://github.com/Vagrantin/xcp-hl/issues/452)).

### Buscar y eliminar discos que ninguna VM usa {#orphan-disks}

Un disco se queda en el SR después de **Eliminar** en XO Lite, después de `vm-destroy`, después de `vm-uninstall` de una VM con discos que no le pertenecen y después de un despliegue de XOA cancelado o fallido ([#453](https://github.com/Vagrantin/xcp-hl/issues/453)). Liste los discos de un SR que no están conectados a ninguna VM:

```bash
xe vdi-list sr-uuid=<sr-uuid> vbd-uuids= is-a-snapshot=false managed=true params=uuid,name-label,virtual-size
```

`vbd-uuids=` deja solo los discos sin enlace con una VM. Los discos de instantáneas y las copias internas quedan fuera. No todos los discos de esta lista sobran: también aparecen los archivos ISO guardados en el SR y los discos conservados a propósito. Compruebe cada uno por su nombre, su tamaño y sus notas. El disco de un despliegue de XOA-HL ocupa unos 10 GB y se llama `Packer-disk-0`.

Compruebe el disco una vez más y luego elimínelo:

```bash
xe vdi-list uuid=<vdi-uuid> params=uuid,name-label,virtual-size,vbd-uuids
xe vbd-list vdi-uuid=<vdi-uuid> params=vm-name-label
xe vdi-destroy uuid=<vdi-uuid>
```

El comando `vbd-list` no debe mostrar nada. `vdi-destroy` no muestra nada ni pregunta nada cuando funciona.

## Host y red {#host-network}

```bash
xe host-list params=uuid,name-label,address
xe host-param-get uuid=<host-uuid> param-name=software-version param-key=product_version
xe host-compute-free-memory
xe host-list params=name-label,memory-total,memory-free
df -h /
```

Los valores de memoria están en bytes. No use `free -m` para revisar la memoria de las VM: en el host solo muestra la memoria del propio dominio de control. `df -h /` muestra el espacio libre en la partición del sistema del host.

Redes e interfaces físicas (PIF):

```bash
xe network-list params=uuid,name-label,bridge
xe pif-list params=device,MAC,IP,management,currently-attached
xe pif-list management=true params=device,IP,IP-configuration-mode
```

El último comando muestra la interfaz de administración y su dirección: la que usa para abrir XO Lite. Cambiarla no se trata aquí. Un error puede dejarle sin acceso al host.

### Reiniciar la pila de administración {#toolstack-restart}

Si XO Lite y los comandos `xe` dejan de responder mientras el host sigue encendido, puede reiniciar los servicios de administración:

```bash
xe-toolstack-restart
```

Las VM en ejecución siguen funcionando. XO Lite y `xe` se detienen un momento, y las tareas en curso, como una copia o una importación, fallan. No lo use como solución habitual: anote primero el problema y después consulte la [solución de problemas](/docs/guides/troubleshooting/).

## Actualizaciones del host {#host-updates}

El host se actualiza con `yum`, desde los repositorios de XCP-ng y XCP-hl. Sin XOA-HL no hay pestaña **Patches**: siga [Actualizar el host desde la línea de comandos](/docs/guides/updates/#updating-xcp-hl-the-host). El appliance XOA-HL se actualiza por separado, con `dnf`, dentro de la VM del appliance. Nunca ejecute comandos `dnf` en el host, ni los comandos `yum` del host en el appliance.

## Comandos que cambian o eliminan datos {#destructive}

| Comando | Qué hace |
| --- | --- |
| `vm-shutdown --force`, `vm-reboot --force` | Detiene la VM como un corte de corriente. Se pierden los datos no guardados en el invitado. |
| `snapshot-revert` | Devuelve la VM a la instantánea. Todo lo escrito después se pierde. |
| `snapshot-uninstall` | Elimina la instantánea y sus discos. |
| `vm-uninstall` | Elimina la VM, sus instantáneas y los discos que le pertenecen. |
| `vm-destroy` | Elimina la VM y deja todos sus discos en el SR. |
| `vdi-destroy` | Elimina el disco y sus datos, sin confirmación, incluso si el disco está conectado a una VM detenida. |
| `rm` en una carpeta de biblioteca ISO | Elimina el archivo ISO. |
| `mkfs.ext4` | Borra todo el disco que usted indique. |
| `xe-toolstack-restart` | Detiene las tareas en curso, como importaciones y copias. |
| Cualquier comando `xe vm-` sin `uuid=` | Puede actuar sobre todas las VM. |

Antes de eliminar nada, lea las [reglas de seguridad](#delete-safety). Esta página no trata los comandos que eliminan u olvidan SR (`sr-destroy`, `sr-forget`), ni los que cambian la configuración de red del host. No los ejecute sin un plan de recuperación probado.

## Problemas frecuentes {#problems}

| Problema | Qué revisar |
| --- | --- |
| Un comando no encuentra nada o indica que un UUID no es válido | Liste de nuevo los objetos y copie el UUID. Los nombres distinguen mayúsculas y minúsculas. El UUID de una instantánea no es el de una VM. |
| Una ISO nueva no aparece en `xe cd-list` | Compruebe que el nombre del archivo termina en `.iso` y que está en la carpeta de la biblioteca. Ejecute de nuevo `xe sr-scan`. |
| La biblioteca integrada parece vacía | Ejecute `mount /var/opt/xen/xcp-hl-iso` y después `xe sr-scan`. Puede ocurrir después de desconectar y volver a conectar el SR sin reiniciar el host. |
| `No space left on device` durante la copia | Ejecute `df -h` en la carpeta de destino. Elimine el archivo incompleto. Libere espacio o use una biblioteca más grande. |
| `vm-cd-insert` falla | Ejecute `xe vm-cd-list`. Expulse primero el CD actual, o añada una unidad como en [Insertar o expulsar una ISO](#vm-cd). |
| La VM no arranca después de cambiar su tamaño | Puede que al host le falte memoria libre. Reduzca la memoria con `vm-memory-limits-set` o detenga otra VM. |

## Próximos pasos {#next-steps}

- [Conectar una biblioteca ISO NFS desde XOA-HL](/docs/guides/storage-networks/#nfs-iso-library)
- [Gestionar las VM desde XOA-HL](/docs/guides/vm-operations/)
- [Actualizar el host](/docs/guides/updates/#updating-xcp-hl-the-host)
- [Solución de problemas](/docs/guides/troubleshooting/)

{{< details title="Fuentes" closed="true" >}}
- **Biblioteca ISO integrada**: [script de primer arranque que crea el SR ISO](https://github.com/Vagrantin/xcp-ng-ce-iso/blob/ef74c7dc089dbf46bbd827b690b5cdbf14c7313e/patches/host-installer-iso-sr.patch) y la [descripción del almacenamiento ISO](/docs/features/#iso-storage).
- **Ajustes ISO NFS y SMB**: [creación de SR ISO en Xen Orchestra](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-server/src/api/sr.mjs) y el [formato de dirección NFS ISO](https://github.com/vatesfr/xen-orchestra/blob/e281c536d3b1e97ccfb3b0826f91b7dbb6c4478c/packages/xo-web/src/xo-app/new/sr/index.js).
- **Pantallas de XO Lite**: [menús de la VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmHeader.vue) y la [pestaña de almacenamiento de la VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/pages/vm/%5Buuid%5D/storage.vue) en XO Lite 0.21.0.
- **Sintaxis de los comandos**: `xe help <command>` en XCP-ng 8.3.0.
- **Comportamiento de la eliminación**: `vm-uninstall`, `vdi-destroy` y el filtro `vbd-uuids=` se ejecutaron en una VM desechable con XCP-ng 8.3.0 el 2026-12-20. En XO Lite 0.21.0: [barra de acciones de VM](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/components/vm/VmsActionsBar.vue) y [operación de eliminación](https://github.com/vatesfr/xen-orchestra/blob/xo-lite-v0.21.0/@xen-orchestra/lite/src/libs/xen-api/operations/vm-operations.ts).
{{< /details >}}
