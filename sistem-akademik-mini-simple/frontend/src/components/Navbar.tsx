import Link from "next/link";
import { logout } from "@/lib/auth";

// navbar dipakai di semua halaman setelah login
export default function Navbar({ user }: { user: any }) {
  return (
    <nav className="navbar">
      <div>
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/prodi">Prodi</Link>
        <Link href="/mahasiswa">Mahasiswa</Link>
        {user.role === "admin" && <Link href="/users">User</Link>}
      </div>
      <div>
        {user.nama} <span className="role-badge">{user.role}</span>
        <button className="btn btn-secondary" style={{ marginLeft: 12 }} onClick={logout}>
          Logout
        </button>
      </div>
    </nav>
  );
}
