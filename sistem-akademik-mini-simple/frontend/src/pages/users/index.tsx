import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";
import { api } from "@/lib/api";

export default function UsersPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("viewer");

  const [resetId, setResetId] = useState<number | null>(null);
  const [passwordBaru, setPasswordBaru] = useState("");

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push("/login"); return; }
    if (u.role !== "admin") { router.push("/dashboard"); return; }
    setUser(u);
    load();
  }, []);

  async function load() {
    const data = await api("/api/users");
    setList(data);
  }

  function resetForm() {
    setEditingId(null);
    setNama("");
    setEmail("");
    setPassword("");
    setRole("viewer");
  }

  async function handleSubmit(e: any) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api(`/api/users/${editingId}`, { method: "PUT", body: JSON.stringify({ nama, email, role }) });
      } else {
        await api("/api/users", { method: "POST", body: JSON.stringify({ nama, email, password, role }) });
      }
      resetForm();
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function handleEdit(u: any) {
    setEditingId(u.id);
    setNama(u.nama);
    setEmail(u.email);
    setRole(u.role);
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus user ini?")) return;
    try {
      await api(`/api/users/${id}`, { method: "DELETE" });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleReset(e: any) {
    e.preventDefault();
    await api(`/api/users/${resetId}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ password_baru: passwordBaru }),
    });
    setResetId(null);
    setPasswordBaru("");
    alert("Password berhasil direset");
  }

  if (!user) return null;

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <h2>User Management</h2>

        <div className="card" style={{ marginBottom: 16 }}>
          <h3>{editingId ? "Edit User" : "Tambah User"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Nama</label>
              <input value={nama} onChange={(e) => setNama(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {!editingId && (
              <div className="form-group">
                <label>Password</label>
                <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            )}
            <div className="form-group">
              <label>Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="admin">Admin</option>
                <option value="operator">Operator</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            {error && <p className="error-text">{error}</p>}
            <button className="btn" type="submit">{editingId ? "Simpan" : "Tambah"}</button>
            {editingId && (
              <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={resetForm}>Batal</button>
            )}
          </form>
        </div>

        {resetId && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3>Reset Password</h3>
            <form onSubmit={handleReset}>
              <div className="form-group">
                <label>Password Baru</label>
                <input type="password" minLength={6} value={passwordBaru} onChange={(e) => setPasswordBaru(e.target.value)} required />
              </div>
              <button className="btn" type="submit">Reset</button>
              <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => setResetId(null)}>Batal</button>
            </form>
          </div>
        )}

        <div className="card">
          <table>
            <thead>
              <tr><th>Nama</th><th>Email</th><th>Role</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <td>{u.nama}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <button className="btn" onClick={() => handleEdit(u)}>Edit</button>
                    <button className="btn btn-secondary" style={{ marginLeft: 6 }} onClick={() => setResetId(u.id)}>Reset Password</button>
                    <button className="btn btn-danger" style={{ marginLeft: 6 }} onClick={() => handleDelete(u.id)}>Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
