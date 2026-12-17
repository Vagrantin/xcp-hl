---
title: xoa-proxy
weight: 1
translationKey: xoa-proxy
aliases: ["/es/developers/xoa-proxy.html"]
---

Proxy HTTP/HTTPS en Rust que transmite una imagen XOA a XAPI.
{class="lead"}

**Repositorio:** [Vagrantin/xoa-proxy](https://github.com/Vagrantin/xoa-proxy)
· Lenguaje: Rust · Licencia: AGPL-3.0

## Objetivo {#purpose}

`VM.import` de XAPI solo puede leer un archivo XVA sin comprimir por HTTP simple. No puede acceder a un origen HTTPS ni leer una imagen comprimida con gzip. Algunas imágenes XOA, como la de Ronivay, son archivos gzip disponibles solo por HTTPS.

xoa-proxy se ejecuta en el host (dom0) y resuelve esa limitación. Descarga la imagen por HTTP o HTTPS, incluso desde servidores con certificados autofirmados, descomprime gzip al vuelo y entrega a XAPI un flujo XVA simple. Así, XO Lite CE puede desplegar una imagen XOA desde GitHub, desde otro origen público o desde un servidor de su red local.

Esta página describe xoa-proxy en el commit [`ffd1e24`](https://github.com/Vagrantin/xoa-proxy/tree/ffd1e24), publicado como `xoa-proxy-0.1.3.2-74.gffd1e24` en v8.3-ce56 y v8.3-ce57.

---

## Diseño {#design}

### Elecciones tecnológicas {#technology-choices}

| Elección | Motivo |
|---|---|
| **Rust** | Seguridad de memoria para un proceso que se ejecuta en dom0 |
| **tokio y axum** | Servidor HTTP asíncrono que transmite imágenes grandes sin guardarlas en memoria |
| **reqwest con rustls** | HTTPS sin OpenSSL, de modo que el binario puede ser una compilación musl estática que no depende del OpenSSL antiguo de dom0 |

### Flujo de solicitudes {#request-flow}

```
XO Lite CE (navegador)
    │  VM.import, url = http://127.0.0.1:9001/image.xva?src=<URL de la imagen>
    ▼
XAPI en el host
    │  HTTP GET http://127.0.0.1:9001/image.xva?src=<URL de la imagen>
    ▼
xoa-proxy en el host (127.0.0.1:9001)
    │  Detecta el formato (final del nombre de archivo, solicitud HEAD si es desconocido)
    │  Descarga la imagen por HTTP o HTTPS
    │  Descomprime gzip al vuelo cuando hace falta
    ▼
XAPI VM.import
    │  Escribe los discos en el SR elegido
    ▼
VM XOA creada
```

Quien descarga la imagen es el host, no el navegador. Por eso, la URL de la imagen debe ser accesible desde el host. Para desplegar desde un servidor de su red local, consulte [Desplegar XOA-HL sin acceso a Internet](/docs/guides/offline-deploy/).

### HTTP frente a HTTPS {#http-vs-https}

xoa-proxy admite HTTP y HTTPS (incluidos los certificados autofirmados) al obtener la imagen XOA de origen. Durante la descarga, las imágenes comprimidas con gzip se descomprimen al vuelo, de modo que XAPI siempre recibe un flujo XVA sin comprimir. Solo se aceptan URL de origen `http://` y `https://`; cualquier otro esquema recibe una respuesta HTTP 400.

La comprobación del certificado de los orígenes HTTPS se indica en cada solicitud con el parámetro `verify_ssl`. Está activada de forma predeterminada. XO Lite CE añade `verify_ssl=false` cuando el interruptor **Verify if ssl certificate is valid** está desactivado.

La entrega a XAPI mediante `VM.import` usa HTTP/1.0 de forma deliberada, porque XAPI no admite la codificación de transferencia por fragmentos (*chunked transfer encoding*, una función de HTTP/1.1). El formato de HTTP/1.1 dañaría la importación. El proxy gestiona esta limitación internamente; quien lo llama no tiene que configurar nada.

Solo puede ejecutarse una importación a la vez. Una segunda solicitud durante una importación recibe una respuesta HTTP 409. Una descarga fallida recibe una respuesta HTTP 502. Los errores se escriben en `/var/log/xoa-proxy.log`.

---

## Estructura del código {#code-structure}

```
xoa-proxy/
├── src/
│   ├── main.rs        ← punto de entrada, registro, cierre ordenado
│   ├── lib.rs         ← definición de rutas (/image.xva)
│   ├── config.rs      ← ajustes desde variables de entorno
│   ├── lifecycle.rs   ← activación por socket de systemd y salida por inactividad
│   ├── state.rs       ← estado compartido: dos clientes HTTP y el bloqueo de importación
│   ├── stream.rs      ← cadena de descarga y gestión de formatos
│   ├── handler.rs     ← gestores de solicitudes
│   └── error.rs       ← convierte errores en respuestas HTTP
├── tests/             ← pruebas de integración
├── packaging/         ← unidades systemd de socket y servicio, logrotate, preset
└── SPECS/             ← spec del RPM
```

---

## Compilación {#building}

Todas las compilaciones se ejecutan en GitHub Actions. `.github/workflows/xoa-proxy.yml` compila el binario estático `x86_64-unknown-linux-musl` y el RPM firmado. El binario no depende de bibliotecas compartidas, por lo que funciona en el entorno dom0 de XCP-ng.

---

## Funcionamiento bajo demanda {#on-demand-operation}

El RPM habilita la unidad systemd `xoa-proxy.socket`, que escucha en `127.0.0.1:9001`. Al arrancar no se ejecuta ningún proceso del proxy. La primera conexión inicia `xoa-proxy.service`. El proxy termina 60 segundos después de que acabe la última solicitud, también en importaciones fallidas o canceladas, y el socket sigue escuchando para el siguiente despliegue.

`xoa-proxy.socket` debe estar `active`. Que `xoa-proxy.service` esté `inactive` entre despliegues es normal. Para cortar el acceso al despliegue, detenga **ambas** unidades; si solo detiene el servicio, la activación sigue habilitada:

```bash
systemctl is-active xoa-proxy.socket
systemctl stop xoa-proxy.socket xoa-proxy.service
systemctl start xoa-proxy.socket
```

---

## Configuración {#configuration}

| Ajuste | Valor predeterminado | Cómo cambiarlo |
|---|---|---|
| Dirección de escucha | `127.0.0.1:9001` | Drop-in del socket de systemd (`ListenStream=`) |
| Punto de acceso | `/image.xva?src=<URL>`, con `&verify_ssl=false` opcional | Fijo |
| Espera antes de salir por inactividad | 60 segundos | `XOA_PROXY_IDLE_SECONDS` en un drop-in del servicio |
| Archivo de registro | `/var/log/xoa-proxy.log` | Fijo |

No cambie el puerto de escucha en un host XCP-hl. XO Lite CE siempre usa el puerto 9001, así que el despliegue deja de funcionar si el proxy escucha en otro puerto. En modo socket, las variables de entorno `XOA_PROXY_BIND` y `XOA_PROXY_PORT` no cambian la escucha; solo se aplican cuando el binario se ejecuta sin systemd.

---

## Firma GPG {#gpg-signing}

El RPM `xoa-proxy` se firma con la **subclave de firma RPM** del par de claves de XCP-hl. Esa misma subclave firma también los RPM `xo-lite-ce` y `xcp-hl-release`: existe una única subclave compartida por los tres RPM.

El proyecto publica su [clave pública](https://www.xcp-hl.org/xcp-ng-ce-public.asc) compartida en la raíz del sitio de producción. Verifique la huella maestra antes de importarla. Los comandos siguientes requieren una implementación de RPM compatible con subclaves de firma. Dom0 de XCP-ng 8.3 utiliza el antiguo RPM 4.11; los hosts instalados validan los metadatos firmados del repositorio mediante `repo_gpgcheck=1`. Conserve sin cambios los ajustes del repositorio de [Actualizaciones](/docs/guides/updates).

Para verificar el RPM localmente:

```bash
curl -fLO https://www.xcp-hl.org/xcp-ng-ce-public.asc
gpg --show-keys --with-fingerprint xcp-ng-ce-public.asc
# 2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A
rpm --import xcp-ng-ce-public.asc
rpm --checksig xoa-proxy-*.rpm
```

---

## Integración con XO Lite CE {#integration-with-xo-lite-ce}

El parche de despliegue de [`xolite-ce`](/docs/components/xolite-ce) (`010-xoa-deploy.patch`) fija el puerto del proxy en 9001. Para los orígenes XOA-HL, Ronivay y **Custom URL**, llama a `VM.import` con `http://127.0.0.1:9001/image.xva?src=<URL de la imagen>`. Esa es la dirección en la que escucha `xoa-proxy.socket`. La imagen de Vates se importa directamente, sin el proxy, como en XO Lite original.

---

## Pruebas {#testing}

`.github/workflows/check-rust.yml` se ejecuta en las pull requests. Ejecuta las pruebas unitarias y de integración, prueba el ciclo de vida real del socket de systemd y compara el uso de CPU y memoria antes y después del cambio con un servidor de origen sintético.

---

## Contribuciones {#contributing}

Para informar de un problema o proponer un cambio, abra una incidencia en [Vagrantin/xcp-hl](https://github.com/Vagrantin/xcp-hl/issues).
