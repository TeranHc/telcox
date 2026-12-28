# TelcoX - Plataforma de Autogestión Fullstack

Plataforma desarrollada para la autogestión de servicios de telecomunicaciones, permitiendo a los clientes visualizar consumos, historial de facturación y gestión de paquetes mediante una arquitectura Full Stack moderna.

## 🛠 Tecnologías Utilizadas

### Frontend
* Angular 22
* Bootstrap 5
* TypeScript

### Backend
* Django 6.0
* Django REST Framework
* Gunicorn

### Base de Datos
* MySQL 8.0 (en contenedor Docker)

### Infraestructura
* Docker
* Docker Compose

---

## 📋 Requisitos Previos

* [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y ejecutándose (**Engine running**).
* Git (opcional, para clonar el repositorio).
* Visual Studio Code (opcional, recomendado).

---

## 🚀 Ejecución Local con Docker Compose

No necesitas instalar MySQL ni MySQL Workbench en tu equipo. El archivo `docker-compose.yml` levanta automáticamente los tres contenedores:

* **`telcox_mysql`** (`mysql:8.0`) — Base de datos MySQL en el puerto `3307:3306` con volumen persistente `mysql_data`.
* **`telcox_django`** — Backend Django + Gunicorn en el puerto `8000:8000` (aplica migraciones y carga datos iniciales automáticamente al iniciar).
* **`telcox_angular`** — Frontend Angular servido en el puerto `4200:3000`.

### 1. Clonar el repositorio

```bash
git clone https://github.com/TeranHc/telcox.git
cd telcox
```

### 2. Levantar la aplicación

Desde la raíz del proyecto (o desde la terminal integrada de Visual Studio Code con `Ctrl + ñ`):

```bash
docker compose up --build -d
```

> **Nota:** La opción `--build` solo es necesaria la primera vez o cuando modifiques el código o un `Dockerfile`. Después basta con usar `docker compose up -d`.

Al terminar, los tres contenedores aparecerán agrupados automáticamente en **Docker Desktop → Containers** bajo el nombre del proyecto.

---

## 🔗 Accesos Locales

* **Frontend:** http://localhost:4200/login
* **Backend (Panel Administrativo):** http://localhost:8000/admin/
* **API - Paquetes:** http://localhost:8000/api/paquetes/
* **API - Login:** `POST` http://localhost:8000/api/login/
* **API - Consumo de cliente:** http://localhost:8000/api/consumo/1/
* **MySQL (si deseas inspeccionarlo externamente):** host `127.0.0.1`, puerto `3307`, base de datos `telcox_db`, usuario `root`, contraseña `root`.

---

## 🔑 Credenciales de Acceso

Al iniciar por primera vez, el backend ejecuta automáticamente el comando `seed_data`, que crea el usuario administrador y datos de prueba (paquetes, cliente, consumo y facturas) de forma idempotente:

* **Usuario:** `teran`
* **Contraseña:** `Teran1456823`

Estas credenciales funcionan tanto en el **Frontend** (`/login`) como en el **Panel Administrativo de Django** (`/admin/`).

---

## 💻 Comandos Útiles de Docker

```bash
# Ver estado de los contenedores
docker compose ps

# Ver logs en tiempo real
docker compose logs -f

# Detener los contenedores (conservando los datos de MySQL)
docker compose down

# Detener y borrar también el volumen de la base de datos (empezar de cero)
docker compose down -v

# Reconstruir tras cambios en el código
docker compose up --build -d
```

*(También puedes iniciar/detener los contenedores con los botones Play/Stop directamente desde Docker Desktop o desde la extensión **Container Tools** en VS Code.)*

---

## 📋 Funcionalidades Implementadas

* Inicio de sesión de usuarios.
* Visualización de consumo de datos.
* Visualización de consumo de minutos.
* Consulta de saldo disponible.
* Consulta de historial de facturación.
* Gestión y visualización de paquetes contratados.
* API REST para integración con sistemas BSS simulados.
* Panel administrativo de Django para gestión de datos.
* Inicialización automática de base de datos, migraciones y datos de prueba.

---

## 👨‍💻 Autor

Kevin Johao Terán Rodríguez

Prueba Técnica - TelcoX
