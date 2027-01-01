import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import {
  Target,
  Plus,
  Trash2,
  CheckCircle,
  PauseCircle,
  PlayCircle,
  Edit,
  Flag,
  X,
} from 'lucide-react';

const PRIORITY_CONFIG = {
  high: { label: 'Высокий', color: 'bg-red-100 text-red-700 border-red-300' },
  medium: { label: 'Средний', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  low: { label: 'Низкий', color: 'bg-green-100 text-green-700 border-green-300' },
};

const STATUS_CONFIG = {
  active: { label: 'Активные', icon: PlayCircle },
  paused: { label: 'На паузе', icon: PauseCircle },
  completed: { label: 'Завершённые', icon: CheckCircle },
};

const STATUS_ORDER = ['active', 'paused', 'completed'];

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  assigned_to: '',
};

export default function GoalsPage() {
  const { user, family, familyMembers } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  /* ───────── fetch ───────── */
  const fetchGoals = useCallback(async () => {
    if (!family?.id) return;
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGoals(data || []);
    } catch (err) {
      toast.error('Не удалось загрузить цели');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  /* ───────── helpers ───────── */
  const getMember = (userId) =>
    familyMembers.find((m) => m.user_id === userId);

  const openAddModal = () => {
    setEditingGoal(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title,
      description: goal.description || '',
      priority: goal.priority,
      assigned_to: goal.assigned_to || '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingGoal(null);
    setForm(EMPTY_FORM);
  };

  /* ───────── CRUD ───────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Введите название цели');
      return;
    }
    setSubmitting(true);
    try {
      if (editingGoal) {
        const { error } = await supabase
          .from('goals')
          .update({
            title: form.title.trim(),
            description: form.description.trim(),
            priority: form.priority,
            assigned_to: form.assigned_to || null,
          })
          .eq('id', editingGoal.id);
        if (error) throw error;
        toast.success('Цель обновлена');
      } else {
        const { error } = await supabase.from('goals').insert({
          family_id: family.id,
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          assigned_to: form.assigned_to || null,
          status: 'active',
          progress: 0,
          created_by: user.id,
        });
        if (error) throw error;
        toast.success('Цель добавлена');
      }
      closeModal();
      await fetchGoals();
    } catch (err) {
      toast.error('Ошибка при сохранении цели');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProgressChange = async (goalId, progress) => {
    try {
      const updates = { progress };
      if (progress === 100) updates.status = 'completed';
      const { error } = await supabase
        .from('goals')
        .update(updates)
        .eq('id', goalId);
      if (error) throw error;
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, ...updates } : g)),
      );
      if (progress === 100) toast.success('Цель завершена! 🎉');
    } catch {
      toast.error('Не удалось обновить прогресс');
    }
  };

  const handleStatusChange = async (goalId, newStatus) => {
    try {
      const updates = { status: newStatus };
      if (newStatus === 'completed') updates.progress = 100;
      const { error } = await supabase
        .from('goals')
        .update(updates)
        .eq('id', goalId);
      if (error) throw error;
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, ...updates } : g)),
      );
      toast.success(
        newStatus === 'completed'
          ? 'Цель завершена! 🎉'
          : newStatus === 'paused'
            ? 'Цель приостановлена'
            : 'Цель возобновлена',
      );
    } catch {
      toast.error('Не удалось изменить статус');
    }
  };

  const handleDelete = async (goalId) => {
    if (!window.confirm('Удалить эту цель?')) return;
    try {
      const { error } = await supabase
        .from('goals')
        .delete()
        .eq('id', goalId);
      if (error) throw error;
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      toast.success('Цель удалена');
    } catch {
      toast.error('Не удалось удалить цель');
    }
  };

  /* ───────── filtered & grouped ───────── */
  const filtered =
    filterStatus === 'all'
      ? goals
      : goals.filter((g) => g.status === filterStatus);

  const grouped = STATUS_ORDER.reduce((acc, status) => {
    const items = filtered.filter((g) => g.status === status);
    if (items.length) acc.push({ status, items });
    return acc;
  }, []);

  /* ───────── render ───────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="page-title flex items-center gap-2">
          <Target className="w-7 h-7 text-indigo-500" />
          Семейные цели
        </h1>
        <button className="btn-primary flex items-center gap-2" onClick={openAddModal}>
          <Plus className="w-5 h-5" />
          Добавить цель
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[{ key: 'all', label: 'Все' }, ...STATUS_ORDER.map((s) => ({ key: s, label: STATUS_CONFIG[s].label }))].map(
          (tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                filterStatus === tab.key
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
              <span className="ml-1.5 opacity-75">
                {tab.key === 'all'
                  ? goals.length
                  : goals.filter((g) => g.status === tab.key).length}
              </span>
            </button>
          ),
        )}
      </div>

      {/* Goals */}
      {grouped.length === 0 && (
        <div className="card text-center py-16 text-gray-400 slide-up">
          <Target className="w-16 h-16 mx-auto mb-4 opacity-40" />
          <p className="text-lg">Целей пока нет</p>
          <p className="text-sm mt-1">Добавьте первую цель для вашей семьи</p>
        </div>
      )}

      {grouped.map(({ status, items }) => {
        const Cfg = STATUS_CONFIG[status];
        const Icon = Cfg.icon;
        return (
          <div key={status} className="mb-8 slide-up">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-700 mb-3">
              <Icon className="w-5 h-5" />
              {Cfg.label}
              <span className="badge">{items.length}</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((goal) => {
                const assignee = goal.assigned_to ? getMember(goal.assigned_to) : null;
                const creator = getMember(goal.created_by);
                const pCfg = PRIORITY_CONFIG[goal.priority];

                return (
                  <div
                    key={goal.id}
                    className={`card hover:shadow-lg transition-all duration-300 ${
                      goal.status === 'completed' ? 'opacity-75' : ''
                    }`}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3
                          className={`font-semibold text-gray-800 truncate ${
                            goal.status === 'completed' ? 'line-through text-gray-500' : ''
                          }`}
                        >
                          {goal.title}
                        </h3>
                        {goal.description && (
                          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                            {goal.description}
                          </p>
                        )}
                      </div>
                      <span
                        className={`badge ml-2 shrink-0 text-xs border ${pCfg.color}`}
                      >
                        <Flag className="w-3 h-3 mr-1 inline" />
                        {pCfg.label}
                      </span>
                    </div>

                    {/* Assignee */}
                    {assignee && (
                      <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-3">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-sm"
                          style={{ backgroundColor: assignee.color + '22' }}
                        >
                          {assignee.avatar_emoji}
                        </span>
                        <span>{assignee.display_name}</span>
                      </div>
                    )}

                    {/* Progress bar */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                        <span>Прогресс</span>
                        <span className="font-medium">{goal.progress}%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 ease-out"
                          style={{
                            width: `${goal.progress}%`,
                            backgroundColor:
                              goal.progress === 100
                                ? '#10b981'
                                : goal.progress >= 50
                                  ? '#6366f1'
                                  : '#f59e0b',
                          }}
                        />
                      </div>
                      {goal.status !== 'completed' && (
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={goal.progress}
                          onChange={(e) =>
                            handleProgressChange(goal.id, Number(e.target.value))
                          }
                          className="w-full mt-1 accent-indigo-500 cursor-pointer"
                          aria-label="Прогресс цели"
                        />
                      )}
                    </div>

                    {/* Creator & date */}
                    <div className="text-xs text-gray-400 mb-3">
                      Создал{creator?.display_name ? ` ${creator.display_name}` : ''} •{' '}
                      {new Date(goal.created_at).toLocaleDateString('ru-RU')}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 pt-2 border-t border-gray-100">
                      {goal.status !== 'completed' && (
                        <button
                          onClick={() => handleStatusChange(goal.id, 'completed')}
                          className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 transition-colors"
                          title="Завершить"
                          aria-label="Завершить цель"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {goal.status === 'active' && (
                        <button
                          onClick={() => handleStatusChange(goal.id, 'paused')}
                          className="p-1.5 rounded-lg text-yellow-500 hover:bg-yellow-50 transition-colors"
                          title="Приостановить"
                          aria-label="Приостановить цель"
                        >
                          <PauseCircle className="w-4 h-4" />
                        </button>
                      )}
                      {(goal.status === 'paused' || goal.status === 'completed') && (
                        <button
                          onClick={() => handleStatusChange(goal.id, 'active')}
                          className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                          title="Возобновить"
                          aria-label="Возобновить цель"
                        >
                          <PlayCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => openEditModal(goal)}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-indigo-500 transition-colors"
                        title="Редактировать"
                        aria-label="Редактировать цель"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(goal.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors ml-auto"
                        title="Удалить"
                        aria-label="Удалить цель"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* ───────── Modal ───────── */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 fade-in"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
          role="dialog"
          aria-modal="true"
          aria-label={editingGoal ? 'Редактирование цели' : 'Новая цель'}
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg slide-up">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingGoal ? 'Редактировать цель' : 'Новая цель'}
              </h2>
              <button
                onClick={closeModal}
                className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label htmlFor="goal-title" className="block text-sm font-medium text-gray-700 mb-1">
                  Название *
                </label>
                <input
                  id="goal-title"
                  type="text"
                  className="input-field"
                  placeholder="Например: Накопить на отпуск"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="goal-desc" className="block text-sm font-medium text-gray-700 mb-1">
                  Описание
                </label>
                <textarea
                  id="goal-desc"
                  className="input-field min-h-[80px] resize-y"
                  placeholder="Подробности цели..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="goal-priority" className="block text-sm font-medium text-gray-700 mb-1">
                    Приоритет
                  </label>
                  <select
                    id="goal-priority"
                    className="input-field"
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                  >
                    <option value="high">🔴 Высокий</option>
                    <option value="medium">🟡 Средний</option>
                    <option value="low">🟢 Низкий</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="goal-assign" className="block text-sm font-medium text-gray-700 mb-1">
                    Ответственный
                  </label>
                  <select
                    id="goal-assign"
                    className="input-field"
                    value={form.assigned_to}
                    onChange={(e) => setForm((f) => ({ ...f, assigned_to: e.target.value }))}
                  >
                    <option value="">Не назначен</option>
                    {familyMembers.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.avatar_emoji} {m.display_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Отмена
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Сохранение...'
                    : editingGoal
                      ? 'Сохранить'
                      : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
