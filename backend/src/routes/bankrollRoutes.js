const express = require('express');
const { listar, crear, actualizar, eliminar } = require('../controllers/bankrollController');

const router = express.Router();

router.get('/', listar);
router.post('/', crear);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

module.exports = router;