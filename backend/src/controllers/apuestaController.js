const db = require('../config/db');

const PRONOSTICOS = ['LOCAL', 'EMPATE', 'VISITANTE'];

// Lista las apuestas del usuario (opcional: ?id_bankroll=1)
async function listar(req, res) {
  try {
    let sql = `SELECT a.id_apuesta, a.id_bankroll, b.nombre AS bankroll, a.id_partido,
                      p.equipo_local, p.equipo_visitante, p.fecha AS fecha_partido, p.resultado,
                      c.nombre AS casa, a.pronostico, a.cuota, a.monto, a.estado, a.fecha
               FROM apuesta a
               JOIN bankroll b ON b.id_bankroll = a.id_bankroll
               JOIN partido p ON p.id_partido = a.id_partido
               LEFT JOIN casa c ON c.id_casa = a.id_casa
               WHERE b.id_usuario = ?`;
    const params = [req.usuario.id_usuario];

    if (req.query.id_bankroll) {
      sql += ' AND a.id_bankroll = ?';
      params.push(req.query.id_bankroll);
    }
    sql += ' ORDER BY a.fecha DESC, a.id_apuesta DESC';

    const [filas] = await db.query(sql, params);
    res.json(filas.map((f) => ({ ...f, cuota: Number(f.cuota), monto: Number(f.monto) })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

async function crear(req, res) {
  try {
    const { id_bankroll, id_partido, id_casa, pronostico, cuota, monto } = req.body;

    if (!id_bankroll || !id_partido || !PRONOSTICOS.includes(pronostico) ||
        !(Number(cuota) > 1) || !(Number(monto) > 0)) {
      return res.status(400).json({
        error: 'Bankroll, partido, pronóstico, cuota (mayor a 1) y monto (mayor a 0) son obligatorios'
      });
    }

    // 1) El bankroll debe ser del usuario; de paso calculamos su saldo
    const [bk] = await db.query(
      `SELECT b.limite_diario, b.limite_semanal,
              b.capital_inicial + COALESCE(SUM(
                CASE WHEN a.estado = 'ganada' THEN a.monto * (a.cuota - 1)
                     WHEN a.estado = 'perdida' THEN -a.monto
                     ELSE 0 END), 0) AS saldo
       FROM bankroll b
       LEFT JOIN apuesta a ON a.id_bankroll = b.id_bankroll
       WHERE b.id_bankroll = ? AND b.id_usuario = ?
       GROUP BY b.id_bankroll`,
      [id_bankroll, req.usuario.id_usuario]
    );
    if (bk.length === 0) {
      return res.status(404).json({ error: 'Bankroll no encontrado' });
    }

    // 2) El partido debe existir y no haber comenzado
    const [partido] = await db.query(
      'SELECT (fecha > NOW()) AS abierto, resultado FROM partido WHERE id_partido = ?',
      [id_partido]
    );
    if (partido.length === 0) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }
    if (!partido[0].abierto || partido[0].resultado) {
      return res.status(400).json({ error: 'El partido ya comenzó o terminó; no se puede apostar' });
    }

    // 3) Saldo suficiente
    if (Number(monto) > Number(bk[0].saldo)) {
      return res.status(400).json({ error: 'Saldo insuficiente en este bankroll' });
    }

    // 4) Límites de pérdida (total apostado hoy y en la semana)
    const [uso] = await db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN DATE(fecha) = CURDATE() THEN monto END), 0) AS hoy,
         COALESCE(SUM(CASE WHEN YEARWEEK(fecha, 1) = YEARWEEK(CURDATE(), 1) THEN monto END), 0) AS semana
       FROM apuesta WHERE id_bankroll = ?`,
      [id_bankroll]
    );
    const { limite_diario, limite_semanal } = bk[0];

    if (limite_diario !== null && Number(uso[0].hoy) + Number(monto) > Number(limite_diario)) {
      return res.status(403).json({
        error: `Superas tu límite diario de L ${Number(limite_diario)}. Hoy llevas L ${Number(uso[0].hoy)} apostados.`
      });
    }
    if (limite_semanal !== null && Number(uso[0].semana) + Number(monto) > Number(limite_semanal)) {
      return res.status(403).json({
        error: `Superas tu límite semanal de L ${Number(limite_semanal)}. Esta semana llevas L ${Number(uso[0].semana)} apostados.`
      });
    }

    const [resultado] = await db.query(
      `INSERT INTO apuesta (id_bankroll, id_partido, id_casa, pronostico, cuota, monto)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id_bankroll, id_partido, id_casa || null, pronostico, Number(cuota), Number(monto)]
    );

    res.status(201).json({ mensaje: 'Apuesta registrada', id_apuesta: resultado.insertId });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'La casa indicada no existe' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// Una apuesta solo se puede modificar o borrar si es del usuario, está pendiente
// y el partido aún no ha comenzado (así no se manipulan las estadísticas)
async function buscarEditable(id, idUsuario) {
  const [filas] = await db.query(
    `SELECT a.estado, (p.fecha > NOW()) AS abierto, p.resultado
     FROM apuesta a
     JOIN bankroll b ON b.id_bankroll = a.id_bankroll
     JOIN partido p ON p.id_partido = a.id_partido
     WHERE a.id_apuesta = ? AND b.id_usuario = ?`,
    [id, idUsuario]
  );
  return filas[0];
}

const MENSAJE_BLOQUEO =
  'Solo se puede modificar o eliminar una apuesta pendiente de un partido que no ha comenzado';

// Solo se pueden cambiar pronóstico, cuota y casa (el monto no, para no saltarse los límites)
async function actualizar(req, res) {
  try {
    const { pronostico, cuota, id_casa } = req.body;

    if (!PRONOSTICOS.includes(pronostico) || !(Number(cuota) > 1)) {
      return res.status(400).json({ error: 'Pronóstico y cuota (mayor a 1) son obligatorios' });
    }

    const apuesta = await buscarEditable(req.params.id, req.usuario.id_usuario);
    if (!apuesta) return res.status(404).json({ error: 'Apuesta no encontrada' });
    if (apuesta.estado !== 'pendiente' || !apuesta.abierto || apuesta.resultado) {
      return res.status(409).json({ error: MENSAJE_BLOQUEO });
    }

    await db.query(
      'UPDATE apuesta SET pronostico = ?, cuota = ?, id_casa = ? WHERE id_apuesta = ?',
      [pronostico, Number(cuota), id_casa || null, req.params.id]
    );
    res.json({ mensaje: 'Apuesta actualizada' });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'La casa indicada no existe' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

async function eliminar(req, res) {
  try {
    const apuesta = await buscarEditable(req.params.id, req.usuario.id_usuario);
    if (!apuesta) return res.status(404).json({ error: 'Apuesta no encontrada' });
    if (apuesta.estado !== 'pendiente' || !apuesta.abierto || apuesta.resultado) {
      return res.status(409).json({ error: MENSAJE_BLOQUEO });
    }

    await db.query('DELETE FROM apuesta WHERE id_apuesta = ?', [req.params.id]);
    res.json({ mensaje: 'Apuesta eliminada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

// Lista de casas para el formulario
async function casas(req, res) {
  try {
    const [filas] = await db.query('SELECT id_casa, nombre FROM casa ORDER BY nombre');
    res.json(filas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

module.exports = { listar, crear, actualizar, eliminar, casas };