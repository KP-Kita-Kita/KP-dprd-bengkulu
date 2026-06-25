import { useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

export default function useCrudManager({ endpoint, initialForm, mapEditItem }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await API.get(endpoint);
      setData(res.data.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = (overrideForm) => {
    setEditItem(null);
    setForm(overrideForm || initialForm);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm(mapEditItem ? mapEditItem(item) : item);
    setShowModal(true);
  };

  const handleSubmit = async (formData, { isMultipart = false } = {}) => {
    setSaving(true);
    try {
      const config = isMultipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
      if (editItem) {
        await API.put(`${endpoint}/${editItem.id}`, formData, config);
      } else {
        await API.post(endpoint, formData, config);
      }
      setShowModal(false);
      fetchData();
      return true;
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, confirmMsg = 'Yakin ingin menghapus?') => {
    if (!confirm(confirmMsg)) return;
    try {
      await API.delete(`${endpoint}/${id}`);
      fetchData();
    } catch {
      alert('Gagal menghapus.');
    }
  };

  const closeModal = () => setShowModal(false);

  return {
    data,
    setData,
    loading,
    showModal,
    editItem,
    form,
    setForm,
    saving,
    fetchData,
    openCreate,
    openEdit,
    handleSubmit,
    handleDelete,
    closeModal,
  };
}
