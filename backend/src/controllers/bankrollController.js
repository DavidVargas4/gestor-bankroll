const db = require('../config/db');

// El saldo actual se calcula con las fórmulas del proyecto:
// ganada = monto × (cuota − 1), perdida = −monto
async function listar(req, res) {
  try {
    const [filas] = await db.query(
      `SELECT b.id_bankroll, b.nombre, b.capital_inicial, b.es_publico,
              b.limite_diario, b.limite_semanal,
              b.capital_inicial + COALESCE(SUM(
                CASE WHEN a.estado = 'ganada' THEN a.monto * (a.cuota - 1)
                     WHEN a.estado = 'perdida' THEN -a.monto
                     ELSE 0 END), 0) AS saldo_actual
       FROM bankroll b
       LEFT JOIN apuesta a ON a.id_bankroll = b.id_bankroll
       WHERE b.id_usuario = ?
       GROUP BY b.id_bankroll
       ORDER BY b.id_bankroll DESC`,
      [req.usuario.id_usuario]
    );

    res.json(filas.map((b) => ({
      id_bankroll: b.id_bankroll,
      nombre: b.nombre,
      capital_inicial: Number(b.capital_inicial),
      saldo_actual: Number(b.saldo_actual),
      es_publico: !!b.es_publico,
      limite_diario: b.limite_diario === null ? null : Number(b.limite_diario),
      limite_semanal: b.limite_semanal === null ? null : Number(b.limite_semanal)
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

async function crear(req, res) {
  try {
    const { nombre, capital_inicial, es_publico, limite_diario, limite_semanal } = req.body;

    if (!nombre || !(Number(capital_inicial) > 0)) {
      return res.status(400).json({ error: 'Nombre y capital inicial (mayor a 0) son obligatorios' });
    }
    if (limite_diario && !(Number(limite_diario) > 0)) {
      return res.status(400).json({ error: 'El límite diario debe ser mayor a 0' });
    }
    if (limite_semanal && !(Number(limite_semanal) > 0)) {
      return res.status(400).json({ error: 'El límite semanal debe ser mayor a 0' });
    }

    const [resultado] = await db.query(
      `INSERT INTO bankroll (id_usuario, nombre, capital_inicial, es_publico, limite_diario, limite_semanal)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.usuario.id_usuario,
        nombre,
        Number(capital_inicial),
        es_publico ? 1 : 0,
        limite_diario ? Number(limite_diario) : null,
        limite_semanal ? Number(limite_semanal) : null
      ]
    );

    res.status(201).json({ mensaje: 'Bankroll creado', id_bankroll: resultado.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

async function actualizar(req, res) {
  try {
    const { nombre, es_publico, limite_diario, limite_semanal } = req.body;

    // Solo el dueño puede modificarlo
    const [propio] = await db.query(
      'SELECT id_bankroll FROM bankroll WHERE id_bankroll = ? AND id_usuario = ?',
      [req.params.id, req.usuario.id_usuario]
    );
    if (propio.length === 0) {
      return res.status(404).json({ error: 'Bankroll no encontrado' });
    }
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    await db.query(
      `UPDATE bankroll SET nombre = ?, es_publico = ?, limite_diario = ?, limite_semanal = ?
       WHERE id_bankroll = ?`,
      [
        nombre,
        es_publico ? 1 : 0,
        limite_diario ? Number(limite_diario) : null,
        limite_semanal ? Number(limite_semanal) : null,
        req.params.id
      ]
    );

    res.json({ mensaje: 'Bankroll actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

async function eliminar(req, res) {
  try {
    const [propio] = await db.query(
      'SELECT id_bankroll FROM bankroll WHERE id_bankroll = ? AND id_usuario = ?',
      [req.params.id, req.usuario.id_usuario]
    );
    if (propio.length === 0) {
      return res.status(404).json({ error: 'Bankroll no encontrado' });
    }

    // Primero sus apuestas (llave foránea) y luego el bankroll
    await db.query('DELETE FROM apuesta WHERE id_bankroll = ?', [req.params.id]);
    await db.query('DELETE FROM bankroll WHERE id_bankroll = ?', [req.params.id]);

    res.json({ mensaje: 'Bankroll eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
}

module.exports = { listar, crear, actualizar, eliminar };