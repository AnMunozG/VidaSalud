# VidaSalud — Arquitectura de Microservicios

Documentación base generada a partir de la estructura del repositorio y los mensajes de commits visibles en la vista del proyecto.

> **Nota:** Las relaciones entre componentes y los brokers (`Kafka` y `RabbitMQ`) se infieren a partir de los nombres de carpetas y mensajes de commit (`Prueba de Cambios en Kafka...`, `Arreglos en RabbitMQ y errores del package de catalogo`, `Arreglado error en front donde audit no conseguia datos...`, `Arreglos de logica de atenciones...`). Ajusta las flechas y detalles según la implementación exacta de tu código.

## Gráfico de Arquitectura (ASCII)

```text
+-------------------------------------------------------------------------+
|                           vidasalud-frontend                            |
|                        (Interfaz de usuario / Web)                      |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTP / REST (o API)
                                     v
+-------------------------------------------------------------------------+
|                            ms-vidasalud-bff                             |
|                     (Backend For Frontend / Orquestación)               |
+-----+---------------+---------------+---------------+-------------------+
      |               |               |               |
      v               v               v               v
+-----------+   +-----------+   +-----------+   +-----------+
| ms-vida-  |   | ms-vida-  |   | ms-vida-  |   | ms-vida-  |
| salud-    |   | salud-    |   | salud-    |   | salud-    |
| atenciones|   | catalogo  |   | audit     |   | report    |
+-----+-----+   +-----+-----+   +-----+-----+   +-----+-----+
      |               |               ^               ^
      |  Eventos /    |  Package /    |  Eventos /    |  Datos /
      |  Mensajes     |  Eventos      |  Registros    |  Reportes
      v               v               |               |
+-------------------------------------+---------------+-------------------+
|                        Mensajería / Brokers                             |
|                [ Apache Kafka ]      [ RabbitMQ ]                       |
+-------------------------------------+-----------------------------------+
                                      |
                                      v
                        +---------------------------+
                        |    ms-vidasalud-notify    |
                        | (Notificaciones / Eventos)|
                        +---------------------------+

---------------------------------------------------------------------------
Soporte e Infraestructura del Repositorio:
- infra/              -> Configuración de infraestructura
- docker-compose.yml  -> Orquestación local / contenedores
- .env.example        -> Plantilla de variables de entorno
- .vscode/            -> Configuración del editor
```

## Inventario de Componentes

| Componente | Tipo | Rol inferido | Referencia en commits |
| :--- | :--- | :--- | :--- |
| `vidasalud-frontend` | Frontend | Interfaz de usuario (incluye vistas/tablas de auditoría y atenciones) | Cambios en tabla de `audit` y errores de front |
| `ms-vidasalud-bff` | Microservicio (BFF) | Capa intermedia entre el frontend y los servicios de dominio | Ajustes relacionados con datos consumidos desde el front (`audit`) |
| `ms-vidasalud-atenciones` | Microservicio | Gestión del flujo y lógica de atenciones médicas | Arreglos de lógica de atenciones |
| `ms-vidasalud-catalogo` | Microservicio / Package | Catálogo de recursos/servicios (posiblemente compartido como paquete) | Mencionado en `ms-vidasalud-notify` y lógica de atenciones |
| `ms-vidasalud-audit` | Microservicio | Registro y consulta de auditoría | Consulta de datos de `audit` desde el front |
| `ms-vidasalud-notify` | Microservicio | Envío/procesamiento de notificaciones vía mensajería | Arreglos en `RabbitMQ` y `package de catalogo` |
| `ms-vidasalud-report` | Microservicio | Generación de reportes / entregas (ET) | Arreglos para `ET` |
| `infra` | Infraestructura | Definiciones o scripts de infraestructura | Actualizaciones junto a servicios y front |
| `docker-compose.yml` | Contenedores | Levantamiento de servicios y dependencias locales | Actualizado junto a `ms-vidasalud-report` (`ET`) |
| `.env.example` | Configuración | Ejemplo de variables de entorno (incluye configuraciones de mensajería) | Pruebas de cambios en `Kafka` |

## Mapa de Interacciones (Editable)

| Origen | Destino | Canal / Protocolo | Descripción |
| :--- | :--- | :--- | :--- |
| `vidasalud-frontend` | `ms-vidasalud-bff` | HTTP / REST | Solicitudes de interfaz (atenciones, auditoría, reportes, catálogo) |
| `ms-vidasalud-bff` | `ms-vidasalud-atenciones` | HTTP / REST *(por confirmar)* | Operaciones de atenciones |
| `ms-vidasalud-bff` | `ms-vidasalud-audit` | HTTP / REST *(por confirmar)* | Consulta de registros de auditoría |
| `ms-vidasalud-bff` | `ms-vidasalud-report` | HTTP / REST *(por confirmar)* | Solicitud o consulta de reportes |
| `ms-vidasalud-atenciones` / `ms-vidasalud-catalogo` | `Kafka` / `RabbitMQ` | Eventos / Mensajería | Publicación de eventos de dominio (por confirmar qué tópico/cola usa cada uno) |
| `RabbitMQ` / `Kafka` | `ms-vidasalud-notify` | Consumidor de eventos | Procesamiento de notificaciones (commit menciona `RabbitMQ`) |
| `ms-vidasalud-notify` | `ms-vidasalud-catalogo` | Package / Consulta *(por confirmar)* | Commit menciona `errores del package de catalogo` |
