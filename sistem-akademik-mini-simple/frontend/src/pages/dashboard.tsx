import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  // setiap halaman yang butuh login cukup cek localStorage seperti ini
  useEffect(() => {
    const u = getUser();
    if (!u) {
      router.push("/login");
      return;
    }
    setUser(u);
  }, []);

  if (!user) return null;

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <div className="card">
          <h2>Selamat datang, {user.nama}</h2>
          <p>
            Anda login sebagai <b>{user.role}</b>.
          </p>
          <ul>
            <li><b>Admin</b>: CRUD mahasiswa, prodi, user, reset password, hapus data.</li>
            <li><b>Operator</b>: tambah/edit mahasiswa &amp; prodi, tidak bisa hapus atau kelola user.</li>
            <li><b>Viewer</b>: hanya lihat data, search, filter, dan pagination.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
