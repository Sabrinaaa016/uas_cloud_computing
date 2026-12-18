/** 5 bucket wajib sesuai soal UAS, beserta contoh struktur folder awal. */
export interface DefaultBucket {
  name: string;
  description: string;
  folders: string[];
}

export const DEFAULT_BUCKETS: DefaultBucket[] = [
  {
    name: "bucket-akademik",
    description: "Penyimpanan data mahasiswa",
    folders: ["Data_Mahasiswa", "Data_Nilai", "Kartu_Rencana_Studi", "Transkrip_Nilai"],
  },
  {
    name: "bucket-dosen",
    description: "Penyimpanan data dosen",
    folders: ["Data_Dosen", "RPS", "Materi_Pengajaran"],
  },
  {
    name: "bucket-materi",
    description: "Penyimpanan materi perkuliahan",
    folders: ["Modul_Kuliah", "Slide_Presentasi", "Latihan_Soal"],
  },
  {
    name: "bucket-administrasi",
    description: "Dokumen administrasi",
    folders: ["Surat_Masuk", "Surat_Keluar", "Keuangan"],
  },
  {
    name: "bucket-arsip",
    description: "Penyimpanan arsip akademik",
    folders: ["Arsip_2024", "Arsip_2025", "Arsip_Lama"],
  },
];
