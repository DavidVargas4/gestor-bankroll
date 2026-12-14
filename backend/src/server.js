require('dotenv').config();
const express = require('express');
const path = require('path');
const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const verificarToken = require('./middlewares/auth');
const bankrollRoutes = require('./routes/bankrollRoutes');
const partidoRoutes = require('./routes/partidoRoutes');
const apuestaRoutes = require('./routes/apuestaRoutes');
const { casas } = require('./controllers/apuestaController');
const { estadisticas, tendencias, efectividad, exportar } = require('./controllers/analisisController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../../frontend')));

app.get('/salud', (req, res) => {
  res.json({ mensaje: 'Servidor del Gestor de Bankroll funcionando' });
});

app.get('/', (req, res) => {
  res.redirect('/simulador.html');
});

app.use('/', authRoutes);
app.use('/bankrolls', verificarToken, bankrollRoutes);
app.use('/partidos', verificarToken, partidoRoutes);
app.get('/apuestas/exportar', verificarToken, exportar);
app.get('/estadisticas/:id_bankroll', verificarToken, estadisticas);
app.get('/tendencias/:id_partido', verificarToken, tendencias);
app.get('/efectividad', verificarToken, efectividad);
app.use('/apuestas', verificarToken, apuestaRoutes);
app.get('/casas', verificarToken, casas);

app.listen(PORT, async () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  try {
    await db.query('SELECT 1');
    console.log('Conectado a MySQL correctamente');
  } catch (error) {
    console.error('No se pudo conectar a MySQL:', error.message);
  }
});