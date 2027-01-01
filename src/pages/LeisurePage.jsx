import React, { useState, useEffect, useCallback } from 'react';
import { Dice6, Plus, Trash2, Check, Heart, Shuffle, MapPin, PartyPopper, X, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

const CATEGORIES = [
  { key: 'home', label: 'Дома', emoji: '🏠', color: 'from-amber-500 to-orange-600' },
  { key: 'outdoor', label: 'На улице', emoji: '🌳', color: 'from-green-500 to-emerald-600' },
  { key: 'trip', label: 'Поездки', emoji: '✈️', color: 'from-blue-500 to-indigo-600' },
  { key: 'restaurant', label: 'Рестораны', emoji: '🍽️', color: 'from-rose-500 to-pink-600' },
  { key: 'sport', label: 'Спорт', emoji: '⚽', color: 'from-cyan-500 to-teal-600' },
  { key: 'creative', label: 'Творчество', emoji: '🎨', color: 'from-purple-500 to-violet-600' },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

const spinKeyframes = `
@keyframes wheel-spin {
  0% { transform: rotate(0deg) scale(1); }
  20% { transform: rotate(720deg) scale(1.1); }
  80% { transform: rotate(2520deg) scale(1.05); }
  100% { transform: rotate(3600deg) scale(1); }
}
@keyframes result-pop {
  0% { transform: scale(0); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes confetti-fall {
  0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
  100% { transform: translateY(60px) rotate(360deg); opacity: 0; }
}
`;

export default function LeisurePage() {
  const { user, family, familyMembers } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newActivity, setNewActivity] = useState({ title: '', category: 'home', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [filterCategory, setFilterCategory] = useState(null);
  const [showDone, setShowDone] = useState(false);
  const [wheelResult, setWheelResult] = useState(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const fetchActivities = useCallback(async () => {
    if (!family?.id) return;
    try {
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setActivities(data || []);
    } catch (err) {
      toast.error('Ошибка загрузки активностей');
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const addActivity = async () => {
    if (!newActivity.title.trim()) {
      toast.error('Введите название');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('activities').insert({
        family_id: family.id,
        title: newActivity.title.trim(),
        category: newActivity.category,
        description: newActivity.description.trim() || null,
        added_by: user.id,
        votes: [user.id],
      });
      if (error) throw error;
      toast.success('Активность добавлена!');
      setNewActivity({ title: '', category: 'home', description: '' });
      setShowAddModal(false);
      fetchActivities();
    } catch (err) {
      toast.error('Не удалось добавить');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVote = async (activity) => {
    const votes = activity.votes || [];
    const hasVoted = votes.includes(user.id);
    const newVotes = hasVoted
      ? votes.filter((id) => id !== user.id)
      : [...votes, user.id];
    try {
      const { error } = await supabase
        .from('activities')
        .update({ votes: newVotes })
        .eq('id', activity.id);
      if (error) throw error;
      setActivities((prev) =>
        prev.map((a) => (a.id === activity.id ? { ...a, votes: newVotes } : a))
      );
    } catch (err) {
      toast.error('Ошибка голосования');
    }
  };

  const toggleDone = async (activity) => {
    try {
      const { error } = await supabase
        .from('activities')
        .update({ is_done: !activity.is_done })
        .eq('id', activity.id);
      if (error) throw error;
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activity.id ? { ...a, is_done: !activity.is_done } : a
        )
      );
      toast.success(activity.is_done ? 'Возвращено в список' : 'Отмечено как выполненное!');
    } catch (err) {
      toast.error('Ошибка обновления');
    }
  };

  const deleteActivity = async (activity) => {
    try {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', activity.id);
      if (error) throw error;
      toast.success('Удалено');
      setActivities((prev) => prev.filter((a) => a.id !== activity.id));
    } catch (err) {
      toast.error('Ошибка удаления');
    }
  };

  const spinWheel = () => {
    const undone = activities.filter((a) => !a.is_done);
    if (undone.length === 0) {
      toast.error('Нет доступных активностей!');
      return;
    }
    setIsSpinning(true);
    setWheelResult(null);

    setTimeout(() => {
      const picked = undone[Math.floor(Math.random() * undone.length)];
      setWheelResult(picked);
      setIsSpinning(false);
    }, 3000);
  };

  const getMemberInfo = (userId) => {
    const member = familyMembers.find((m) => m.user_id === userId);
    return member || { display_name: 'Неизвестный', avatar_emoji: '👤', color: '#888' };
  };

  // Filter and sort
  const filtered = activities
    .filter((a) => {
      if (filterCategory && a.category !== filterCategory) return false;
      if (!showDone && a.is_done) return false;
      if (showDone && !a.is_done) return false;
      return true;
    })
    .sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0));

  // Group by category
  const grouped = CATEGORIES.reduce((acc, cat) => {
    const items = filtered.filter((a) => a.category === cat.key);
    if (items.length > 0) {
      acc.push({ ...cat, items });
    }
    return acc;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
      </div>
    );
  }

  return (
    <div className="fade-in max-w-5xl mx-auto px-4 py-6">
      <style>{spinKeyframes}</style>

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="page-title flex items-center gap-2">
          <PartyPopper className="w-7 h-7" />
          Досуг и идеи
        </h1>
        <div className="flex items-center gap-2">
          <button
            className="btn-accent flex items-center gap-2"
            onClick={spinWheel}
            disabled={isSpinning}
          >
            <Dice6 className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
            Колесо фортуны
          </button>
          <button
            className="btn-primary flex items-center gap-2"
            onClick={() => setShowAddModal(true)}
          >
            <Plus className="w-5 h-5" />
            Добавить
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 flex-wrap">
        {/* Done/Undone toggle */}
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
            !showDone
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
              : 'bg-white/10 hover:bg-white/20 text-gray-300'
          }`}
          onClick={() => setShowDone(false)}
        >
          <Shuffle className="w-4 h-4" />
          Хотим
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
            showDone
              ? 'bg-green-600 text-white shadow-lg shadow-green-500/30'
              : 'bg-white/10 hover:bg-white/20 text-gray-300'
          }`}
          onClick={() => setShowDone(true)}
        >
          <Check className="w-4 h-4" />
          Сделано
        </button>

        <div className="w-px bg-white/20 mx-1" />

        {/* Category filters */}
        <button
          className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
            filterCategory === null
              ? 'bg-white/20 text-white'
              : 'bg-white/5 hover:bg-white/10 text-gray-400'
          }`}
          onClick={() => setFilterCategory(null)}
        >
          Все
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              filterCategory === cat.key
                ? 'bg-white/20 text-white'
                : 'bg-white/5 hover:bg-white/10 text-gray-400'
            }`}
            onClick={() =>
              setFilterCategory(filterCategory === cat.key ? null : cat.key)
            }
          >
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>

      {/* Activities grouped by category */}
      {grouped.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <MapPin className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">Пока ничего нет</p>
          <p className="text-sm mt-1">Добавьте идею для досуга!</p>
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <div key={group.key}>
              {/* Category header */}
              <div
                className={`bg-gradient-to-r ${group.color} rounded-xl px-5 py-3 mb-4 flex items-center gap-3`}
              >
                <span className="text-2xl">{group.emoji}</span>
                <h2 className="text-lg font-bold text-white">{group.label}</h2>
                <span className="text-sm text-white/70 ml-auto">
                  {group.items.length}{' '}
                  {group.items.length === 1
                    ? 'идея'
                    : group.items.length < 5
                    ? 'идеи'
                    : 'идей'}
                </span>
              </div>

              {/* Activity cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.items.map((activity) => {
                  const adder = getMemberInfo(activity.added_by);
                  const hasVoted = (activity.votes || []).includes(user.id);
                  const voteCount = (activity.votes || []).length;

                  return (
                    <div
                      key={activity.id}
                      className={`slide-up card transition-all ${
                        activity.is_done ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl mt-0.5">{group.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3
                              className={`font-semibold truncate ${
                                activity.is_done ? 'line-through text-gray-500' : ''
                              }`}
                              title={activity.title}
                            >
                              {activity.title}
                            </h3>
                            <span
                              className="text-sm flex-shrink-0"
                              title={`Добавил(а): ${adder.display_name}`}
                            >
                              {adder.avatar_emoji}
                            </span>
                          </div>
                          {activity.description && (
                            <p className="text-sm text-gray-400 mb-2 line-clamp-2">
                              {activity.description}
                            </p>
                          )}

                          {/* Actions */}
                          <div className="flex items-center gap-2 mt-2">
                            {/* Vote */}
                            <button
                              onClick={() => toggleVote(activity)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-all ${
                                hasVoted
                                  ? 'bg-pink-600/30 text-pink-300 border border-pink-500/50'
                                  : 'bg-white/10 hover:bg-white/20 text-gray-300'
                              }`}
                              title="Голосовать"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  hasVoted ? 'fill-pink-400' : ''
                                }`}
                              />
                              {voteCount}
                            </button>

                            {/* Mark done */}
                            <button
                              onClick={() => toggleDone(activity)}
                              className={`p-1.5 rounded-lg transition-all ${
                                activity.is_done
                                  ? 'bg-green-600/30 text-green-300'
                                  : 'bg-white/10 hover:bg-green-500/20 text-gray-300'
                              }`}
                              title={activity.is_done ? 'Вернуть' : 'Выполнено'}
                            >
                              <Check className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => deleteActivity(activity)}
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/30 text-gray-300 hover:text-red-400 transition-all ml-auto"
                              title="Удалить"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Activity Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Новая идея</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              className="input-field w-full mb-3"
              placeholder="Название активности"
              value={newActivity.title}
              onChange={(e) =>
                setNewActivity((prev) => ({ ...prev, title: e.target.value }))
              }
              onKeyDown={(e) => e.key === 'Enter' && addActivity()}
              autoFocus
            />

            <textarea
              className="input-field w-full mb-3 resize-none"
              rows={2}
              placeholder="Описание (необязательно)"
              value={newActivity.description}
              onChange={(e) =>
                setNewActivity((prev) => ({ ...prev, description: e.target.value }))
              }
            />

            <p className="text-sm text-gray-400 mb-2">Категория:</p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                    newActivity.category === cat.key
                      ? `bg-gradient-to-r ${cat.color} text-white`
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                  onClick={() =>
                    setNewActivity((prev) => ({ ...prev, category: cat.key }))
                  }
                >
                  <span>{cat.emoji}</span>
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                className="btn-secondary flex-1"
                onClick={() => setShowAddModal(false)}
              >
                Отмена
              </button>
              <button
                className="btn-primary flex-1"
                onClick={addActivity}
                disabled={submitting}
              >
                {submitting ? 'Добавляем...' : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fortune Wheel Overlay */}
      {(isSpinning || wheelResult) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="text-center">
            {isSpinning && (
              <div className="relative">
                <div
                  className="w-40 h-40 mx-auto rounded-full border-4 border-dashed border-yellow-400 flex items-center justify-center"
                  style={{
                    animation: 'wheel-spin 3s cubic-bezier(0.17, 0.67, 0.12, 0.99) forwards',
                  }}
                >
                  <Dice6 className="w-16 h-16 text-yellow-400" />
                </div>
                <p className="text-xl font-bold text-white mt-6 animate-pulse">
                  Крутим колесо фортуны...
                </p>
              </div>
            )}

            {wheelResult && !isSpinning && (
              <div
                style={{
                  animation: 'result-pop 0.5s ease-out forwards',
                }}
              >
                <div className="relative inline-block">
                  {/* Confetti */}
                  {['🎉', '🎊', '✨', '🌟', '🎈', '🎀'].map((emoji, i) => (
                    <span
                      key={i}
                      className="absolute text-2xl"
                      style={{
                        left: `${-20 + i * 30}px`,
                        top: '-20px',
                        animation: `confetti-fall ${1 + Math.random()}s ease-in ${i * 0.1}s forwards`,
                      }}
                    >
                      {emoji}
                    </span>
                  ))}
                  <PartyPopper className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                </div>
                <div className="card max-w-sm mx-auto">
                  <p className="text-gray-400 text-sm mb-2">Выпало:</p>
                  <div className="flex items-center justify-center gap-3 mb-3">
                    <span className="text-3xl">
                      {CATEGORY_MAP[wheelResult.category]?.emoji}
                    </span>
                    <h2 className="text-2xl font-bold">{wheelResult.title}</h2>
                  </div>
                  <span
                    className={`badge inline-flex items-center gap-1 bg-gradient-to-r ${
                      CATEGORY_MAP[wheelResult.category]?.color
                    } text-white px-3 py-1 rounded-full text-sm mb-4`}
                  >
                    {CATEGORY_MAP[wheelResult.category]?.label}
                  </span>
                  {wheelResult.description && (
                    <p className="text-gray-400 text-sm mt-2">
                      {wheelResult.description}
                    </p>
                  )}
                  <div className="flex gap-2 mt-4">
                    <button
                      className="btn-secondary flex-1"
                      onClick={() => setWheelResult(null)}
                    >
                      Закрыть
                    </button>
                    <button
                      className="btn-accent flex-1"
                      onClick={() => {
                        spinWheel();
                      }}
                    >
                      <Shuffle className="w-4 h-4 inline mr-1" />
                      Ещё раз
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
