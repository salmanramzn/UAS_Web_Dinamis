import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: any) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ nama, email, password }),
      });
      setSuccess("Daftar berhasil, silakan login.");
      setTimeout(() => router.push("/login"), 1000);
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 400, marginTop: 60 }}>
      <div className="card">
        <h2>Daftar Akun</h2>
        <p style={{ fontSize: 14, color: "#666" }}>
          Akun baru otomatis dapat role <b>viewer</b>.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nama</label>
            <input value={nama} onChange={(e) => setNama(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password (min. 6 karakter)</label>
            <input
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="error-text">{error}</p>}
          {success && <p className="success-text">{success}</p>}

          <button className="btn" type="submit" style={{ width: "100%" }}>
            Daftar
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: 14 }}>
          Sudah punya akun? <Link href="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
