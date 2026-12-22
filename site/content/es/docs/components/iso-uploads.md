---
title: Subida de ISO en los builds
weight: 6
translationKey: iso-uploads
---

Toda herramienta que construye para XCP-hl sube sus ISO de instalación a la
biblioteca integrada del host, **XCP-HL ISO library**, y no a `Local storage`.
Solo un host sin ese SR recurre al SR que guarda los discos de las VM.
{class="lead"}

## La biblioteca de ISO {#iso-library}

| Propiedad | Valor |
|---|---|
| Nombre del SR | `XCP-HL ISO library`, escrito exactamente así: XAPI compara los nombres de SR distinguiendo mayúsculas y minúsculas |
| Tipo | `iso`, tipo de contenido `iso`, `legacy_mode=true` |
| Directorio | `/var/opt/xen/xcp-hl-iso`, en su propia partición ext4 de 20 GB con la etiqueta `xcphl-iso` |
| Marcador | `other-config:xcp-hl-managed=iso-store` |
| Creada por | El instalador y la unidad de primer arranque `xcp-hl-iso-store.service`, en las versiones de la ISO desde ce30 |

Un host no tiene biblioteca si se instaló en un disco de menos de 100 GB, se
instaló desde XCP-ng estándar o ya tenía un SR de ISO del usuario en el primer
arranque. Consulte [Almacenamiento ISO](/docs/features#iso-storage).

## La regla {#rule}

Antes de que arranque Packer, el build busca el SR de subida en el host de
destino:

| En el host de destino | Qué hace el build |
|---|---|
| La biblioteca existe, está conectada y tiene espacio para la ISO | Sube la ISO allí |
| Ningún SR tiene ese nombre | Sube la ISO al SR de los discos de las VM (`sr_name`, normalmente `Local storage`) y registra un aviso |
| La biblioteca tiene menos espacio libre que el tamaño de la ISO | Se detiene e indica el espacio libre, el tamaño de la ISO y cómo liberar espacio |
| La biblioteca no está conectada (PBD desconectado) o dos SR tienen su nombre | Se detiene e indica cómo corregirlo |

Una biblioteca llena o desconectada nunca es motivo para usar otro SR. Es un
host que hay que corregir, y un cambio silencioso devolvería las ISO a
`Local storage`.

El espacio libre es `physical_size` menos `physical_utilisation` del SR,
leídos después de un `SR.scan`. El tamaño de la ISO sale de una petición
`HEAD` a la URL de la ISO, o del archivo local. Si alguno de los dos valores
es desconocido, la comprobación se omite con un aviso. La biblioteca tiene
20 GB en total, así que elimine las ISO que ya no necesite:

```bash
xe vdi-list sr-name-label="XCP-HL ISO library" params=uuid,name-label,virtual-size
xe vdi-destroy uuid=<uuid>
```

Si la partición de la biblioteca no está montada, XAPI sigue mostrando el SR
como conectado e indica el tamaño del sistema de archivos raíz del dom0, así
que una subida acaba en el disco raíz. [Almacenamiento ISO](/docs/features#iso-storage)
cita como causa un PBD reconectado sin reiniciar; con `xcp-hl-release-0.0.5-5`,
un simple `xe pbd-unplug` seguido de `xe pbd-plug` dejó la partición montada
(2026-12-22). En caso de duda, ejecute `mountpoint /var/opt/xen/xcp-hl-iso`
antes de un build.

## Packer: definir `sr_iso_name` {#packer}

Con el plugin
[`ddelnano/xenserver`](https://github.com/ddelnano/packer-plugin-xenserver),
`sr_name` guarda los discos de la VM y `sr_iso_name` recibe todos los discos
que sube el plugin: la ISO, un CD `cd_files` y un disquete `floppy_files`.
Defina ambos, con el nombre que encontró el build:

```json
"sr_name": "Local storage",
"sr_iso_name": "XCP-HL ISO library",
```

Un `sr_iso_name` vacío no significa `sr_name`: el plugin v0.11.4 sube entonces
al SR predeterminado del pool. Escriba siempre el nombre encontrado.

El plugin busca un disco para reutilizar (`iso_name`) por su etiqueta en todos
los SR, así que un disco que ya está en la biblioteca se encuentra igual que
uno en `Local storage`.

El 2026-12-22, en un host XCP-hl con `xcp-hl-release-0.0.5-5`, una ejecución
real de Packer con el plugin v0.11.4 puso la ISO y un disquete `floppy_files`
en la biblioteca (mismo sha256), y solo el disco de la VM en `Local storage`.
Con la biblioteca renombrada, la misma ejecución puso los tres en
`Local storage`. El marcador `temp=temp` y una etiqueta renombrada sobreviven a
un `SR.scan`.

## Herramientas que siguen la regla {#tools}

| Herramienta | Ajuste |
|---|---|
| `xoa-vm-agent` en [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration), que construye la imagen XOA-HL publicada. Desde xoa-vm-agent 0.3.9.6 ([xcp-orchestrator-v0.3.9.6](https://github.com/Vagrantin/buildorchestration/releases/tag/xcp-orchestrator-v0.3.9.6), [buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52)) | `SR_ISO_NAME` en su build.config (predeterminado `XCP-HL ISO library`; `""` envía las ISO a `SR_NAME`) |

Una herramienta nueva que sube ISO a un host XCP-hl sigue la misma regla y
documenta su ajuste aquí.
