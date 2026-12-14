# Gestor de Bankroll para Apuestas Deportivas

App web móvil (PWA) y gratuita para registrar apuestas deportivas, ver estadísticas de rendimiento y comparar tendencias con otros usuarios. Proyecto individual de la clase Ingeniería de Software (CEUTEC). Autor: David Vargas.

## Enfoque responsable

- Solo registro y análisis: la app no recibe ni paga apuestas.
- Sin dinero real, sin pagos y sin conexión con casas de apuestas. El capital es virtual.
- Privacidad: solo se comparten las apuestas de los bankrolls que el usuario hace públicos, y nunca se muestran montos ni cuotas.
- Límites de pérdida configurables (diario y semanal), aviso para mayores de 18 años y tendencias solo informativas.

## Funcionalidades

- Registro e inicio de sesión con contraseñas encriptadas y token JWT.
- Bankrolls privados o públicos, con capital inicial y límites de pérdida.
- Registro de apuestas por partido (resultado final: local, empate o visitante).
- Estadísticas: saldo, ganancia neta, ROI, yield, porcentaje de aciertos y gráfica de evolución.
- Tendencias por partido, efectividad por usuario y ranking (solo bankrolls públicos).
- Panel de administrador: crea partidos y registra resultados.
- Exportación de apuestas a CSV.
- PWA instalable, con diseño mobile-first y navegación inferior.

## Arquitectura

```mermaid
flowchart LR
  A["Celular o navegador<br/>PWA: HTML, CSS, JavaScript,<br/>Bootstrap y Chart.js"] -->|"HTTP + JSON + token JWT"| B["API REST<br/>Node.js + Express"]
  B -->|"mysql2 (consultas con parámetros)"| C[("MySQL")]
```

Cliente-servidor en tres capas. Express también sirve el frontend como archivos estáticos.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | HTML, CSS, JavaScript, Bootstrap 5 (mobile-first), Chart.js, PWA (manifest y service worker) |
| Backend | Node.js, Express, API REST, JWT (jsonwebtoken), bcryptjs, express-rate-limit |
| Base de datos | MySQL (mysql2) |
| Herramientas | VS Code, Git y GitHub, Postman, Chrome DevTools, MySQL Workbench |

## Estructura de carpetas

```
gestor-bankroll/
  backend/src/{config, routes, controllers, middlewares}
  frontend/{pages, css, js, img}, manifest.json, sw.js, simulador.html
  database/{schema.sql, seed.sql}
  docs/
```

## Modelo de datos

```mermaid
erDiagram
    USUARIO ||--o{ BANKROLL : tiene
    BANKROLL ||--o{ APUESTA : contiene
    PARTIDO ||--o{ APUESTA : recibe
    CASA |o--o{ APUESTA : "se registra en"
    USUARIO {
        int id_usuario PK
        string nombre
        string correo UK
        string contrasena
        string rol
    }
    BANKROLL {
        int id_bankroll PK
        int id_usuario FK
        string nombre
        decimal capital_inicial
        boolean es_publico
        decimal limite_diario
        decimal limite_semanal
    }
    PARTIDO {
        int id_partido PK
        string deporte
        string equipo_local
        string equipo_visitante
        datetime fecha
        string resultado
    }
    CASA {
        int id_casa PK
        string nombre
    }
    APUESTA {
        int id_apuesta PK
        int id_bankroll FK
        int id_partido FK
        int id_casa FK
        string pronostico
        decimal cuota
        decimal monto
        string estado
        datetime fecha
    }
```

## Endpoints

| Método y ruta | Acceso | Descripción |
|---|---|---|
| POST /registro, POST /login | Público | Crear cuenta e iniciar sesión |
| GET /perfil | Usuario | Datos del token (ruta protegida de prueba) |
| GET, POST /bankrolls | Usuario | Listar y crear bankrolls propios |
| PUT, DELETE /bankrolls/:id | Dueño | Modificar o eliminar un bankroll |
| GET /partidos | Usuario | Listar partidos |
| POST /partidos | Admin | Crear partido |
| PUT /partidos/:id/resultado | Admin | Registrar resultado y resolver apuestas |
| GET, POST /apuestas | Usuario | Listar y registrar apuestas propias |
| PUT, DELETE /apuestas/:id | Dueño | Solo si está pendiente y el partido no ha comenzado |
| GET /casas | Usuario | Lista de casas para el formulario |
| GET /estadisticas/:id_bankroll | Dueño | ROI, yield, % de aciertos y evolución |
| GET /tendencias/:id_partido | Usuario | Pronósticos de bankrolls públicos |
| GET /efectividad | Usuario | Ranking de usuarios (bankrolls públicos) |
| GET /apuestas/exportar | Usuario | CSV con las apuestas propias |

## Fórmulas

- Ganancia de una apuesta ganada: monto × (cuota − 1). Perdida: −monto.
- Saldo actual: capital inicial + ganancias − pérdidas (se calcula, no se guarda).
- Yield: ganancia neta ÷ total apostado × 100.
- ROI: ganancia neta ÷ capital inicial × 100.
- Efectividad y % de aciertos: apuestas ganadas ÷ apuestas resueltas × 100.
- Una apuesta acierta si su pronóstico coincide con el resultado del partido.

## Autenticación y seguridad

1. El registro guarda la contraseña con bcrypt (nunca en texto plano). El rol se asigna en el servidor: todo registro nuevo es `usuario`.
2. El login compara la contraseña con el hash y devuelve un token JWT firmado (válido 2 horas) con el id y el rol.
3. El frontend envía el token en el encabezado `Authorization: Bearer`. El middleware `verificarToken` lo valida en cada ruta protegida.
4. El middleware `soloAdmin` limita crear partidos y registrar resultados.
5. Cada consulta filtra por el usuario del token: nadie ve ni modifica bankrolls o apuestas ajenas.
6. Las consultas SQL usan parámetros (`?`) contra inyección SQL, y el frontend escapa el texto que muestra.
7. Los intentos de login y registro tienen límite por IP (express-rate-limit).

## Cómo ejecutarlo

1. Instalar Node.js y MySQL.
2. Ejecutar `database/schema.sql` y luego `database/seed.sql` en MySQL Workbench (cambiar el correo del administrador en `seed.sql`).
3. En `backend`, copiar `.env.example` como `.env` y completar la contraseña de MySQL y un `JWT_SECRET` largo.
4. En `backend`: `npm install` y `npm run dev`.
5. Abrir `http://localhost:3000/simulador.html` (celular simulado) o `http://localhost:3000/pages/login.html`.

## Decisiones de diseño

- Solo el administrador registra los resultados; los usuarios no marcan sus apuestas. Así las estadísticas y el ranking no se pueden manipular.
- Un resultado registrado no se puede cambiar, y no se pueden apostar partidos que ya comenzaron.
- El límite de pérdida se calcula sobre el total apostado en el día o la semana (cuenta también las apuestas pendientes) y se valida en el servidor.
- Se usa `bcryptjs` en lugar de `bcrypt` porque instala sin compilar.
- Fuera del alcance: dinero real, casas de apuestas, pagos, planes premium, otros mercados y notificaciones.
