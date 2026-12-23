"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { labelKelas, labelTingkat } from "@/lib/kelas";
import { Sekolah, Siswa } from "@/lib/types";
import { Button, Alert, Skeleton } from "@/components/ui";

export default function BiodataCetakPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-4xl mx-auto my-6" />}>
      <BiodataCetakView />
    </Suspense>
  );
}

function BiodataCetakView() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || searchParams.get("siswa_id");
  const router = useRouter();

  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [sekolah, setSekolah] = useState<Sekolah | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Opsi tanggal & tempat cetak manual (berbagi localStorage dengan cetak rapor)
  const tanggalParam = searchParams.get("tanggal") || "";
  const tempatParam = searchParams.get("tempat") || "";
  const [tanggalInput, setTanggalInput] = useState(tanggalParam);
  const [tempatInput, setTempatInput] = useState(tempatParam);
  const [tanggalTersimpan, setTanggalTersimpan] = useState("");
  const [tempatTersimpan, setTempatTersimpan] = useState("");

  useEffect(() => {
    const t = localStorage.getItem("rapor_tanggal_cetak") ?? "";
    const p = localStorage.getItem("rapor_tempat_cetak") ?? "";
    setTanggalTersimpan(t);
    setTempatTersimpan(p);
    if (!tanggalParam) setTanggalInput(t);
    if (!tempatParam) setTempatInput(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function terapkanTanggalManual() {
    if (tanggalInput) localStorage.setItem("rapor_tanggal_cetak", tanggalInput);
    else localStorage.removeItem("rapor_tanggal_cetak");
    if (tempatInput) localStorage.setItem("rapor_tempat_cetak", tempatInput);
    else localStorage.removeItem("rapor_tempat_cetak");
    setTanggalTersimpan(tanggalInput);
    setTempatTersimpan(tempatInput);

    const params = new URLSearchParams(searchParams.toString());
    if (tanggalInput) params.set("tanggal", tanggalInput); else params.delete("tanggal");
    if (tempatInput) params.set("tempat", tempatInput); else params.delete("tempat");
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  }

  const tanggalManualAktif = tanggalParam || tanggalTersimpan || null;
  const tempatManualAktif = tempatParam || tempatTersimpan || null;

  const muat = useCallback(() => {
    if (!id) return;
    Promise.all([
      api.get<Siswa>(`/siswa/${id}`),
      api.get<Sekolah>("/sekolah"),
    ])
      .then(([resSiswa, resSekolah]) => {
        setSiswa(resSiswa.data);
        setSekolah(resSekolah.data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        const pesan = (err as { response?: { data?: { message?: string } } })?.response?.data;
        setError(pesan?.message ?? "Gagal memuat data biodata siswa.");
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  function formatTanggal(tglStr: string | null | undefined): string {
    if (!tglStr) return "-";
    const d = new Date(tglStr);
    if (isNaN(d.getTime())) return tglStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  const ttl = [siswa?.tempat_lahir, formatTanggal(siswa?.tanggal_lahir)]
    .filter(Boolean)
    .join(", ") || "-";

  const jk =
    siswa?.jenis_kelamin === "L"
      ? "Laki-laki"
      : siswa?.jenis_kelamin === "P"
      ? "Perempuan"
      : "-";

  const alamatOrtu = siswa?.alamat_ortu || siswa?.alamat || "-";
  const noTelpOrtu =
    siswa?.no_wa_ayah || siswa?.no_telp_ibu || siswa?.no_telp || "-";

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @page {
              size: A4 portrait;
              margin: 1.5cm 1.8cm;
            }
            * { box-sizing: border-box; }
            body.raport {
              font-family: "Times New Roman", Times, serif;
              font-size: 14px;
              color: #000;
              margin: 0;
              padding: 0;
            }
            @media print {
              .no-print { display: none !important; }
              body { background: #fff !important; margin: 0 !important; }
              .cetak-wrap { padding: 0 !important; background: #fff !important; box-shadow: none !important; border: none !important; margin: 0 !important; max-width: 100% !important; }
              table.biodata tr {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
            }

            .lembar {
              width: 100%;
              max-width: 210mm;
              margin: 0 auto;
              padding: 10px 4px;
              font-family: "Times New Roman", Times, serif;
              font-size: 14px;
              color: #000;
              line-height: 1.35;
            }

            .kop-judul {
              text-align: center;
              margin-bottom: 18px;
            }
            .kop-judul .arab-besar {
              font-size: 18px;
              font-weight: bold;
              direction: rtl;
              margin-bottom: 4px;
            }
            .kop-judul .judul-utama {
              font-size: 15px;
              font-weight: bold;
              letter-spacing: 0.3px;
            }

            table.biodata {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 16px;
            }
            table.biodata td {
              padding: 3px 4px;
              font-size: 14px;
              vertical-align: top;
              border: none;
              line-height: 1.35;
            }
            table.biodata td.isi {
              width: 40%;
              text-align: right;
              padding-right: 10px;
              font-weight: normal;
            }
            table.biodata td.titik {
              width: 1%;
              white-space: nowrap;
              text-align: center;
              color: #000;
            }
            table.biodata td.label-id {
              width: 24%;
              text-align: right;
              padding-left: 18px;
              padding-right: 14px;
              font-style: normal;
              font-weight: normal;
              color: #000;
              white-space: nowrap;
            }
            table.biodata td.label-id.section-head {
              font-weight: bold;
            }
            table.biodata td.label-ar {
              width: 18%;
              direction: rtl;
              text-align: right;
              font-size: 15.5px;
              font-weight: normal;
              padding-left: 8px;
              padding-right: 6px;
              white-space: nowrap;
            }
            table.biodata td.no {
              width: 1%;
              text-align: right;
              direction: rtl;
              color: #000;
              white-space: nowrap;
              padding-left: 2px;
            }

            .footer-biodata {
              margin-top: 32px;
              display: flex;
              align-items: flex-start;
              justify-content: space-between;
              padding: 0 26px 0 4px;
            }
            .footer-biodata .ttd-blok {
              font-size: 13.5px;
              line-height: 1.4;
            }
            .footer-biodata .ttd-blok .tanggal {
              margin-bottom: 2px;
            }
            .footer-biodata .ttd-blok .jabatan {
              margin-bottom: 52px;
            }
            .footer-biodata .ttd-blok .ar-inline {
              direction: rtl;
              unicode-bidi: isolate;
              margin-left: 6px;
            }
            .footer-biodata .ttd-blok .nama {
              font-weight: normal;
              text-decoration: underline;
            }
            .footer-biodata .ttd-blok .nip {
              font-size: 11.5px;
              margin-top: 2px;
            }

            .foto-siswa-box {
              width: 96px;
              height: 124px;
              border: 1px solid #000;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              flex-shrink: 0;
              margin-top: 8px;
            }
            .foto-siswa-box img {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
          `,
        }}
      />

      {/* Toolbar Print No-Print */}
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            ← Kembali
          </Button>
          <p className="text-sm text-slate-600 font-medium">
            Pratinjau Biodata Peserta Didik — {siswa?.nama ?? "Memuat…"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={tanggalInput}
              onChange={(e) => setTanggalInput(e.target.value)}
              onClick={(e) => { try { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); } catch { /* diabaikan */ } }}
              className="px-2 py-1.5 text-sm glass-input rounded-lg focus:ring-2 focus:ring-emerald-500"
              title="Tanggal cetak — tersimpan sebagai default (berbagi dengan cetak rapor)"
            />
            <input
              type="text"
              value={tempatInput}
              onChange={(e) => setTempatInput(e.target.value)}
              placeholder="Tempat (mis. Cimahi)"
              className="w-36 px-2 py-1.5 text-sm glass-input rounded-lg focus:ring-2 focus:ring-emerald-500"
              title="Tempat penerbitan — tersimpan sebagai default (berbagi dengan cetak rapor)"
            />
            <Button
              type="button"
              variant="outline"
              onClick={terapkanTanggalManual}
              title="Simpan tanggal & tempat sebagai default permanen"
            >
              Terapkan
            </Button>
          </div>
          {siswa && (
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/rapor-cetak?siswa_id=${siswa.id}`)}
            >
              Cetak Rapor
            </Button>
          )}
          <Button onClick={() => window.print()}>
            Cetak / Simpan sebagai PDF
          </Button>
        </div>
      </div>

      <div className="cetak-wrap bg-white shadow-xl border border-slate-200 max-w-[210mm] mx-auto my-6 p-8 print:p-0 print:border-none print:shadow-none print:my-0">
        {loading && id ? (
          <Skeleton className="h-96 w-full" />
        ) : !id ? (
          <div className="py-10">
            <Alert variant="danger">
              Parameter id siswa tidak ditemukan. Silakan buka melalui menu Data Siswa atau Cetak Rapor.
            </Alert>
          </div>
        ) : error ? (
          <div className="py-10">
            <Alert variant="danger" onClose={() => setError(null)}>
              {error}
            </Alert>
          </div>
        ) : siswa && sekolah ? (
          <div className="lembar">
            <div className="kop-judul">
              <div className="arab-besar">معلومات حول المتعلمين الذاتي</div>
              <div className="judul-utama">KETERANGAN/BIODATA PESERTA DIDIK</div>
            </div>

            <table className="biodata">
              <tbody>
                <tr>
                  <td className="isi">{siswa.nama || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nama Peserta Didik</td>
                  <td className="label-ar">اسم الطالب/الطالبة</td>
                  <td className="no">1.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.nis || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nomor Induk</td>
                  <td className="label-ar">رقم دفتر القيد</td>
                  <td className="no">2.</td>
                </tr>
                <tr>
                  <td className="isi">{ttl}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Tempat Tanggal Lahir</td>
                  <td className="label-ar">تاريخ الميلاد</td>
                  <td className="no">3.</td>
                </tr>
                <tr>
                  <td className="isi">{jk}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Jenis Kelamin</td>
                  <td className="label-ar">جنس</td>
                  <td className="no">4.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.agama || "Islam"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Agama</td>
                  <td className="label-ar">دين</td>
                  <td className="no">5.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.status_anak || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Status dalam Keluarga</td>
                  <td className="label-ar">مركز في الأسرة</td>
                  <td className="no">6.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.anak_ke || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Anak Ke</td>
                  <td className="label-ar">ترتيب الأولاد</td>
                  <td className="no">7.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.alamat || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Alamat Peserta Didik</td>
                  <td className="label-ar">عنوان الطالب/الطالبة</td>
                  <td className="no">8.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.no_telp || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nomor Telpon</td>
                  <td className="label-ar">تلفون</td>
                  <td className="no">9.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.sekolah_asal || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Sekolah Asal</td>
                  <td className="label-ar">أصل المدرسة</td>
                  <td className="no">10.</td>
                </tr>
                <tr>
                  <td className="isi" />
                  <td className="titik" />
                  <td className="label-id section-head">Diterima di sekolah ini</td>
                  <td className="label-ar">يقبل في هذا المدرسة</td>
                  <td className="no">11.</td>
                </tr>
                <tr>
                  <td className="isi">
                    {siswa.kelas_rombel
                      ? `${labelKelas(siswa.kelas_rombel.nama)} (${labelTingkat(siswa.kelas_rombel.tingkat)})`
                      : siswa.diterima_kelas || "-"}
                  </td>
                  <td className="titik">:</td>
                  <td className="label-id">Di kelas</td>
                  <td className="label-ar">في القسم</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{formatTanggal(siswa.diterima_tanggal)}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Pada Tanggal</td>
                  <td className="label-ar">تاريخ</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi" />
                  <td className="titik" />
                  <td className="label-id section-head">Nama Orang Tua</td>
                  <td className="label-ar">اسم الوالدين</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{siswa.nama_ayah || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Ayah</td>
                  <td className="label-ar">الأب</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{siswa.nama_ibu || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Ibu</td>
                  <td className="label-ar">الأم</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{alamatOrtu}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Alamat Orang Tua</td>
                  <td className="label-ar">عنوان الوالدين</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{noTelpOrtu}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nomor Telpon</td>
                  <td className="label-ar">تلفون</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi" />
                  <td className="titik" />
                  <td className="label-id section-head">Pekerjaan Orang Tua</td>
                  <td className="label-ar">وظيفة الوالدين</td>
                  <td className="no">12.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.profesi_ayah || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Ayah</td>
                  <td className="label-ar">الأب</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{siswa.profesi_ibu || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Ibu</td>
                  <td className="label-ar">الأم</td>
                  <td className="no" />
                </tr>
                <tr>
                  <td className="isi">{siswa.nama_wali || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nama Wali</td>
                  <td className="label-ar">اسم الولي</td>
                  <td className="no">13.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.alamat_wali || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Alamat Wali</td>
                  <td className="label-ar">عنوان الولي</td>
                  <td className="no">14.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.no_telp_wali || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Nomor Telpon</td>
                  <td className="label-ar">تلفون</td>
                  <td className="no">15.</td>
                </tr>
                <tr>
                  <td className="isi">{siswa.pekerjaan_wali || "-"}</td>
                  <td className="titik">:</td>
                  <td className="label-id">Pekerjaan Wali</td>
                  <td className="label-ar">وظيفة الولي</td>
                  <td className="no">16.</td>
                </tr>
              </tbody>
            </table>

            <div className="footer-biodata">
              <div className="ttd-blok">
                <div className="tanggal">
                  {tempatManualAktif || sekolah.kota_kabupaten || "Cimahi"},{" "}
                  {tanggalManualAktif
                    ? formatTanggal(tanggalManualAktif)
                    : new Date().toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                  {(tempatManualAktif || sekolah.kota_kabupaten || "Cimahi").toLowerCase().includes("cimahi") ? (
                    <span className="ar-inline">جماهى</span>
                  ) : null}
                </div>
                <div className="jabatan">
                  Kepala Sekolah <span className="ar-inline">رئيس المدرسة</span>
                </div>
                <div className="nama">Dewi Andriani S.Pd., Gr.</div>
                {sekolah.nip_kepala_sekolah ? (
                  <div className="nip">NIP. {sekolah.nip_kepala_sekolah}</div>
                ) : null}
              </div>
              <div className="foto-siswa-box">
                {siswa.foto ? (
                  <img
                    src={siswa.foto.startsWith("http") ? siswa.foto : `/storage/${siswa.foto}`}
                    alt="Foto Siswa"
                  />
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
