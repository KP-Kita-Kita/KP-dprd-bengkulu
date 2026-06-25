import { useState, useEffect } from 'react';
import API from '../../api/axios';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import useCrudManager from '../../hooks/useCrudManager';
import { FaPlus, FaEdit, FaTrash, FaFilePdf, FaSave } from 'react-icons/fa';

const INITIAL_FORM = { judul: '', deskripsi: '', kategori_id: '', tahun: new Date().getFullYear().toString() };

export default function ManajemenDokumen() {
  const [kategori, setKategori] = useState([]);
  const [file, setFile] = useState(null);

  const crud = useCrudManager({
    endpoint: '/dokumen',
    initialForm: INITIAL_FORM,
    mapEditItem: (item) => ({ judul: item.judul, deskripsi: item.deskripsi || '', kategori_id: item.kategori_id || '', tahun: item.tahun || '' }),
  });

  useEffect(() => {
    API.get('/dokumen/kategori').then(res => setKategori(res.data.data || res.data || [])).catch(() => {});
  }, []);

  const onOpenCreate = () => {
    setFile(null);
    crud.openCreate({ ...INITIAL_FORM, kategori_id: kategori[0]?.id || '' });
  };
  const onOpenEdit = (item) => { setFile(null); crud.openEdit(item); };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!crud.editItem && !file) { alert('File dokumen wajib diupload.'); return; }
    const fd = new FormData();
    Object.entries(crud.form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('file', file);
    await crud.handleSubmit(fd, { isMultipart: true });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Manajemen Dokumen</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola dokumen publik DPRD.</p>
        </div>
        <button onClick={onOpenCreate} className="btn-primary gap-2"><FaPlus /> Upload Dokumen</button>
      </div>

      {crud.loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-4 font-semibold text-gray-600">Judul</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Kategori</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Tahun</th>
                  <th className="text-center p-4 font-semibold text-gray-600">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {crud.data.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FaFilePdf className="text-red-500" />
                        </div>
                        <span className="font-medium text-primary-800 line-clamp-1">{item.judul}</span>
                      </div>
                    </td>
                    <td className="p-4"><span className="badge-primary">{item.kategori_nama || '-'}</span></td>
                    <td className="p-4 text-gray-500">{item.tahun || '-'}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => onOpenEdit(item)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"><FaEdit /></button>
                        <button onClick={() => crud.handleDelete(item.id, 'Yakin ingin menghapus dokumen ini?')} className="p-2 rounded-lg text-red-600 hover:bg-red-50"><FaTrash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {crud.data.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-400">Belum ada dokumen.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal show={crud.showModal} onClose={crud.closeModal} title={crud.editItem ? 'Edit Dokumen' : 'Upload Dokumen'} maxWidth="max-w-lg">
        <form onSubmit={onSubmit} className="space-y-5">
          <div><label className="label-field">Judul</label><input type="text" value={crud.form.judul} onChange={(e) => crud.setForm({ ...crud.form, judul: e.target.value })} className="input-field" required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label-field">Kategori</label>
              <select value={crud.form.kategori_id} onChange={(e) => crud.setForm({ ...crud.form, kategori_id: e.target.value })} className="select-field">
                <option value="">Pilih Kategori</option>
                {kategori.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            </div>
            <div><label className="label-field">Tahun</label><input type="text" value={crud.form.tahun} onChange={(e) => crud.setForm({ ...crud.form, tahun: e.target.value })} className="input-field" /></div>
          </div>
          <div><label className="label-field">File Dokumen {!crud.editItem && <span className="text-red-500">*</span>}</label><input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" onChange={(e) => setFile(e.target.files[0])} className="input-field" /><p className="text-xs text-gray-400 mt-1">Format: PDF, Word, Excel, PowerPoint, TXT, CSV. Maks 20MB.</p></div>
          <div><label className="label-field">Deskripsi</label><textarea value={crud.form.deskripsi} onChange={(e) => crud.setForm({ ...crud.form, deskripsi: e.target.value })} className="textarea-field" rows={3} /></div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={crud.closeModal} className="btn-outline btn-sm">Batal</button>
            <button type="submit" disabled={crud.saving} className="btn-primary btn-sm gap-2">{crud.saving ? 'Menyimpan...' : <><FaSave /> Simpan</>}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
