---
title: "Desplegar XOA-HL sin acceso a Internet"
linkTitle: "Desplegar sin Internet"
description: "Descargue la imagen de XOA-HL en otro ordenador, compártala en su red y despliéguela desde XO Lite con una URL personalizada."
weight: 5
translationKey: xoa-manual-offline-deploy
translationStatus: reviewed
sourceRevision: sha256:e9bea36508573ec9ec1cf68a6bb87c5fe718e71c1c5185bc955e8a242b10f28a
glossaryTerms: ["appliance", "host", "sr", "vm", "xo-lite"]
---

Use esta guía si el host tiene una conexión a Internet lenta o no tiene conexión. Descargue una sola vez la imagen de XOA-HL en otro ordenador, compártala en su red local y despliéguela desde XO Lite con **Custom URL**.

{{< callout type="info" >}}
**Se aplica a** la imagen `xoa-image-20261208-6bff115` (archivo `XOA-hl.xva`), XO Lite `xo-lite-ce-0.21.0-40.gad43fa2` y `xoa-proxy-0.1.3.2-74.gffd1e24` en XCP-hl 8.3 (publicados juntos en v8.3-ce56 y v8.3-ce57). Probado en un host de laboratorio el 2026-12-17: el host descargó la imagen desde un servidor HTTP simple de la red local, creó la VM, y el appliance arrancó y obtuvo una dirección. En esa prueba no se usó el formulario de XO Lite. El host de laboratorio usaba `xoa-proxy-0.1.3.1-73.g1b44984`, que tiene el mismo código. Otras versiones pueden ser diferentes. El enlace de descarga del paso 1 siempre da la imagen publicada más reciente, que puede ser más nueva que la probada.
{{< /callout >}}

## Por qué la opción predeterminada necesita Internet {#why}

Con **XOA HomeLab Edition (latest build)**, su navegador pregunta primero a GitHub cuál es la imagen más reciente. Después, el **host** descarga la imagen desde GitHub. Sin acceso a Internet, el despliegue no empieza o la descarga falla.

Con **Custom URL**, no se obtiene nada de Internet. El host descarga la imagen desde la dirección que usted escribe. El host debe poder llegar a esa dirección. No basta con que su navegador llegue a ella.

| Quién se conecta | A qué |
| --- | --- |
| Su navegador | XO Lite en el host |
| El host | El servidor web de su ordenador, mediante `http://<dirección-del-ordenador>:8000/` |

## Antes de empezar {#before}

- Un ordenador con acceso a Internet, para descargar la imagen una vez (unos 900 MB).
- Un ordenador en la misma red que la interfaz de gestión del host. Puede ser el mismo ordenador. Necesita un servidor web que entregue archivos simples por HTTP: esta guía usa Python 3, pero puede usar otro.
- Unos 20 GB libres en el repositorio de almacenamiento (SR) del host que alojará el appliance.
- El correo electrónico y la contraseña de administrador que desea para Xen Orchestra. XO Lite los envía al appliance durante el despliegue, igual que con la opción predeterminada.
- La contraseña de `root` del host, para XO Lite y para una comprobación opcional desde la shell del host.

## 1. Descargar la imagen y comprobarla {#download}

1. En un ordenador con acceso a Internet, descargue [XOA-hl.xva]({{< latest-xoa-image url >}}) (imagen más reciente, `{{< latest-xoa-image tag >}}`, unos 900 MB). Mantenga ese nombre de archivo: el host usa la extensión `.xva` para reconocer el formato de la imagen.
2. Calcule la suma de comprobación de su copia:

   ```bash
   sha256sum XOA-hl.xva                          # Linux
   shasum -a 256 XOA-hl.xva                      # macOS
   Get-FileHash .\XOA-hl.xva -Algorithm SHA256   # Windows PowerShell
   ```

**Comprobación:** el resultado es {{< latest-xoa-image sha256 >}}. Si es distinto, descargue el archivo de nuevo.

El enlace y este valor se actualizan cada día a la imagen más reciente. Las imágenes anteriores están en la página de [versiones de la imagen de XOA-HL](https://github.com/Vagrantin/build-xoa-hl/releases), cada una con su propio valor SHA-256.

## 2. Compartir la imagen en su red {#serve}

1. Copie `XOA-hl.xva` al ordenador de la red del host, por ejemplo con una unidad USB.
2. Colóquelo en una carpeta que no contenga nada más. El servidor web muestra todos los archivos de esa carpeta a toda la red.
3. Inicie un servidor web en esa carpeta, en el puerto 8000. Le proponemos Python porque suele estar ya instalado, pero puede usar cualquier servidor web que entregue archivos simples por HTTP. Con Python, abra un terminal en esa carpeta y ejecute:

   ```bash
   python3 -m http.server 8000    # en Windows: py -m http.server 8000
   ```

   Si usa otro servidor web u otro puerto, adapte la URL de la imagen y la comprobación de abajo.

4. Si el ordenador tiene un cortafuegos, permita las conexiones entrantes al puerto 8000 solo desde su red local.
5. Busque la dirección IP de este ordenador, por ejemplo `192.168.1.50`. La URL de su imagen es entonces `http://192.168.1.50:8000/XOA-hl.xva`. Use la dirección IP en lugar de un nombre, porque es posible que el host no resuelva los nombres locales.

**Comprobación:** en una shell de root del host (consola o SSH), ejecute `curl -I http://192.168.1.50:8000/XOA-hl.xva` con su dirección. La respuesta incluye `200 OK` y muestra el tamaño del archivo en `Content-Length`.

El HTTP simple no está cifrado. Úselo solo en una red de gestión de confianza y detenga el servidor cuando termine el despliegue.

## 3. Desplegar desde XO Lite con la URL personalizada {#deploy}

1. Abra XO Lite en `https://<dirección-del-host>` e inicie sesión como `root`. Seleccione **Deploy XOA**.
2. En **XOA Image URL**, seleccione **Custom URL**. Escriba la URL de su imagen en el campo que aparece.
3. Deje activado **Verify if ssl certificate is valid**. Solo afecta a las direcciones `https://`, así que no tiene efecto en una URL `http://`.
4. Elija el almacenamiento (se necesitan 20 GB) y la red. Para una dirección estática, escriba servidores DNS y una puerta de enlace que existan en su red. Si tiene un servidor de hora local, escríbalo en el campo de servidores NTP.
5. Rellene la cuenta de administrador de XOA y, si desea acceso por SSH, la cuenta SSH de XOA.
6. Inicie el despliegue. Mantenga abierta la pestaña de XO Lite hasta que muestre la dirección del appliance.

{{< screenshot src="guides/xolite-deploy-xoa.png" alt="El formulario Deploy XOA de XO Lite. La lista XOA Image URL de la parte superior también ofrece Custom URL" >}}

En una red de 1 Gbit/s, el host de laboratorio descargó e importó la imagen de 900 MB en unos 20 segundos. Después, el appliance necesita unos minutos para su primer arranque.

**Comprobación:** XO Lite muestra la dirección del appliance. Continúe con [Primer inicio de sesión](/docs/guides/first-login/). Después detenga el servidor web con **Ctrl+C**. Conserve el archivo y su suma de comprobación si es posible que vuelva a desplegar.

Las actualizaciones posteriores del appliance y del host descargan paquetes desde sus repositorios en Internet. Consulte la [guía de actualizaciones](/docs/guides/updates/).

## Si algo sale mal {#troubleshooting}

| Problema | Qué comprobar |
| --- | --- |
| El despliegue falla enseguida con un error de importación que menciona `502 Bad Gateway` | El host no pudo descargar el archivo. Compruebe la URL, el puerto, el cortafuegos y que el servidor web siga en marcha. Haga la comprobación `curl -I` desde la shell del host, no desde su navegador. En el host, `tail /var/log/xoa-proxy.log` muestra la causa, por ejemplo `Failed to connect to upstream`. |
| La opción predeterminada falla o no llega a empezar | Necesita acceso a Internet para el navegador y para el host. Use **Custom URL** como se describe arriba. |
| Una URL `https://` falla con un error de certificado | Use `http://` en una red local de confianza. Desactive la comprobación del certificado solo para su propio servidor, y solo si sabe por qué su certificado no es de confianza. |
| La importación falla mientras otro despliegue está en curso | El host importa una sola imagen a la vez. `/var/log/xoa-proxy.log` muestra el estado `409`. Espere a que termine la otra importación y vuelva a intentarlo. |
| La importación falla enseguida y el registro muestra el estado `400` | La URL debe empezar por `http://` o `https://`. Una ruta de archivo o una carpeta compartida (SMB, NFS) no funciona. |
| La importación terminó, pero XO Lite indica que XOA no responde | Compruebe los valores de red, DNS y puerta de enlace del formulario. Después siga [Primer inicio de sesión](/docs/guides/first-login/#older-images) para revisar los servicios del primer arranque desde la consola de la VM. |

## Próximos pasos

[Inicie sesión por primera vez y conecte su host](/docs/guides/first-login/).

{{< details title="Fuentes" closed="true" >}}
Comprobado con: [versión de la imagen `xoa-image-20261208-6bff115`](https://github.com/Vagrantin/build-xoa-hl/releases/tag/xoa-image-20261208-6bff115); [formulario de despliegue y opciones de imagen en xolite-ce@ad43fa2](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/010-xoa-deploy.patch); [etiquetas del formulario en la misma versión](https://github.com/Vagrantin/xolite-ce/blob/ad43fa282dca7023776a142cb4250e96226d8312/patches/en-hl.json); [pasos del despliegue en XO Lite v0.21.0](https://github.com/vatesfr/xen-orchestra/blob/13f987ff3d34504a90b89178489e15fa2293d1b3/@xen-orchestra/lite/src/pages/xoa-deploy.vue); [comprobaciones de URL y errores en xoa-proxy@ffd1e24](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/handler.rs); [proceso de descarga en la misma versión](https://github.com/Vagrantin/xoa-proxy/blob/ffd1e2495baf5bda939a8c48cf9784c1cc12c5ae/src/stream.rs).
- [#441: despliegue sin Internet](https://github.com/Vagrantin/xcp-hl/issues/441)
{{< /details >}}
