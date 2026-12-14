CREATE DATABASE IF NOT EXISTS gestor_bankroll;
USE gestor_bankroll;

CREATE TABLE usuario (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(120) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,
  rol ENUM('usuario','admin') NOT NULL DEFAULT 'usuario'
);

CREATE TABLE bankroll (
  id_bankroll INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  capital_inicial DECIMAL(12,2) NOT NULL,
  es_publico BOOLEAN NOT NULL DEFAULT FALSE,
  limite_diario DECIMAL(12,2) NULL,
  limite_semanal DECIMAL(12,2) NULL,
  FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE partido (
  id_partido INT AUTO_INCREMENT PRIMARY KEY,
  deporte VARCHAR(50) NOT NULL,
  equipo_local VARCHAR(80) NOT NULL,
  equipo_visitante VARCHAR(80) NOT NULL,
  fecha DATETIME NOT NULL,
  resultado ENUM('LOCAL','EMPATE','VISITANTE') NULL
);

CREATE TABLE casa (
  id_casa INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL
);

CREATE TABLE apuesta (
  id_apuesta INT AUTO_INCREMENT PRIMARY KEY,
  id_bankroll INT NOT NULL,
  id_partido INT NOT NULL,
  id_casa INT NULL,
  pronostico ENUM('LOCAL','EMPATE','VISITANTE') NOT NULL,
  cuota DECIMAL(6,2) NOT NULL,
  monto DECIMAL(12,2) NOT NULL,
  estado ENUM('pendiente','ganada','perdida') NOT NULL DEFAULT 'pendiente',
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_bankroll) REFERENCES bankroll(id_bankroll),
  FOREIGN KEY (id_partido) REFERENCES partido(id_partido),
  FOREIGN KEY (id_casa) REFERENCES casa(id_casa)
);