# Contexto del proyecto: Gestor de Bankroll para Apuestas Deportivas (actualizado)

Proyecto individual de la clase Ingeniería de Software (CEUTEC). Este archivo resume todo lo decidido y hecho hasta ahora.

## 1. Idea
App web móvil (PWA) y gratuita para registrar apuestas deportivas, ver estadísticas de rendimiento y comparar tendencias con otros usuarios. Inspirada en Bet-Analytix, pero sin funciones premium.

Enfoque responsable:
- Solo registro y análisis: no recibe ni paga apuestas.
- Sin dinero real, sin pagos, sin conexión con casas de apuestas.
- Privacidad: solo se comparten las apuestas de bankrolls públicos, sin montos ni cuotas.
- Límites de pérdida configurables, aviso para mayores de 18 y tendencias solo informativas.

## 2. Correcciones del docente (cumplidas)
1. App móvil: PWA con diseño mobile-first, instalable, y simulador de celular para presentarla.
2. Tendencias comparativas por partido: apuestas de usuarios con bankroll público, si acertaron y efectividad de cada usuario.

## 3. Alcance
Roles: usuario y administrador (el admin crea partidos y registra resultados; decisión final: los usuarios no marcan sus apuestas).

Funcionalidades: registro e inicio de sesión; bankrolls privados o públicos; apuestas por partido; estadísticas (ROI, yield, % de aciertos) con gráfica; tendencias por partido; efectividad y ranking; límites de pérdida; exportar a CSV.

Fuera del alcance: dinero real, casas de apuestas, pagos y planes premium, otros mercados (solo local, empate o visitante), notificaciones.

## 4. Stack
- Frontend: HTML, CSS, JavaScript, Bootstrap 5 (mobile-first), Chart.js, PWA (manifest.json y sw.js).
- Backend: Node.js con Express, API REST, JWT (jsonwebtoken), bcryptjs (en lugar de bcrypt), express-rate-limit.
- Base de datos: MySQL (mysql2).
- Herramientas: VS Code, Git y GitHub, Postman, Chrome DevTools, MySQL Workbench. Asistente de IA: Claude.
- Gestión del proyecto: Trello (tablero Kanban).

## 5. Arquitectura
Cliente-servidor en tres capas: frontend (PWA) → API REST (Node + Express) → MySQL. Express también sirve el frontend como archivos estáticos.

Carpetas: `backend/src/{config,routes,controllers,middlewares}`, `frontend/{pages,css,js,img}` (más manifest.json, sw.js y simulador.html), `database/{schema.sql,seed.sql}`, `docs/`.

## 6. Modelo de datos
Tablas: usuario, bankroll, partido, casa, apuesta (ver `database/schema.sql`). Relaciones: usuario 1:N bankroll; bankroll 1:N apuesta; partido 1:N apuesta; casa 1:N apuesta. La columna `estado` de apuesta es pendiente, ganada o perdida.

## 7. Fórmulas y reglas
- Ganancia de apuesta ganada: monto × (cuota − 1). Perdida: −monto.
- Saldo actual: capital inicial + ganancias − pérdidas (se calcula, no se guarda).
- Yield: ganancia neta ÷ total apostado × 100. ROI: ganancia neta ÷ capital inicial × 100.
- Efectividad y % de aciertos: ganadas ÷ resueltas × 100. Acierto: pronóstico = resultado del partido.
- Límites de pérdida: se calculan sobre el total apostado en el día o la semana (incluye pendientes) y se validan en el servidor.
- No se puede apostar en un partido que ya comenzó o ya tiene resultado, ni más que el saldo.
- Un resultado registrado no se puede cambiar; una apuesta solo se edita o elimina si está pendiente y el partido no ha comenzado.

## 8. Endpoints (todos implementados)
POST /registro, POST /login, GET /perfil; GET/POST /bankrolls; PUT/DELETE /bankrolls/:id; GET/POST /partidos (POST solo admin); PUT /partidos/:id/resultado (admin); GET/POST /apuestas; PUT/DELETE /apuestas/:id; GET /casas; GET /estadisticas/:id_bankroll; GET /tendencias/:id_partido; GET /efectividad; GET /apuestas/exportar.

## 9. Estado del plan de 20 días
- Fase 0 a 2: herramientas, repositorio, base de datos, registro, login con JWT, frontend base. Hecho.
- Fase 3: bankrolls, partidos y resultados, apuestas (backend y pantallas). Hecho.
- Fase 4 y 5: estadísticas con gráficas, tendencias y efectividad. Hecho.
- Fase 6: límites de pérdida, CSV, PWA, documentación (README). Hecho. Pendiente: prueba en celular real y publicación.

## 10. Entregables
- Presentación semana 2 (10 diapositivas), documento del plan por días, presentación de investigación sobre Trello.
- Presentación de herramientas de IA (13 diapositivas) y demo con Claude.
- Video del proyecto (máximo 10 minutos) con: alcance y funcionalidad, arquitectura, frontend y backend, base de datos y modelos, código y controladores, autenticación.

## 11. Pendientes y decisiones
- Nombre comercial de la app (por ahora el nombre descriptivo).
- Resultados de los partidos: los registra el administrador (decidido).
- Crear el tablero real en Trello y usar una captura.
- Probar en un celular real (requiere HTTPS para instalar la PWA) y publicar.
