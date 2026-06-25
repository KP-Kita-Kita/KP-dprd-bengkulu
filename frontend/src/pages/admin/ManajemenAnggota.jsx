import { useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import useCrudManager from '../../hooks/useCrudManager';
import { FaPlus, FaEdit, FaTrash, FaUser, FaSave } from 'react-icons/fa';

const INITIAL_FORM = { nama: '', jabatan: 'Anggota', dapil: '', daerah_pemilihan: '', fraksi: '', bio: '', periode: '2024-2029' };

export default function ManajemenAnggota() {
  const [foto, setFoto] = useState(null);

  const crud = useCrudManager({
    endpoint: '/anggota',
    initialForm: INITIAL_FORM,
    mapEditItem: (item) => ({ nama: item.nama, jabatan: item.jabatan, dapil: item.dapil || '', daerah_pemilihan: item.daerah_pemilihan || '', fraksi: item.fraksi || '', bio: item.bio || '', periode: item.periode || '2024-2029' }),
  });

  const onOpenCreate = () => { setFoto(null); crud.openCreate(); };
  const onOpenEdit = (item) => { setFoto(null); crud.openEdit(item); };

  const onSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(crud.form).forEach(([k, v]) => fd.append(k, v));
    if (foto) fd.append('foto', foto);
    await crud.handleSubmit(fd, { isMultipart: true });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Manajemen Anggota</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola data anggota DPRD.</p>
        </div>
        <button onClick={onOpenCreate} className="btn-primary gap-2"><FaPlus /> Tambah Anggota</button>
      </div>

      {crud.loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-4 font-semibold text-gray-600">Nama</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Jabatan</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Fraksi</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Dapil</th>
                  <th className="text-center p-4 font-semibold text-gray-600">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {crud.data.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-primary-50 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {item.foto ? <img src={item.foto} className="w-full h-full object-cover" /> : <FaUser className="text-primary-400 text-xs" />}
                        </div>
                        <span className="font-medium text-primary-800">{item.nama}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600">{item.jabatan}</td>
                    <td className="p-4 text-gray-500 text-xs">{item.fraksi || '-'}</td>
                    <td className="p-4 text-gray-500">{item.dapil || '-'}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => onOpenEdit(item)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"><FaEdit /></button>
                        <button onClick={() => crud.handleDelete(item.id, 'Yakin ingin menghapus anggota ini?')} className="p-2 rounded-lg text-red-600 hover:bg-red-50"><FaTrash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {crud.data.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-gray-400">Belum ada data anggota.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal show={crud.showModal} onClose={crud.closeModal} title={crud.editItem ? 'Edit Anggota' : 'Tambah Anggota'}>
        <form onSubmit={onSubmit} className="space-y-5">
          <div><label className="label-field">Nama Lengkap</label><input type="text" value={crud.form.nama} onChange={(e) => crud.setForm({ ...crud.form, nama: e.target.value })} className="input-field" required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label-field">Jabatan</label>
              <select value={crud.form.jabatan} onChange={(e) => crud.setForm({ ...crud.form, jabatan: e.target.value })} className="select-field">
                <option>Ketua DPRD</option><option>Wakil Ketua I</option><option>Wakil Ketua II</option><option>Wakil Ketua III</option><option>Anggota</option>
              </select>
            </div>
            <div><label className="label-field">Dapil</label>
              <select value={crud.form.dapil} onChange={(e) => crud.setForm({ ...crud.form, dapil: e.target.value })} className="select-field">
                <option value="">-</option><option>Bengkulu 1</option><option>Bengkulu 2</option><option>Bengkulu 3</option><option>Bengkulu 4</option><option>Bengkulu 5</option><option>Bengkulu 6</option><option>Bengkulu 7</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label-field">Fraksi</label><input type="text" value={crud.form.fraksi} onChange={(e) => crud.setForm({ ...crud.form, fraksi: e.target.value })} className="input-field" /></div>
            <div><label className="label-field">Daerah Pemilihan</label><input type="text" value={crud.form.daerah_pemilihan} onChange={(e) => crud.setForm({ ...crud.form, daerah_pemilihan: e.target.value })} className="input-field" /></div>
          </div>
          <div><label className="label-field">Periode</label><input type="text" value={crud.form.periode} onChange={(e) => crud.setForm({ ...crud.form, periode: e.target.value })} className="input-field" /></div>
          <div><label className="label-field">Foto</label><input type="file" accept="image/*" onChange={(e) => setFoto(e.target.files[0])} className="input-field" /></div>
          <div><label className="label-field">Bio</label><textarea value={crud.form.bio} onChange={(e) => crud.setForm({ ...crud.form, bio: e.target.value })} className="textarea-field" rows={4} /></div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={crud.closeModal} className="btn-outline btn-sm">Batal</button>
            <button type="submit" disabled={crud.saving} className="btn-primary btn-sm gap-2">{crud.saving ? 'Menyimpan...' : <><FaSave /> Simpan</>}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
