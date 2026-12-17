---
title: Actualizaciones
weight: 3
translationKey: updates
aliases: ["/es/updates.html"]
---

XCP-hl y XOA-HL se actualizan mediante paquetes firmados sin reinstalar para las actualizaciones habituales. El host (XCP-hl) se actualiza desde la pestaña **Patches** de Xen Orchestra, igual que XCP-ng original. El appliance (XOA-HL) se actualiza desde su propia página de ajustes **XOA-HL Updates**.
{class="lead"}

Los repositorios de paquetes usan `rpm.xcp-hl.org` tras el traslado seguido en [#190](https://github.com/Vagrantin/xcp-hl/issues/190). Una actualización de `xcp-hl-release` o `xoa-hl` incorpora las nuevas direcciones de repositorio. Las direcciones antiguas se mantienen durante la transición. Los comandos de inicialización siguientes usan la nueva dirección.

Las dos partes de esta página siguen el mismo esquema: pasos en Xen Orchestra, equivalente por línea de comandos, funcionamiento interno y vuelta a una versión anterior.

## Actualizar XCP-hl (el host del hipervisor) {#updating-xcp-hl-the-host}

{{< callout type="info" >}}
**Se aplica a** la imagen XOA-HL `xoa-image-20261022-a280852`, paquete `v5.113.2_e281c536-ce40` (Xen Orchestra 5.113.2). Se basa en el código publicado; la instalación de paquetes del host y su reinicio todavía no se han probado en un laboratorio con esta versión.
{{< /callout >}}

### En Xen Orchestra {#in-xen-orchestra}

1. **Compruebe si hay actualizaciones pendientes.** En `Home > Hosts`, un host con actualizaciones pendientes muestra una insignia roja con el número de parches que faltan.

   {{< screenshot src="updates/xcp-hl-1-missing-patches.png" alt="Lista de hosts: una insignia roja cuenta los parches pendientes del host" >}}

2. **Abra la pestaña Patches del host.** Seleccione el host y después **Patches**. La pestaña enumera cada paquete con nombre, descripción, versión, release y tamaño de descarga; el icono del ojo muestra su registro de cambios RPM. La vista del pool, `Home > Pools > <pool> > Patches`, enumera los paquetes pendientes del maestro del pool; compruebe cada host por separado antes de actuar sobre todo el pool.

   {{< screenshot src="updates/xcp-hl-2-patches-tab.png" alt="La pestaña Patches del host con los paquetes disponibles" >}}

3. **Elija el alcance deseado.** En la pestaña Patches del host, **Install all patches** actúa sobre ese host. En la del pool, **Install pool patches** actúa sobre todos los hosts del pool, empezando por el maestro. Compruebe la identidad del host y del pool antes de confirmar cualquiera de las acciones.

   {{< screenshot src="updates/xcp-hl-3-installing.png" alt="La pestaña Patches durante la instalación de los parches del pool" >}}

   {{< callout type="warning" >}}
   Ninguno de los botones selecciona paquetes individuales de XCP-ng. Para cada host seleccionado, `updater.py` ejecuta un único `yum update` sobre los repositorios habilitados de XCP-ng y XCP-hl, por lo que también incluye las actualizaciones pendientes de XCP-ng. Es una operación conjunta de paquetes, no una garantía de reversión atómica. La acción del pool procesa los hosts uno a uno, empezando por el maestro; no evacua las VM ni reinicia los hosts. Para actualizar solo paquetes XCP-hl concretos, utilice la vía de línea de comandos indicada abajo.
   {{< /callout >}}

4. **Espere a que termine la tarea y actualice la conexión con el host.** En esta versión de XO, el botón llama al complemento actualizador del host y reinicie después el agente XAPI del host seleccionado tras instalar. Puede producirse una desconexión temporal del host. Este paso no llama al actualizador del appliance XOA-HL ni reinicia `xo-server`. Si la conexión no se recupera, conserve el error e inspeccione el host desde una consola independiente antes de volver a intentarlo.

5. **Verifique el resultado.** Actualice el inventario del host y pool previstos, el resultado de la tarea, la lista de paquetes/versiones, el número de parches pendientes y la indicación de reinicio necesario. Que desaparezca una insignia no demuestra por sí solo que el host se haya reiniciado ni que los invitados y el almacenamiento estén bien.

   {{< screenshot src="updates/xcp-hl-5-up-to-date.png" alt="La pestaña Patches con el host completamente actualizado" >}}

### Probar una actualización de host en un pool de laboratorio de un solo host {#host-patch-pilot}

Haga su primera actualización en un pool de laboratorio que pueda reconstruir, no en uno del que dependa. Una prueba con un solo host no demuestra cómo se comporta un pool de varios hosts durante una actualización.

**Antes de empezar**

- Utilice un **pool de laboratorio de un solo host** cuya versión conozca, sin VM normales, tareas de copia en ejecución, HA ni appliance XOA-HL ejecutándose en ese host.
- Mantenga una consola independiente del host, un plan de recuperación del host y de la red, y una conexión XOA-HL independiente.
- Reserve una ventana aprobada para todo el conjunto de paquetes (originales y HomeLab). Decida el reinicio por separado.

1. Registre las versiones de imagen, paquete y XO anteriores, los UUID del host y del pool, el maestro, la dirección de administración, las versiones de paquetes instalados, los identificadores de repositorio habilitados, los estados de alimentación y habilitación del host y la lista exacta de paquetes pendientes. En la **consola del host**, ejecute `yum check-update` y compárelo con la pestaña **Patches**. Deténgase si la comprobación falla o la lista no es la esperada. `yum check-update` puede devolver el estado 100 cuando existen actualizaciones; es normal.
2. En el **navegador de XOA-HL**, abra `/#/hosts/<host-id>/patches`, seleccione **Install all patches**, compruebe el host y confirme una vez. Seleccionar una fila no limita la actualización a ese paquete. Registre el ID de tarea, sus horas de inicio y fin y cualquier salida o error. No vuelva a pulsar durante una desconexión temporal ni inicie una actualización por línea de comandos al mismo tiempo.
3. Al terminar la tarea, compare con sus notas desde la consola independiente y el inventario XOA-HL actualizado: versiones instaladas, parches restantes, accesibilidad del host, estados de habilitación y alimentación, red de administración y conexiones de SR. Si falla la tarea o no vuelve la conexión, conserve los registros y el estado real de los paquetes. Una actualización parcial requiere el plan de recuperación o reconstrucción del propietario del host; no suponga que se ha revertido.
4. Si la interfaz indica que hace falta reiniciar, planifique un reinicio **independiente**, aprobado, con el pool vacío. Compruebe que no haya aparecido ninguna VM ni tarea de copia y seleccione una vez **Reboot to apply updates** en la pestaña Patches del host. No acepte indicaciones para forzar el reinicio ni saltarte una suspensión bloqueada, una copia de seguridad o una comprobación de versión. Espere al host desde la consola independiente y compruebe de nuevo la conexión XOA-HL, los paquetes, la indicación de reinicio, la red y los SR. Si el botón o la tarea se comportan de forma inesperada, deténgase y regístrelo. No fuerce un segundo reinicio.

**Comprobación:** el host es accesible, sus paquetes coinciden con las versiones esperadas, no quedan parches ni reinicios pendientes. Conserve las listas de paquetes de antes y después, las salidas de tarea y consola, cualquier error exacto, la decisión sobre el reinicio y la conectividad final. Aquí no se cubren instalaciones interrumpidas, recuperación ni disponibilidad en pools de producción o de varios hosts. El [mantenimiento y la evacuación del host](/docs/guides/hosts-pools/#host-maintenance-mode) es una tarea aparte con una VM de prueba en ejecución; el botón de parches no la realiza.

### Desde la línea de comandos {#from-the-command-line}

En el host:

```bash
yum check-update                   # what is available
yum update xcp-hl-release          # the repository configuration itself
yum update xo-lite-ce xoa-proxy    # only the XCP-hl packages
yum update                         # everything, as the Patches tab does
```

### Cómo funciona {#how-it-works}

XCP-ng incluye un complemento XAPI, `updater.py`, al que Xen Orchestra solicita la lista de actualizaciones disponibles. XOA-HL está modificado para incluir los repositorios XCP-hl en esa solicitud; por eso aparecen sus paquetes junto a los de XCP-ng.

Los repositorios se definen en un único archivo, `/etc/yum.repos.d/xcp-hl.repo`, propiedad del paquete `xcp-hl-release`:

| ID del repositorio | Contenido | Publicado desde |
|---|---|---|
| `xcp-hl-base` | `xcp-hl-release` | [`xcp-hl`](https://github.com/Vagrantin/xcp-hl) |
| `xcp-hl-xolite` | `xo-lite-ce` | [`xolite-ce`](https://github.com/Vagrantin/xolite-ce) |
| `xcp-hl-xoa-proxy` | `xoa-proxy` | [`xoa-proxy`](https://github.com/Vagrantin/xoa-proxy) |

{{< callout type="error" >}}
No cambie los nombres de las secciones de ese archivo. Xen Orchestra pasa esos ID a `updater.py`, que solo enumera actualizaciones de los repositorios indicados. Renombrar una sección no provoca ningún error: sus paquetes desaparecen silenciosamente de la pestaña Patches.
{{< /callout >}}

Los ajustes se distribuyen como paquete para que los cambios lleguen a un host instalado, en lugar de depender de un archivo copiado una sola vez. Sus cambios llegan al host mediante `yum update xcp-hl-release`.

### Configuración inicial en un host existente {#first-time-setup-on-an-existing-host}

Los hosts instalados desde una ISO anterior al paquete `xcp-hl-release` necesitan una inicialización única. Después, yum gestiona la configuración.

```bash
curl -L -o /etc/yum.repos.d/xcp-hl.repo \
  https://rpm.xcp-hl.org/xcp-hl.repo

rpm --import https://rpm.xcp-hl.org/xcp-ng-ce-public.asc

yum clean all
yum install xcp-hl-release
```

Al instalar el paquete se sustituye el archivo recién descargado por la copia empaquetada, conservando el suyo como `xcp-hl.repo.rpmorig`. Solo se diferencian en el origen de la clave de firma: la copia descargada la obtiene mediante HTTPS; la empaquetada utiliza la clave local instalada por el paquete.

Las ISO más recientes ya incluyen `xcp-hl-release`, por lo que este paso no les corresponde.

### Volver a una versión anterior {#rolling-back}

Cada repositorio solo publica sus versiones más recientes, lo que limita hasta dónde puede retroceder. Para volver a una compilación anterior:

```bash
yum --showduplicates list xo-lite-ce
yum downgrade xo-lite-ce-<version>
```

## Actualizar XOA-HL (la interfaz de administración) {#updating-xoa-hl-the-appliance}

### En Xen Orchestra {#in-xen-orchestra-1}

1. **Abra la página de actualización.** En la interfaz web XOA-HL, vaya a `Settings > XOA-HL Updates`. Muestra la versión instalada. Hasta que ejecute una comprobación, el estado indica *Update status unknown*.

   {{< screenshot src="updates/xoa-hl-1-update-tab.png" alt="La página XOA-HL Updates antes de ejecutar una comprobación" >}}

2. **Pulse Check for update.** La página enumera todos los paquetes con actualizaciones disponibles y sus versiones.

   {{< screenshot src="updates/xoa-hl-2-check-result.png" alt="Resultado de la comprobación: actualizaciones disponibles y lista de paquetes" >}}

3. **Pulse Update now.** El registro de actualización se transmite a la página mientras se ejecuta. La actualización reinicia xo-server, por lo que la página muestra brevemente *Reconnecting* y continúa por sí sola.

   {{< screenshot src="updates/xoa-hl-3-in-progress.png" alt="Actualización en curso con su registro en directo" >}}

   {{< callout type="warning" >}}
   **Update now** instala todos los paquetes pendientes del appliance, incluidos AlmaLinux y el kernel, no solo `xoa-hl`. En ce20, el actualizador gestionado excluye Node.js.
   {{< /callout >}}

4. **Terminado.** Al finalizar, vuelva a comprobar: la página indica *Up to date*.

   {{< screenshot src="updates/xoa-hl-4-up-to-date.png" alt="La página XOA-HL Updates indica que el appliance está actualizado" >}}

### Desde la línea de comandos {#from-the-command-line-1}

En el appliance:

```bash
dnf check-update         # what is available
dnf update xoa-hl        # the appliance application only
dnf update --exclude=nodejs  # the application and the AlmaLinux base together
```

### Cómo funciona {#how-it-works-1}

El appliance tiene su propio repositorio yum, definido en `/etc/yum.repos.d/xoa-hl.repo` y propiedad del propio paquete `xoa-hl`:

| ID del repositorio | Contenido | Publicado desde |
|---|---|---|
| `xoa-hl` | `xoa-hl` | [`xoa-hl`](https://github.com/Vagrantin/xoa-hl) |

Los dos botones de la página inician dos unidades systemd:

| Unidad | Función |
|---|---|
| `xoa-hl-check-update.service` | Ejecuta `dnf check-update` y escribe el resultado en `/run/xoa-hl/status` |
| `xoa-hl-update.service` | Ejecuta un `dnf -y --refresh --exclude=nodejs update` completo y registra en `/var/lib/xoa-hl/update.log` |

### Comprobaciones y actualizaciones automáticas {#automatic-checks-and-updates}

En `xoa-hl` `v5.113.2_e281c536-ce20`, **Settings → XOA-HL Updates → Automatic updates** ofrece tres modos:

| Modo | Comportamiento |
|---|---|
| Solo manual | Un administrador inicia comprobaciones e instalaciones; es el valor predeterminado. |
| Comprobar automáticamente | Las comprobaciones programadas actualizan el estado; la instalación sigue siendo manual. |
| Instalar automáticamente | Comprueba e instala dentro de la ventana de mantenimiento configurada, tras confirmarlo expresamente. |

Elija la frecuencia, el día (en programación semanal) y la hora local de inicio, y guarde. Las horas utilizan la **zona horaria del appliance**, y las ejecuciones empiezan a la hora fijada sin demora aleatoria. Desde `v5.113.2_e281c536-ce40`, un fallo automático aparece como aviso rojo en la página. Instalar o actualizar el RPM no le inscribe en la instalación automática. Es posible que paquetes antiguos no muestren estos controles; compruebe primero la versión instalada.

El actualizador gestionado excluye Node.js para mantener su versión principal admitida. Las actualizaciones pueden reiniciar servicios, incluido xo-server. **No hay reinicio automático** del sistema; una ventana de instalación perdida no se recupera inmediatamente tras arrancar. Compruebe el resultado y organice los reinicios necesarios. Consulte la [referencia de programación versionada](https://github.com/Vagrantin/xoa-hl/blob/v5.113.2_e281c536-ce40/docs/automatic-updates.md) para la configuración por línea de comandos y el diagnóstico.

### La página de actualización pierde la conexión

Al instalar un nuevo `xoa-hl` se reinicia `xo-server`, que también sirve la interfaz web, por lo que la página de actualización pierde la conexión durante un tiempo. La actualización en sí se ejecuta en `xoa-hl-update.service` y continúa igualmente.

Las versiones posteriores a `v5.113.2_e281c536-ce18` lo gestionan así:

- la página sigue intentando reconectarse mientras `xo-server` esté caído, y después retoma el registro donde se quedó y muestra el resultado;
- `xo-server` se reinicia una sola vez, cuando ha terminado toda la transacción;
- tras un minuto sin conexión, la página indica cuánto tiempo lleva `xo-server` inaccesible y ofrece un botón **Reload page**, que recarga solo cuando `xo-server` vuelve a responder;
- al recargar la página se recupera la actualización que inició esa pestaña, con su resultado.

### Después de una actualización interrumpida {#after-an-interrupted-update}

Probado solo en `v5.113.2_e281c536-ce52`. Otras versiones pueden comportarse de forma distinta.

En una prueba con ce52, una parada forzada mientras `xoa-hl-update.service` instalaba `kernel-modules` dañó archivos del kernel. La siguiente actualización gestionada se detuvo en su comprobación previa de integridad e informó del fallo. Otras interrupciones pueden tener resultados distintos. El final de `/var/lib/xoa-hl/update.log` dice:

```text
Package integrity preflight failed; repair the interrupted transaction before retrying.
=== xoa-hl update failed with exit code 1 at ... ===
```

En esa prueba el appliance arrancó con su kernel anterior. El registro enumeraba los archivos dañados sobre ese mensaje; no dé por hecho que un appliance interrumpido arrancará.

{{< callout type="warning" >}}
Ejecute los comandos siguientes como root y solo si no hay ninguna actualización en curso. No elimine el kernel con el que ha arrancado el appliance.
{{< /callout >}}

**Inspeccionar.** Asegúrese de que no hay ninguna actualización en curso y compruebe la base de datos de paquetes y los paquetes del kernel:

```bash
systemctl is-active xoa-hl-update.service    # expect inactive or failed
dnf check
rpm -V $(rpm -qa kernel-core kernel-modules kernel-modules-core)
ls /boot/vmlinuz-*
```

`dnf check` puede no informar de nada aunque haya archivos del kernel dañados, así que ejecuta ambas comprobaciones. Líneas como `S.5......  /lib/modules/<version>/vmlinuz` indican que los archivos de esa versión del kernel están dañados, y la ausencia de `/boot/vmlinuz-<version>` lo confirma. Las líneas de archivos ausentes bajo `/usr/share/licenses` o `/usr/share/doc` son normales: la imagen se instala sin documentación y el actualizador las ignora.

**Reparar.** Reinstale la versión dañada del kernel que muestre `rpm -V`, por ejemplo `5.14.0-687.66.1.el9_8`, y verifique:

```bash
dnf remove --duplicates
dnf reinstall kernel-core-<version> kernel-modules-core-<version> kernel-modules-<version>
dnf check
rpm -V kernel-core-<version> kernel-modules-core-<version> kernel-modules-<version>
grubby --default-kernel
```

Ambas verificaciones no deben imprimir nada, y `grubby --default-kernel` debe nombrar el kernel más reciente.

**Reintentar la actualización.** Ejecuta de nuevo la actualización gestionada, desde **Settings → XOA-HL Updates** o con `systemctl start xoa-hl-update.service`. Debería terminar con `=== xoa-hl update finished successfully ===`. El appliance nunca se reinicia por sí solo, así que reinícialo después. `dnf needs-restarting -r` indica si hay un reinicio pendiente, y `uname -r` muestra el kernel en ejecución tras hacerlo.

En `ce52` esta reparación se probó para una transacción del kernel interrumpida mientras se instalaba `kernel-modules`. No se probó con un paquete duplicado como `xz-libs`, con una actualización automática interrumpida (modo `install`) ni con un fallo notificado después de la transacción en lugar de antes.

### Volver a una versión anterior {#rolling-back-1}

Los repositorios actualmente habilitados pueden mostrar paquetes antiguos:

```bash
dnf --showduplicates list xoa-hl
```

Su disponibilidad cambia con el tiempo. Para `v5.113.2_e281c536-ce40`, la bajada de versión del paquete y la recuperación de configuración entre versiones no se han validado como procedimientos de recuperación del appliance. Bajar de versión no revierte las actualizaciones del sistema operativo base ni restaura los datos XO y archivos del operador. Prepare una exportación y una prueba de recuperación aislada con la [guía de configuración](/docs/guides/configuration-backup/) antes de planificar una reversión.

## Verificación y confianza {#verification-and-trust}

Los paquetes y metadatos de repositorio de XCP-hl y XOA-HL se firman con la clave GPG de XCP-hl. La configuración del cliente establece `repo_gpgcheck=1` junto con `gpgcheck=0`.

Los RPM se firman mediante una **subclave** GPG, no la clave maestra, y la herramienta `rpm` del sistema host XCP-ng 8.3 (versión 4.11) tiene una limitación conocida: al importar una clave solo registra la maestra, por lo que informa `NOKEY` para una firma de subclave y no puede verificar directamente el paquete, aunque la firma sea auténtica.

La confianza pasa por los metadatos del repositorio. La herramienta GPG real, que sí entiende subclaves, verifica `repomd.xml`. Ese archivo registra una suma de comprobación de `primary.xml`, que registra a su vez una suma de cada paquete; verificar un único archivo, `repomd.xml`, verifica así todos los RPM del repositorio.

{{< callout type="warning" >}}
Las subclaves de firma caducan el **2027-05-10**. Después, la verificación falla hasta que se amplíen, se actualice la clave publicada y se vuelva a importar en cada host.
{{< /callout >}}

## Limitaciones conocidas {#known-limitations}

- **La actualización automática puede indicar que no hace falta reiniciar cuando hay un reinicio pendiente.** En `v5.113.2_e281c536-ce52`, cuando una actualización manual ya ha instalado un kernel y la siguiente ejecución automática no encuentra nada que hacer, su historial registra `rebootNeeded: no`. Compruebe con `dnf needs-restarting -r`. Se prevé una corrección después del lanzamiento. Consulte la [incidencia #392](https://github.com/Vagrantin/xcp-hl/issues/392).

- **La actualización que instala la corrección de reconexión aún puede parecer bloqueada.** La página desde la que la inició sigue ejecutando el código antiguo, que deja de intentar reconectarse tras unos 2,5 minutos. Si se queda en *Reconnecting to xo-server*, espere a que `xo-server` vuelva a estar accesible y actualice la página. La actualización no se ve afectada. Para leer el registro desde un shell: `cat /var/lib/xoa-hl/update.log`. Esto se aplica una sola vez, a la actualización desde `v5.113.2_e281c536-ce18` o anteriores. Consulte la [incidencia #103](https://github.com/Vagrantin/xcp-hl/issues/103).

{{< callout type="info" >}}
Recuerde que esta distribución está en fase beta. Lea las notas antes de actualizar: cualquier versión puede incluir cambios incompatibles y una actualización puede requerir intervención manual.
{{< /callout >}}
