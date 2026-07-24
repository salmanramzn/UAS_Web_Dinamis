import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import { pool } from "./db";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "rahasia123";

// folder untuk simpan foto mahasiswa, bisa diakses lewat /uploads/nama-file.jpg
const uploadFolder = path.join(__dirname, "..", "uploads");
app.use("/uploads", express.static(uploadFolder));

// ================================================================
// MIDDLEWARE SEDERHANA
// ================================================================

// cek apakah request punya token JWT yang valid (harus sudah login)
function auth(req: any, res: any, next: any) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "Belum login" });

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Token salah atau sudah kadaluarsa" });
  }
}

// cek apakah role user termasuk yang diizinkan, dipakai SETELAH auth()
// contoh pakai: cekRole("admin", "operator")
function cekRole(...roleYangBoleh: string[]) {
  return (req: any, res: any, next: any) => {
    if (!roleYangBoleh.includes(req.user.role)) {
      return res.status(403).json({ message: "Role kamu tidak punya akses ini" });
    }
    next();
  };
}

// pengaturan upload foto: hanya jpg/png/webp, maksimal 2MB
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadFolder,
    filename: (_req, file, cb) => {
      const namaUnik = Date.now() + path.extname(file.originalname);
      cb(null, namaUnik);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const tipeDiizinkan = ["image/jpeg", "image/png", "image/webp"];
    cb(null, tipeDiizinkan.includes(file.mimetype));
  },
});

// ================================================================
// AUTH: register, login, cek user login
// ================================================================

app.post("/api/auth/register", async (req, res) => {
  const { nama, email, password } = req.body;
  if (!nama || !email || !password) {
    return res.status(400).json({ message: "Nama, email, dan password wajib diisi" });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    // akun yang daftar sendiri otomatis dapat role "viewer"
    await pool.execute(
      "INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, 'viewer')",
      [nama, email, passwordHash]
    );
    res.json({ message: "Daftar berhasil, silakan login" });
  } catch (err) {
    res.status(400).json({ message: "Email sudah dipakai" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  const [rows]: any = await pool.execute("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0];
  if (!user) return res.status(401).json({ message: "Email atau password salah" });

  const passwordCocok = await bcrypt.compare(password, user.password);
  if (!passwordCocok) return res.status(401).json({ message: "Email atau password salah" });

  const token = jwt.sign(
    { id: user.id, nama: user.nama, role: user.role },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  res.json({
    token,
    user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
  });
});

app.get("/api/auth/me", auth, async (req: any, res) => {
  const [rows]: any = await pool.execute(
    "SELECT id, nama, email, role FROM users WHERE id = ?",
    [req.user.id]
  );
  res.json(rows[0]);
});

// ================================================================
// PRODI
// ================================================================

app.get("/api/prodi", auth, async (_req, res) => {
  const [rows] = await pool.execute("SELECT * FROM prodi ORDER BY nama_prodi");
  res.json(rows);
});

// admin & operator boleh tambah/edit prodi
app.post("/api/prodi", auth, cekRole("admin", "operator"), async (req, res) => {
  const { kode_prodi, nama_prodi } = req.body;
  if (!kode_prodi || !nama_prodi) {
    return res.status(400).json({ message: "Kode dan nama prodi wajib diisi" });
  }
  const [result]: any = await pool.execute(
    "INSERT INTO prodi (kode_prodi, nama_prodi) VALUES (?, ?)",
    [kode_prodi, nama_prodi]
  );
  res.json({ id: result.insertId });
});

app.put("/api/prodi/:id", auth, cekRole("admin", "operator"), async (req, res) => {
  const { kode_prodi, nama_prodi } = req.body;
  await pool.execute("UPDATE prodi SET kode_prodi = ?, nama_prodi = ? WHERE id = ?", [
    kode_prodi,
    nama_prodi,
    req.params.id,
  ]);
  res.json({ message: "Prodi berhasil diubah" });
});

// hanya admin yang boleh hapus
app.delete("/api/prodi/:id", auth, cekRole("admin"), async (req, res) => {
  await pool.execute("DELETE FROM prodi WHERE id = ?", [req.params.id]);
  res.json({ message: "Prodi berhasil dihapus" });
});

// ================================================================
// MAHASISWA (dengan search, filter prodi/angkatan, dan pagination)
// ================================================================

app.get("/api/mahasiswa", auth, async (req, res) => {
  const search = (req.query.search as string) || "";
  const prodiId = req.query.prodi_id as string;
  const angkatan = req.query.angkatan as string;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  // klausa WHERE dibangun bertahap karena filter prodi & angkatan sifatnya opsional
  let where = "WHERE (m.nim LIKE ? OR m.nama LIKE ?)";
  const params: any[] = [`%${search}%`, `%${search}%`];

  if (prodiId) {
    where += " AND m.prodi_id = ?";
    params.push(prodiId);
  }
  if (angkatan) {
    where += " AND m.angkatan = ?";
    params.push(angkatan);
  }

  const [rows] = await pool.execute(
    `SELECT m.*, p.nama_prodi FROM mahasiswa m
     LEFT JOIN prodi p ON p.id = m.prodi_id
     ${where} ORDER BY m.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [countRows]: any = await pool.execute(
    `SELECT COUNT(*) as total FROM mahasiswa m ${where}`,
    params
  );

  res.json({
    data: rows,
    page,
    totalData: countRows[0].total,
    totalHalaman: Math.ceil(countRows[0].total / limit),
  });
});

app.get("/api/mahasiswa/:id", auth, async (req, res) => {
  const [rows]: any = await pool.execute(
    `SELECT m.*, p.nama_prodi FROM mahasiswa m
     LEFT JOIN prodi p ON p.id = m.prodi_id WHERE m.id = ?`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ message: "Mahasiswa tidak ditemukan" });
  res.json(rows[0]);
});

app.post("/api/mahasiswa", auth, cekRole("admin", "operator"), async (req, res) => {
  const { nim, nama, prodi_id, angkatan } = req.body;
  if (!nim || !nama || !prodi_id || !angkatan) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }
  try {
    const [result]: any = await pool.execute(
      "INSERT INTO mahasiswa (nim, nama, prodi_id, angkatan) VALUES (?, ?, ?, ?)",
      [nim, nama, prodi_id, angkatan]
    );
    res.json({ id: result.insertId });
  } catch (err) {
    res.status(400).json({ message: "NIM sudah terdaftar" });
  }
});

app.put("/api/mahasiswa/:id", auth, cekRole("admin", "operator"), async (req, res) => {
  const { nim, nama, prodi_id, angkatan } = req.body;
  await pool.execute(
    "UPDATE mahasiswa SET nim = ?, nama = ?, prodi_id = ?, angkatan = ? WHERE id = ?",
    [nim, nama, prodi_id, angkatan, req.params.id]
  );
  res.json({ message: "Mahasiswa berhasil diubah" });
});

// hanya admin yang boleh hapus data mahasiswa
app.delete("/api/mahasiswa/:id", auth, cekRole("admin"), async (req, res) => {
  await pool.execute("DELETE FROM mahasiswa WHERE id = ?", [req.params.id]);
  res.json({ message: "Mahasiswa berhasil dihapus" });
});

// upload foto, dikirim terpisah dari data teks (pakai form-data, bukan JSON)
app.post(
  "/api/mahasiswa/:id/foto",
  auth,
  cekRole("admin", "operator"),
  upload.single("foto"),
  async (req: any, res) => {
    if (!req.file) return res.status(400).json({ message: "File foto wajib diupload" });
    await pool.execute("UPDATE mahasiswa SET foto = ? WHERE id = ?", [
      req.file.filename,
      req.params.id,
    ]);
    res.json({ message: "Foto berhasil diupload", foto: req.file.filename });
  }
);

// ================================================================
// USERS (khusus admin): kelola akun + reset password
// ================================================================

app.get("/api/users", auth, cekRole("admin"), async (_req, res) => {
  const [rows] = await pool.execute("SELECT id, nama, email, role FROM users");
  res.json(rows);
});

app.post("/api/users", auth, cekRole("admin"), async (req, res) => {
  const { nama, email, password, role } = req.body;
  if (!nama || !email || !password || !role) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const [result]: any = await pool.execute(
      "INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, ?)",
      [nama, email, passwordHash, role]
    );
    res.json({ id: result.insertId });
  } catch (err) {
    res.status(400).json({ message: "Email sudah dipakai" });
  }
});

app.put("/api/users/:id", auth, cekRole("admin"), async (req, res) => {
  const { nama, email, role } = req.body;
  await pool.execute("UPDATE users SET nama = ?, email = ?, role = ? WHERE id = ?", [
    nama,
    email,
    role,
    req.params.id,
  ]);
  res.json({ message: "User berhasil diubah" });
});

app.delete("/api/users/:id", auth, cekRole("admin"), async (req: any, res) => {
  // admin tidak boleh hapus akunnya sendiri, supaya sistem tidak kehilangan admin
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ message: "Tidak bisa menghapus akun sendiri" });
  }
  await pool.execute("DELETE FROM users WHERE id = ?", [req.params.id]);
  res.json({ message: "User berhasil dihapus" });
});

// admin reset password user tertentu
app.post("/api/users/:id/reset-password", auth, cekRole("admin"), async (req, res) => {
  const { password_baru } = req.body;
  if (!password_baru || password_baru.length < 6) {
    return res.status(400).json({ message: "Password baru minimal 6 karakter" });
  }
  const passwordHash = await bcrypt.hash(password_baru, 10);
  await pool.execute("UPDATE users SET password = ? WHERE id = ?", [
    passwordHash,
    req.params.id,
  ]);
  res.json({ message: "Password berhasil direset" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));
