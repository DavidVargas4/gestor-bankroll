const express = require('express');
const { listar, crear, registrarResultado } = require('../controllers/partidoController');
const soloAdmin = require('../middlewares/admin');

const router = express.Router();

router.get('/', listar);
router.post('/', soloAdmin, crear);
router.put('/:id/resultado', soloAdmin, registrarResultado);

module.exports = router;