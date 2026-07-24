import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";
import { api, fotoUrl } from "@/lib/api";

export default function MahasiswaFormPage() {
  const router = useRouter();
  const id = router.query.id as string | undefined;

  const [user, setUser] = useState<any>(null);
  const [prodiList, setProdiList] = useState<any[]>([]);
  const [nim, setNim] = useState("");
  const [nama, setNama] = useState("");
  const [prodiId, setProdiId] = useState("");
  const [angkatan, setAngkatan] = useState("");
  const [fotoLama, setFotoLama] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push("/login"); return; }
    if (u.role !== "admin" && u.role !== "operator") { router.push("/dashboard"); return; }
    setUser(u);
    api("/api/prodi").then(setProdiList);
  }, []);

  useEffect(() => {
    if (!id) return;
    api(`/api/mahasiswa/${id}`).then((m) => {
      setNim(m.nim);
      setNama(m.nama);
      setProdiId(String(m.prodi_id));
      setAngkatan(String(m.angkatan));
      setFotoLama(m.foto);
    });
  }, [id]);

  async function handleSubmit(e: any) {
    e.preventDefault();
    setError("");
    try {
      let mahasiswaId = id;
      const payload = { nim, nama, prodi_id: prodiId, angkatan };

      if (id) {
        await api(`/api/mahasiswa/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        const hasil = await api("/api/mahasiswa", { method: "POST", body: JSON.stringify(payload) });
        mahasiswaId = hasil.id;
      }

      // upload foto dilakukan terpisah setelah data mahasiswa tersimpan
      if (fotoFile) {
        const formData = new FormData();
        formData.append("foto", fotoFile);
        await api(`/api/mahasiswa/${mahasiswaId}/foto`, { method: "POST", body: formData });
      }

      router.push("/mahasiswa");
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (!user) return null;

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <div className="card" style={{ maxWidth: 500 }}>
          <h2>{id ? "Edit Mahasiswa" : "Tambah Mahasiswa"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>NIM</label>
              <input value={nim} onChange={(e) => setNim(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Nama</label>
              <input value={nama} onChange={(e) => setNama(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Prodi</label>
              <select value={prodiId} onChange={(e) => setProdiId(e.target.value)} required>
                <option value="">-- Pilih Prodi --</option>
                {prodiList.map((p) => (
                  <option key={p.id} value={p.id}>{p.nama_prodi}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Angkatan</label>
              <input type="number" value={angkatan} onChange={(e) => setAngkatan(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Foto (JPG/PNG/WEBP, maks 2MB)</label>
              {fotoLama && <img src={fotoUrl(fotoLama)} className="foto-thumb" style={{ width: 80, height: 80, display: "block", marginBottom: 8 }} />}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFotoFile(e.target.files?.[0] || null)} />
            </div>

            {error && <p className="error-text">{error}</p>}

            <button className="btn" type="submit">Simpan</button>
            <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => router.push("/mahasiswa")}>
              Batal
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
