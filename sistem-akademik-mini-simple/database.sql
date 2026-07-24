-- =========================================================
-- Sistem Akademik Mini - Struktur Database & Contoh Data
-- =========================================================

CREATE DATABASE IF NOT EXISTS akademik_mini;
USE akademik_mini;

-- -------------------------
-- Tabel prodi
-- -------------------------
CREATE TABLE IF NOT EXISTS prodi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_prodi VARCHAR(20) NOT NULL UNIQUE,
  nama_prodi VARCHAR(100) NOT NULL
);

-- -------------------------
-- Tabel mahasiswa (relasi ke prodi)
-- -------------------------
CREATE TABLE IF NOT EXISTS mahasiswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nim VARCHAR(20) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  prodi_id INT NOT NULL,
  angkatan YEAR NOT NULL,
  foto VARCHAR(255) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mahasiswa_prodi FOREIGN KEY (prodi_id) REFERENCES prodi(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- -------------------------
-- Tabel users (akun sistem)
-- -------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'operator', 'viewer') NOT NULL DEFAULT 'viewer',
  reset_token VARCHAR(255) DEFAULT NULL,
  reset_token_expired_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================================================
-- Contoh data
-- =========================================================

INSERT INTO prodi (kode_prodi, nama_prodi) VALUES
  ('IF', 'Informatika'),
  ('SI', 'Sistem Informasi'),
  ('TE', 'Teknik Elektro');

INSERT INTO mahasiswa (nim, nama, prodi_id, angkatan) VALUES
  ('2023001', 'Ahmad Fauzan', 1, 2023),
  ('2023002', 'Siti Nurhaliza', 1, 2023),
  ('2022010', 'Budi Santoso', 2, 2022),
  ('2021005', 'Dewi Lestari', 3, 2021);

-- 3 akun demo wajib: admin, operator, viewer
-- Password ketiganya sama: "password123"
-- Hash di bawah ini dibuat dengan bcrypt (10 rounds).
INSERT INTO users (nama, email, password, role) VALUES
  ('Admin Utama', 'admin@kampus.ac.id', '$2a$10$R/h4rCMzrhfY83qWANR3y.jDhFIWzCkf0msA3dIuHXrUnrbo2T8hG', 'admin'),
  ('Operator Prodi', 'operator@kampus.ac.id', '$2a$10$R/h4rCMzrhfY83qWANR3y.jDhFIWzCkf0msA3dIuHXrUnrbo2T8hG', 'operator'),
  ('Viewer Umum', 'viewer@kampus.ac.id', '$2a$10$R/h4rCMzrhfY83qWANR3y.jDhFIWzCkf0msA3dIuHXrUnrbo2T8hG', 'viewer');
