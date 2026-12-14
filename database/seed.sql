USE gestor_bankroll;

INSERT INTO casa (nombre) VALUES ('Casa A'), ('Casa B'), ('Otra');

INSERT INTO partido (deporte, equipo_local, equipo_visitante, fecha) VALUES
('Fútbol', 'Motagua', 'Olimpia', DATE_ADD(NOW(), INTERVAL 2 DAY)),
('Fútbol', 'Real España', 'Marathón', DATE_ADD(NOW(), INTERVAL 3 DAY)),
('Fútbol', 'Olimpia', 'Vida', DATE_ADD(NOW(), INTERVAL 4 DAY)),
('Fútbol', 'Victoria', 'Motagua', DATE_ADD(NOW(), INTERVAL 5 DAY));

-- Convierte tu usuario en administrador (cambia el correo por el tuyo)
UPDATE usuario SET rol = 'admin' WHERE correo = 'wilmer@correo.com';