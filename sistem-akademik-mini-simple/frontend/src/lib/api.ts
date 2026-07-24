const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// helper fetch sederhana: otomatis tempel token JWT dan base URL backend
export async function api(path: string, options: any = {}) {
  const token = localStorage.getItem("token");
  const headers: any = token ? { Authorization: "Bearer " + token } : {};

  // kalau body-nya FormData (upload foto), jangan pasang Content-Type,
  // biar browser yang atur sendiri
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(API_URL + path, { ...options, headers });
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || "Terjadi kesalahan");
  return data;
}

export function fotoUrl(namaFile: string) {
  return API_URL + "/uploads/" + namaFile;
}
