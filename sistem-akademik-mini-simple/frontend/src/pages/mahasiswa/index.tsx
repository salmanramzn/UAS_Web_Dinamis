import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";
import { api, fotoUrl } from "@/lib/api";

export default function MahasiswaPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [prodiList, setProdiList] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalHalaman, setTotalHalaman] = useState(1);

  const [search, setSearch] = useState("");
  const [prodiId, setProdiId] = useState("");
  const [angkatan, setAngkatan] = useState("");

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push("/login"); return; }
    setUser(u);
    api("/api/prodi").then(setProdiList);
  }, []);

  useEffect(() => {
    if (!user) return;
    load();
  }, [user, page, prodiId, angkatan]);

  async function load() {
    const q = new URLSearchParams({ search, page: String(page), limit: "10" });
    if (prodiId) q.set("prodi_id", prodiId);
    if (angkatan) q.set("angkatan", angkatan);

    const result = await api(`/api/mahasiswa?${q.toString()}`);
    setList(result.data);
    setTotalHalaman(result.totalHalaman);
  }

  function handleSearch(e: any) {
    e.preventDefault();
    setPage(1);
    load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus mahasiswa ini?")) return;
    await api(`/api/mahasiswa/${id}`, { method: "DELETE" });
    load();
  }

  if (!user) return null;

  const bolehEdit = user.role === "admin" || user.role === "operator";
  const bolehHapus = user.role === "admin";

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2>Data Mahasiswa</h2>
          {bolehEdit && (
            <Link href="/mahasiswa/form" className="btn">+ Tambah Mahasiswa</Link>
          )}
        </div>

        <div className="card">
          <form className="toolbar" onSubmit={handleSearch}>
            <input placeholder="Cari NIM atau nama..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={prodiId} onChange={(e) => { setProdiId(e.target.value); setPage(1); }}>
              <option value="">Semua Prodi</option>
              {prodiList.map((p) => (
                <option key={p.id} value={p.id}>{p.nama_prodi}</option>
              ))}
            </select>
            <input
              placeholder="Angkatan"
              style={{ width: 140 }}
              value={angkatan}
              onChange={(e) => { setAngkatan(e.target.value); setPage(1); }}
            />
            <button className="btn" type="submit">Cari</button>
          </form>

          <table>
            <thead>
              <tr>
                <th>Foto</th>
                <th>NIM</th>
                <th>Nama</th>
                <th>Prodi</th>
                <th>Angkatan</th>
                {(bolehEdit || bolehHapus) && <th>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td>{m.foto ? <img src={fotoUrl(m.foto)} className="foto-thumb" /> : <div className="foto-thumb" />}</td>
                  <td>{m.nim}</td>
                  <td>{m.nama}</td>
                  <td>{m.nama_prodi || "-"}</td>
                  <td>{m.angkatan}</td>
                  {(bolehEdit || bolehHapus) && (
                    <td>
                      {bolehEdit && <Link href={`/mahasiswa/form?id=${m.id}`} className="btn">Edit</Link>}
                      {bolehHapus && (
                        <button className="btn btn-danger" style={{ marginLeft: 6 }} onClick={() => handleDelete(m.id)}>
                          Hapus
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {list.length === 0 && (
                <tr><td colSpan={6}>Tidak ada data.</td></tr>
              )}
            </tbody>
          </table>

          <div className="pagination">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </button>
            <span>Halaman {page} dari {totalHalaman}</span>
            <button className="btn btn-secondary" disabled={page >= totalHalaman} onClick={() => setPage(page + 1)}>
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
