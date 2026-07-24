import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";
import { api } from "@/lib/api";

export default function ProdiPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [kodeProdi, setKodeProdi] = useState("");
  const [namaProdi, setNamaProdi] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push("/login"); return; }
    setUser(u);
    load();
  }, []);

  async function load() {
    const data = await api("/api/prodi");
    setList(data);
  }

  function resetForm() {
    setKodeProdi("");
    setNamaProdi("");
    setEditingId(null);
  }

  async function handleSubmit(e: any) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api(`/api/prodi/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({ kode_prodi: kodeProdi, nama_prodi: namaProdi }),
        });
      } else {
        await api("/api/prodi", {
          method: "POST",
          body: JSON.stringify({ kode_prodi: kodeProdi, nama_prodi: namaProdi }),
        });
      }
      resetForm();
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function handleEdit(p: any) {
    setEditingId(p.id);
    setKodeProdi(p.kode_prodi);
    setNamaProdi(p.nama_prodi);
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus prodi ini?")) return;
    await api(`/api/prodi/${id}`, { method: "DELETE" });
    load();
  }

  if (!user) return null;

  const bolehEdit = user.role === "admin" || user.role === "operator";
  const bolehHapus = user.role === "admin";

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <h2>Data Program Studi</h2>

        {bolehEdit && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3>{editingId ? "Edit Prodi" : "Tambah Prodi"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Kode Prodi</label>
                <input value={kodeProdi} onChange={(e) => setKodeProdi(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Nama Prodi</label>
                <input value={namaProdi} onChange={(e) => setNamaProdi(e.target.value)} required />
              </div>
              {error && <p className="error-text">{error}</p>}
              <button className="btn" type="submit">
                {editingId ? "Simpan" : "Tambah"}
              </button>
              {editingId && (
                <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={resetForm}>
                  Batal
                </button>
              )}
            </form>
          </div>
        )}

        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Prodi</th>
                {(bolehEdit || bolehHapus) && <th>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>{p.kode_prodi}</td>
                  <td>{p.nama_prodi}</td>
                  {(bolehEdit || bolehHapus) && (
                    <td>
                      {bolehEdit && <button className="btn" onClick={() => handleEdit(p)}>Edit</button>}
                      {bolehHapus && (
                        <button className="btn btn-danger" style={{ marginLeft: 6 }} onClick={() => handleDelete(p.id)}>
                          Hapus
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
