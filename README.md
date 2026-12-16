# VidaSalud

Plataforma web para la gestión de atenciones de un centro de salud. Permite administrar catálogo (prestaciones, centros y boxes), registrar y seguir atenciones, consultar auditoría de eventos y visualizar reportería. Arquitectura de microservicios orquestada con Docker Compose.

> Proyecto desarrollado para la evaluación **Desarrollo Cloud Native 1**.

## Arquitectura

```text
┌──────────────┐      ┌──────────────────────────────────────┐      ┌──────────────────────┐
│   Frontend   │─────▶│                 BFF                  │─────▶│  ms-vidasalud-       │
│ React + Vite │      │      Spring Boot (API Gateway)       │      │  catalogo (:8081)    │
│ Nginx :80/443│      │               :8080                  │      │  prestaciones/centros│
└──────────────┘      │  - Valida JWT (Azure Entra ID)       │      │  /boxes              │
                      │  - Autorización por rol              │      ├──────────────────────┤
                      │  - Proxy /api/* a microservicios     │─────▶│  ms-vidasalud-       │
                      └──────────────────────────────────────┘      │  atenciones (:8082)  │
                                     │             │                │  atenciones + PDF    │
                                     │             │                └──────────┬───────────┘
                                     │             │                           │
                                     │             │            Kafka appointments.events
                                     │             │             ┌─────────────┴─────────────┐
                                     │             │             ▼                           ▼
                                     │             │   ┌──────────────────┐      ┌──────────────────┐
                                     │             └──▶│ ms-vidasalud-    │      │ ms-vidasalud-    │
                                     │                 │ audit (:8084)    │      │ report (:8085)   │
                                     └────────────────▶│ trazabilidad     │      │ KPIs / eventos   │
                                                       └──────────────────┘      └──────────────────┘

  ms-vidasalud-atenciones ── RabbitMQ (notify.direct) ──▶ ms-vidasalud-notify (consumidor)
```

- **Frontend**: React 19 + Vite + Bootstrap 5 + Recharts.
- **BFF**: Spring Boot (Java 17), Spring Security Resource Server, proxy HTTP a microservicios.
- **Catálogo**: Spring Boot + JPA + MariaDB/H2 (prestaciones, centros, boxes).
- **Atenciones**: Spring Boot + JPA + MariaDB/H2, publica eventos a Kafka y RabbitMQ, genera PDF.
- **Audit**: Spring Boot + Kafka consumer + JPA + MariaDB (timeline de eventos).
- **Report**: Spring Boot + Kafka consumer + JPA + MariaDB (KPIs).
- **Notify**: Spring Boot + RabbitMQ consumer (email/admission/record, DLQ).

## Requisitos

- Docker y Docker Compose.
- Java 17 y Maven (para desarrollo/compilación local de backend).
- Node.js 20+ y npm (para desarrollo del frontend).

## Ejecución con Docker

### 1. Stack principal (aplicación)

Levanta frontend, BFF, catálogo, atenciones y sus bases MariaDB.

```bash
cp infra/apps/.env.example infra/apps/.env
# editar infra/apps/.env con las IPs/credenciales reales
docker compose -f infra/apps/compose.yml --env-file infra/apps/.env up -d --build
```

Servicios disponibles:

| Servicio | URL / Puerto |
|---|---|
| Frontend | http://localhost (o https://vidasalud.duckdns.org en despliegue) |
| BFF API | http://localhost:8080/api (interno en el compose) |
| Catálogo | http://localhost:8081 (interno) |
| Atenciones | http://localhost:8082 (interno) |

### 2. Stack de notificaciones (RabbitMQ + notify)

```bash
cp infra/mq/.env.example infra/mq/.env
# editar infra/mq/.env
docker compose -f infra/mq/compose.yml --env-file infra/mq/.env up -d --build
```

| Servicio | Puerto |
|---|---|
| RabbitMQ AMQP | 5672 |
| RabbitMQ UI | 15672 |
| ms-vidasalud-notify | sin puerto HTTP (consumidor) |

### 3. Stack Kafka + auditoría + reportería

```bash
cp infra/kafka/.env.example infra/kafka/.env
# editar infra/kafka/.env (KAFKA_HOST = IP privada de la EC2)
docker compose -f infra/kafka/compose.yml --env-file infra/kafka/.env up -d --build
```

| Servicio | Puerto |
|---|---|
| Kafka | 9092 |
| Kafka UI | 8080 |
| ms-vidasalud-audit | 8084 |
| ms-vidasalud-report | 8085 |

> En despliegue distribuido (3 EC2), el `infra/apps/.env` debe apuntar a las IPs privadas de las EC2 de notify y Kafka (`RABBITMQ_HOST`, `KAFKA_BOOTSTRAP_SERVERS`, `BFF_AUDIT_BASEURL`, `BFF_REPORT_BASEURL`).

## Desarrollo sin Docker

### Frontend

```bash
cd vidasalud-frontend
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run test
npm run build
```

### Backend (ejemplo por servicio)

```bash
# compilar
mvn -f ms-vidasalud-catalogo/pom.xml clean package -DskipTests
mvn -f ms-vidasalud-atenciones/pom.xml clean package -DskipTests
mvn -f ms-vidasalud-bff/pom.xml clean package -DskipTests
mvn -f ms-vidasalud-audit/pom.xml clean package -DskipTests
mvn -f ms-vidasalud-report/pom.xml clean package -DskipTests
mvn -f ms-vidasalud-notify/pom.xml clean package -DskipTests

# ejecutar (perfil por defecto/local)
mvn -f ms-vidasalud-catalogo/pom.xml spring-boot:run
```

Para usar MariaDB en los servicios de apps, activar perfil `mariadb` y configurar `SPRING_DATASOURCE_*`.

## Variables de entorno

### Stack principal (`infra/apps/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `RABBITMQ_HOST` | IP/host de RabbitMQ | `172.31.x.x` |
| `RABBITMQ_PORT` | Puerto AMQP | `5672` |
| `RABBITMQ_USERNAME` | Usuario RabbitMQ | `vidasalud` |
| `RABBITMQ_PASSWORD` | Contraseña RabbitMQ | `***` |
| `KAFKA_BOOTSTRAP_SERVERS` | Broker Kafka | `172.31.x.x:9092` |
| `KAFKA_ENABLED` | Publicación Kafka en atenciones | `true` |
| `BFF_AUDIT_BASEURL` | URL interna de auditoría | `http://172.31.x.x:8084` |
| `BFF_REPORT_BASEURL` | URL interna de reportería | `http://172.31.x.x:8085` |
| `BFF_CORS_ALLOWED_ORIGINS` | CORS permitido por BFF | `http://localhost:5173,https://...` |

### Frontend (`vidasalud-frontend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_API_URL` | Base URL de API | `/api` |
| `VITE_USE_MOCKS` | Datos demo para módulos mock | `true` |
| `VITE_USE_API_ATENCIONES` | Atenciones consume backend real | `true` |
| `VITE_MSAL_CLIENT_ID` | Client ID SPA (Azure Entra ID) | `...` |
| `VITE_MSAL_TENANT_ID` | Tenant ID | `...` |
| `VITE_MSAL_REDIRECT_URI` | Redirect URI registrada | `https://vidasalud.duckdns.org` |
| `VITE_MSAL_SCOPES` | Scopes (coma) | `openid,profile,email,api://.../access_as_user` |

## Estructura del proyecto

```text
VidaSalud/
├── README.md
├── infra/
│   ├── apps/compose.yml               # Stack apps (frontend, bff, catalogo, atenciones, DBs)
│   ├── apps/.env.example
│   ├── mq/compose.yml                 # EC2 notify: RabbitMQ + ms-vidasalud-notify
│   ├── mq/.env.example
│   ├── kafka/compose.yml              # EC2 Kafka: Kafka + UI + DB + audit + report
│   └── kafka/.env.example
│
├── vidasalud-frontend/                # React SPA
│   ├── src/
│   │   ├── api.js                     # Fachada de servicios
│   │   ├── main.jsx                   # Router y guards por rol
│   │   ├── paginas/                   # Inicio, Login, Dashboard, Atenciones, Catalogo, Reportes, Auditoria
│   │   ├── servicios/                 # Clientes HTTP (axios)
│   │   └── componentes/               # UI reutilizable
│   ├── nginx.conf
│   └── package.json
│
├── ms-vidasalud-bff/                  # API Gateway / BFF
│   └── src/main/java/.../bff/
│       ├── config/                    # Security, CORS, RestTemplate
│       └── controller/                # GatewayProxyController
│
├── ms-vidasalud-catalogo/             # Prestaciones, centros, boxes
│   └── src/main/java/.../catalogo/
│       ├── controller/
│       ├── service/
│       ├── model/
│       └── repository/
│
├── ms-vidasalud-atenciones/           # Atenciones + reglas de negocio + PDF + eventos
│   └── src/main/java/.../atenciones/
│       ├── controller/
│       ├── service/
│       ├── model/
│       └── repository/
│
├── ms-vidasalud-audit/                # Consumidor Kafka + API de auditoría
│   └── src/main/java/.../audit/
│       ├── consumer/
│       ├── service/
│       ├── controller/
│       └── repository/
│
├── ms-vidasalud-report/               # Consumidor Kafka + API de reportes
│   └── src/main/java/.../report/
│       ├── messaging/
│       ├── controller/
│       └── repository/
│
└── ms-vidasalud-notify/               # Consumidor RabbitMQ
    └── src/main/java/.../notify/
        ├── config/
        ├── service/
        └── dto/
```

## Endpoints principales (BFF)

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/api/catalogo/prestaciones` | ADMIN, RECEPCIONISTA, PACIENTE | Listar prestaciones |
| POST | `/api/catalogo/prestaciones` | ADMIN, RECEPCIONISTA | Crear prestación |
| PUT | `/api/catalogo/prestaciones/{id}` | ADMIN, RECEPCIONISTA | Actualizar prestación |
| DELETE | `/api/catalogo/prestaciones/{id}` | ADMIN, RECEPCIONISTA | Eliminar prestación |
| GET | `/api/catalogo/centros` | ADMIN, RECEPCIONISTA, PACIENTE | Listar centros |
| POST/PUT/DELETE | `/api/catalogo/centros...` | ADMIN, RECEPCIONISTA | Gestionar centros |
| GET | `/api/catalogo/boxes?centroId=` | ADMIN, RECEPCIONISTA, PACIENTE | Listar boxes |
| POST/PUT/PATCH/DELETE | `/api/catalogo/boxes...` | ADMIN, RECEPCIONISTA | Gestionar boxes |
| GET | `/api/atenciones?estado=` | ADMIN, RECEPCIONISTA, PACIENTE | Listar atenciones |
| GET | `/api/atenciones/{id}` | ADMIN, RECEPCIONISTA, PACIENTE | Obtener atención |
| POST | `/api/atenciones` | ADMIN, RECEPCIONISTA, PACIENTE | Crear atención |
| PUT | `/api/atenciones/{id}/estado` | ADMIN, RECEPCIONISTA, PACIENTE | Cambiar estado |
| POST | `/api/atenciones/{id}/imprimir` | ADMIN, RECEPCIONISTA, PACIENTE | Generar PDF |
| DELETE | `/api/atenciones/{id}` | ADMIN | Eliminar atención |
| GET | `/api/audit/events` | ADMIN, AUDITOR | Consultar eventos de auditoría |
| GET | `/api/audit/appointments/{id}/timeline` | ADMIN, AUDITOR | Timeline por atención |
| GET | `/api/reports/kpis?days=7` | ADMIN | KPIs de reportería |
| GET | `/api/reports/events?days=7` | ADMIN | Eventos para reportería |

## Reglas de negocio (atenciones)

- Estados: `SOLICITADA`, `CONFIRMADA`, `EN_ESPERA`, `EN_ATENCION`, `CERRADA`, `CANCELADA`.
- Toda atención nueva se crea en estado `SOLICITADA`.
- Transiciones permitidas:
  - `SOLICITADA -> CONFIRMADA | CANCELADA`
  - `CONFIRMADA -> EN_ESPERA | CANCELADA`
  - `EN_ESPERA -> EN_ATENCION | CANCELADA`
  - `EN_ATENCION -> CERRADA | CANCELADA`
  - `CERRADA` y `CANCELADA` son terminales.
- Agenda: lunes a domingo, 08:00 a 17:00, con duración según la prestación.
- No se permiten horas pasadas (zona horaria `America/Santiago`).
- Conflictos: se bloquea el mismo box en el mismo horario cuando la atención existente está en estado bloqueante (`CONFIRMADA`, `EN_ESPERA`, `EN_ATENCION`, `CERRADA`).
- `SOLICITADA` y `CANCELADA` no bloquean cupo.
- Un mismo paciente puede reservar otro box en el mismo horario.
- Asignación de box: automática al primer box libre del centro (con opción de selección manual).

## Seguridad

- Autenticación mediante JWT de **Azure AD / Entra ID** (`issuer-uri` y `jwk-set-uri` configurados en los servicios).
- El BFF valida el token y aplica autorización por rol.
- Roles de aplicación: `ADMIN`, `RECEPCIONISTA`, `PACIENTE`, `AUDITOR`.
- El frontend usa MSAL; también contempla modo demo/mock según configuración.

## Observabilidad y mensajería

- **Kafka**: topic `appointments.events` (fuente de hechos de atención), `audit.timeline`, DLQ `appointments.events.audit.DLT`.
- **RabbitMQ**: exchange `notify.direct` con routing keys `admission.ticket`, `email.send`, `record.gen` y colas DLQ.
- Los productores de atenciones son tolerantes a fallos: si Kafka/RabbitMQ no están disponibles, la operación de negocio se mantiene y se registra advertencia.
- Health checks: los servicios exponen Actuator (`/actuator/health`).

## Notas de despliegue

- `infra/apps/compose.yml`: EC2 de aplicaciones.
- `infra/mq/compose.yml`: EC2 de notificaciones (RabbitMQ + notify).
- `infra/kafka/compose.yml`: EC2 de Kafka (Kafka + UI + MariaDB + audit + report).
- El frontend en Nginx espera certificados montados en:
  - `/etc/nginx/ssl/fullchain.pem`
  - `/etc/nginx/ssl/privkey.pem`
- Para aplicar cambios de memoria/JVM en contenedores, recrear el servicio (`docker compose ... up -d --build`).
