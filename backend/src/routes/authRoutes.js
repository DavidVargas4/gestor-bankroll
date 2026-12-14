const express = require('express');
const rateLimit = require('express-rate-limit');
const { registro, login } = require('../controllers/authController');
const verificarToken = require('../middlewares/auth');

const router = express.Router();

// Máximo 100 intentos por IP cada 15 minutos (evita adivinar contraseñas)
const limitarIntentos = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta de nuevo en 15 minutos.' }
});

router.post('/registro', limitarIntentos, registro);
router.post('/login', limitarIntentos, login);

// Ruta protegida de prueba: solo responde si envías un token válido
router.get('/perfil', verificarToken, (req, res) => {
  res.json({ mensaje: 'Acceso permitido', usuario: req.usuario });
});

module.exports = router;