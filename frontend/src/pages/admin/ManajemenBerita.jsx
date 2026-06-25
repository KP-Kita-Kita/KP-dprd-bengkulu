import { useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import useCrudManager from '../../hooks/useCrudManager';
import { formatDate } from '../../utils/formatDate';
import { FaPlus, FaEdit, FaTrash, FaNewspaper, FaSave } from 'react-icons/fa';

const INITIAL_FORM = { judul: '', konten: '', kategori: 'umum', is_published: true };

export default function ManajemenBerita() {
  const [gambar, setGambar] = useState(null);

  const crud = useCrudManager({
    endpoint: '/berita?limit=100&admin=true',
    initialForm: INITIAL_FORM,
    mapEditItem: (item) => ({ judul: item.judul, konten: item.konten, kategori: item.kategori || 'umum', is_published: item.is_published }),
  });

  const onOpenCreate = () => { setGambar(null); crud.openCreate(); };
  const onOpenEdit = (item) => { setGambar(null); crud.openEdit(item); };

  const onSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('judul', crud.form.judul);
    fd.append('konten', crud.form.konten);
    fd.append('kategori', crud.form.kategori);
    fd.append('is_published', crud.form.is_published);
    if (gambar) fd.append('gambar', gambar);
    await crud.handleSubmit(fd, { isMultipart: true });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Manajemen Berita</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola berita dan kegiatan DPRD.</p>
        </div>
        <button onClick={onOpenCreate} className="btn-primary gap-2"><FaPlus /> Tambah Berita</button>
      </div>

      {crud.loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-4 font-semibold text-gray-600">Judul</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Kategori</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Status</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Tanggal</th>
                  <th className="text-center p-4 font-semibold text-gray-600">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {crud.data.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          {item.gambar ? <img src={item.gambar} className="w-10 h-10 rounded-lg object-cover" /> : <FaNewspaper className="text-primary-400" />}
                        </div>
                        <span className="font-medium text-primary-800 line-clamp-1 max-w-xs">{item.judul}</span>
                      </div>
                    </td>
                    <td className="p-4"><span className="badge-primary">{item.kategori}</span></td>
                    <td className="p-4"><span className={item.is_published ? 'badge-success' : 'badge-warning'}>{item.is_published ? 'Publikas' : 'Draft'}</span></td>
                    <td className="p-4 text-gray-500">{formatDate(item.created_at)}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => onOpenEdit(item)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"><FaEdit /></button>
                        <button onClick={() => crud.handleDelete(item.id, 'Yakin ingin menghapus berita ini?')} className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"><FaTrash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {crud.data.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-gray-400">Belum ada berita.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal show={crud.showModal} onClose={crud.closeModal} title={crud.editItem ? 'Edit Berita' : 'Tambah Berita'}>
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="label-field">Judul</label>
            <input type="text" value={crud.form.judul} onChange={(e) => crud.setForm({ ...crud.form, judul: e.target.value })} className="input-field" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">Kategori</label>
              <select value={crud.form.kategori} onChange={(e) => crud.setForm({ ...crud.form, kategori: e.target.value })} className="select-field">
                <option value="umum">Umum</option><option value="kegiatan">Kegiatan</option><option value="pengumuman">Pengumuman</option>
              </select>
            </div>
            <div>
              <label className="label-field">Status</label>
              <select value={crud.form.is_published} onChange={(e) => crud.setForm({ ...crud.form, is_published: e.target.value === 'true' })} className="select-field">
                <option value="true">Publikasi</option><option value="false">Draft</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Gambar</label>
            <input type="file" accept="image/*" onChange={(e) => setGambar(e.target.files[0])} className="input-field" />
          </div>
          <div>
            <label className="label-field">Konten</label>
            <textarea value={crud.form.konten} onChange={(e) => crud.setForm({ ...crud.form, konten: e.target.value })} className="textarea-field" rows={8} required />
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={crud.closeModal} className="btn-outline btn-sm">Batal</button>
            <button type="submit" disabled={crud.saving} className="btn-primary btn-sm gap-2">
              {crud.saving ? 'Menyimpan...' : <><FaSave /> Simpan</>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
