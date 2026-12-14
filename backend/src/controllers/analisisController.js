const db = require('../config/db');

const redondear = (n) => Math.round(n * 100) / 100;

// Fórmulas del proyecto: ganada = monto × (cuota − 1), perdida = −monto
const ganancia = (a) =>
  a.estado === 'ganada' ? Number(a.monto) * (Number(a.cuota) - 1) : -Number(a.monto);

// ---------- Estadísticas de un bankroll (solo del dueño) ----------
async function estadisticas(req, res) {
  try {
    const [bk] = await db.query(
      'SELECT nombre, capital_inicial FROM bankroll WHERE id_bankroll = ? AND id_usuario = ?',
      [req.params.id_bankroll, req.usuario.id_usuario]
    );
    if (bk.length === 0) {
      return res.status(404).json({ error: 'Bankroll no encontrado' });
    }
    const capital = Number(bk[0].capital_inicial);

    const [apuestas] = await db.query(
      'SELECT monto, cuota, estado FROM apuesta WHERE id_bankroll = ? ORDER BY fecha, id_apuesta',
      [req.params.id_bankroll]
    );

    const resueltas = apuestas.filter((a) => a.estado !== 'pendiente');
    const ganadas = resueltas.filter((a) => a.estado === 'ganada').length;
    const apostado = resueltas.reduce((t, a) => t + Number(a.monto), 0);
    const neta = resueltas.reduce((t, a) => t + ganancia(a), 0);

    // Evolución del saldo apuesta por apuesta (para la gráfica)
    let saldo = capital;
    const evolucion = [{ etiqueta: 'Inicio', saldo: capital }];
    resueltas.forEach((a, i) => {
      saldo += ganancia(a);
      evolucion.push({ etiqueta: `#${i + 1}`, saldo: redondear(saldo) });
    });

    res.json({
      bankroll: bk[0].nombre,
      capital_inicial: capital,
      saldo_actual: redondear(capital + neta),
      total_apuestas: apuestas.length,
      pendientes: apuestas.length - resueltas.length,
      resueltas: resueltas.length,
      ganadas,
      perdidas: resueltas.length - ganadas,
      total_apostado: redondear(apostado),
      ganancia_neta: redondear(neta),
      yield_pct: apostado ? redondear((neta / apostado) * 100) : 0,   // ganancia neta ÷ total apostado
      roi_pct: redondear((neta / capital) * 100),                      // ganancia neta ÷ capital inicial
      aciertos_pct: resueltas.length ? redondear((ganadas / resueltas.length) * 100) : 0,
      evolucion
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// ---------- Efectividad por usuario (solo cuenta bankrolls públicos) ----------
async function efectividadPorUsuario() {
  const [filas] = await db.query(
    `SELECT b.id_usuario, COUNT(*) AS resueltas, SUM(a.estado = 'ganada') AS ganadas
     FROM apuesta a
     JOIN bankroll b ON b.id_bankroll = a.id_bankroll
     WHERE b.es_publico = 1 AND a.estado IN ('ganada', 'perdida')
     GROUP BY b.id_usuario`
  );
  const mapa = {};
  filas.forEach((f) => {
    mapa[f.id_usuario] = redondear((Number(f.ganadas) / Number(f.resueltas)) * 100);
  });
  return mapa;
}

// Ranking de usuarios por efectividad
async function efectividad(req, res) {
  try {
    const [filas] = await db.query(
      `SELECT u.nombre, COUNT(*) AS resueltas, SUM(a.estado = 'ganada') AS ganadas
       FROM apuesta a
       JOIN bankroll b ON b.id_bankroll = a.id_bankroll
       JOIN usuario u ON u.id_usuario = b.id_usuario
       WHERE b.es_publico = 1 AND a.estado IN ('ganada', 'perdida')
       GROUP BY u.id_usuario, u.nombre
       ORDER BY SUM(a.estado = 'ganada') / COUNT(*) DESC, COUNT(*) DESC
       LIMIT 20`
    );
    res.json(filas.map((f) => ({
      usuario: f.nombre,
      apuestas_resueltas: Number(f.resueltas),
      ganadas: Number(f.ganadas),
      efectividad: redondear((Number(f.ganadas) / Number(f.resueltas)) * 100)
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// ---------- Tendencias de un partido (solo bankrolls públicos) ----------
async function tendencias(req, res) {
  try {
    const [partido] = await db.query(
      'SELECT id_partido, equipo_local, equipo_visitante, fecha, resultado FROM partido WHERE id_partido = ?',
      [req.params.id_partido]
    );
    if (partido.length === 0) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }

    // No se expone monto ni cuota de otros usuarios, solo pronóstico y resultado
    const [apuestas] = await db.query(
      `SELECT b.id_usuario, u.nombre AS usuario, a.pronostico
       FROM apuesta a
       JOIN bankroll b ON b.id_bankroll = a.id_bankroll
       JOIN usuario u ON u.id_usuario = b.id_usuario
       WHERE a.id_partido = ? AND b.es_publico = 1
       ORDER BY a.fecha, a.id_apuesta`,
      [req.params.id_partido]
    );

    const efect = await efectividadPorUsuario();
    const conteo = { LOCAL: 0, EMPATE: 0, VISITANTE: 0 };
    apuestas.forEach((a) => conteo[a.pronostico]++);
    const total = apuestas.length;
    const pct = (k) => (total ? Math.round((conteo[k] / total) * 100) : 0);
    const resultado = partido[0].resultado;

    res.json({
      partido: partido[0],
      total_apuestas: total,
      porcentajes: { LOCAL: pct('LOCAL'), EMPATE: pct('EMPATE'), VISITANTE: pct('VISITANTE') },
      apuestas: apuestas.map((a) => ({
        usuario: a.usuario,
        pronostico: a.pronostico,
        acerto: resultado ? a.pronostico === resultado : null,   // null = el partido aún no termina
        efectividad: efect[a.id_usuario] !== undefined ? efect[a.id_usuario] : null
      })),
      aviso: 'Informativo: no es una recomendación de apuesta.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// ---------- Exportar mis apuestas a CSV ----------
function celda(valor) {
  let t = valor === null || valor === undefined ? '' : String(valor);
  if (/^[=+\-@]/.test(t)) t = "'" + t;   // evita que Excel ejecute fórmulas
  return '"' + t.replace(/"/g, '""') + '"';
}

async function exportar(req, res) {
  try {
    const [filas] = await db.query(
      `SELECT a.id_apuesta, b.nombre AS bankroll, p.equipo_local, p.equipo_visitante,
              c.nombre AS casa, a.pronostico, a.cuota, a.monto, a.estado, a.fecha
       FROM apuesta a
       JOIN bankroll b ON b.id_bankroll = a.id_bankroll
       JOIN partido p ON p.id_partido = a.id_partido
       LEFT JOIN casa c ON c.id_casa = a.id_casa
       WHERE b.id_usuario = ?
       ORDER BY a.fecha, a.id_apuesta`,
      [req.usuario.id_usuario]
    );

    const encabezado = ['ID', 'Bankroll', 'Local', 'Visitante', 'Casa', 'Pronóstico', 'Cuota', 'Monto', 'Estado', 'Fecha'];
    const lineas = filas.map((f) =>
      [
        f.id_apuesta, f.bankroll, f.equipo_local, f.equipo_visitante, f.casa,
        f.pronostico, f.cuota, f.monto, f.estado,
        new Date(f.fecha).toISOString().slice(0, 19).replace('T', ' ')
      ].map(celda).join(',')
    );

    const csv = '\ufeff' + [encabezado.map(celda).join(','), ...lineas].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="apuestas.csv"');
    res.send(csv);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

module.exports = { estadisticas, efectividad, tendencias, exportar };