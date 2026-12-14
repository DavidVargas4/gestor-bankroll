const db = require('../config/db');

const RESULTADOS = ['LOCAL', 'EMPATE', 'VISITANTE'];

async function listar(req, res) {
  try {
    const [filas] = await db.query(
      'SELECT id_partido, deporte, equipo_local, equipo_visitante, fecha, resultado FROM partido ORDER BY fecha DESC'
    );
    res.json(filas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// Solo admin
async function crear(req, res) {
  try {
    const { deporte, equipo_local, equipo_visitante, fecha } = req.body;

    if (!deporte || !equipo_local || !equipo_visitante || !fecha) {
      return res.status(400).json({ error: 'Deporte, equipos y fecha son obligatorios' });
    }
    if (equipo_local.trim().toLowerCase() === equipo_visitante.trim().toLowerCase()) {
      return res.status(400).json({ error: 'Los equipos deben ser distintos' });
    }

    const [resultado] = await db.query(
      'INSERT INTO partido (deporte, equipo_local, equipo_visitante, fecha) VALUES (?, ?, ?, ?)',
      [deporte, equipo_local, equipo_visitante, fecha]
    );

    res.status(201).json({ mensaje: 'Partido creado', id_partido: resultado.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// Solo admin: registra el resultado y resuelve las apuestas pendientes
async function registrarResultado(req, res) {
  try {
    const { resultado } = req.body;

    if (!RESULTADOS.includes(resultado)) {
      return res.status(400).json({ error: 'El resultado debe ser LOCAL, EMPATE o VISITANTE' });
    }

    const [partido] = await db.query(
      'SELECT resultado FROM partido WHERE id_partido = ?',
      [req.params.id]
    );
    if (partido.length === 0) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }
    // Evita cambiar un resultado ya registrado (así no se alteran las estadísticas)
    if (partido[0].resultado) {
      return res.status(409).json({ error: 'Este partido ya tiene resultado registrado' });
    }

    await db.query('UPDATE partido SET resultado = ? WHERE id_partido = ?', [resultado, req.params.id]);

    // Acierto: pronóstico = resultado del partido
    const [r] = await db.query(
      `UPDATE apuesta SET estado = IF(pronostico = ?, 'ganada', 'perdida')
       WHERE id_partido = ? AND estado = 'pendiente'`,
      [resultado, req.params.id]
    );

    res.json({ mensaje: 'Resultado registrado', apuestas_resueltas: r.affectedRows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

module.exports = { listar, crear, registrarResultado };