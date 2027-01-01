import React, { useState, useEffect, useCallback } from 'react';
import { Film, Tv, Plus, Star, ThumbsUp, Trash2, Play, CheckCircle, MessageSquare, ArrowRight, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

const TABS = [
  { key: 'want', label: 'Хотим посмотреть', icon: ThumbsUp },
  { key: 'watching', label: 'Смотрим', icon: Play },
  { key: 'watched', label: 'Посмотрели', icon: CheckCircle },
];

const STATUS_TRANSITIONS = {
  want: 'watching',
  watching: 'watched',
};

const STATUS_LABELS = {
  want: 'Начать смотреть',
  watching: 'Посмотрели',
};

function hashStringToHue(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 360;
}

function gradientFromTitle(title) {
  const hue = hashStringToHue(title);
  const hue2 = (hue + 40) % 360;
  return `linear-gradient(135deg, hsl(${hue}, 70%, 55%), hsl(${hue2}, 80%, 40%))`;
}

function getMemberInfo(familyMembers, userId) {
  const member = familyMembers.find((m) => m.user_id === userId);
  return member || { display_name: 'Неизвестный', avatar_emoji: '👤', color: '#888' };
}

export default function MoviesPage() {
  const { user, family, familyMembers } = useAuth();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('want');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(null);
  const [showRatingModal, setShowRatingModal] = useState(null);
  const [newMovie, setNewMovie] = useState({ title: '', type: 'film' });
  const [noteText, setNoteText] = useState('');
  const [pendingRating, setPendingRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const fetchMovies = useCallback(async () => {
    if (!family?.id) return;
    try {
      const { data, error } = await supabase
        .from('movies')
        .select('*')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setMovies(data || []);
    } catch (err) {
      toast.error('Ошибка загрузки списка фильмов');
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  const addMovie = async () => {
    if (!newMovie.title.trim()) {
      toast.error('Введите название');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('movies').insert({
        family_id: family.id,
        title: newMovie.title.trim(),
        type: newMovie.type,
        status: 'want',
        added_by: user.id,
        voted_by: [user.id],
      });
      if (error) throw error;
      toast.success('Добавлено!');
      setNewMovie({ title: '', type: 'film' });
      setShowAddModal(false);
      fetchMovies();
    } catch (err) {
      toast.error('Не удалось добавить');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVote = async (movie) => {
    const voted = movie.voted_by || [];
    const hasVoted = voted.includes(user.id);
    const newVotes = hasVoted
      ? voted.filter((id) => id !== user.id)
      : [...voted, user.id];
    try {
      const { error } = await supabase
        .from('movies')
        .update({ voted_by: newVotes })
        .eq('id', movie.id);
      if (error) throw error;
      setMovies((prev) =>
        prev.map((m) => (m.id === movie.id ? { ...m, voted_by: newVotes } : m))
      );
    } catch (err) {
      toast.error('Ошибка голосования');
    }
  };

  const moveStatus = async (movie) => {
    const nextStatus = STATUS_TRANSITIONS[movie.status];
    if (!nextStatus) return;

    if (nextStatus === 'watched') {
      setShowRatingModal(movie);
      setPendingRating(0);
      return;
    }

    try {
      const { error } = await supabase
        .from('movies')
        .update({ status: nextStatus })
        .eq('id', movie.id);
      if (error) throw error;
      toast.success('Статус обновлён');
      fetchMovies();
    } catch (err) {
      toast.error('Ошибка обновления статуса');
    }
  };

  const confirmWatched = async () => {
    if (!showRatingModal) return;
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('movies')
        .update({
          status: 'watched',
          rating: pendingRating > 0 ? pendingRating : null,
        })
        .eq('id', showRatingModal.id);
      if (error) throw error;
      toast.success('Отмечено как просмотренное!');
      setShowRatingModal(null);
      setPendingRating(0);
      fetchMovies();
    } catch (err) {
      toast.error('Ошибка обновления');
    } finally {
      setSubmitting(false);
    }
  };

  const saveNote = async () => {
    if (!showNoteModal) return;
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('movies')
        .update({ note: noteText.trim() || null })
        .eq('id', showNoteModal.id);
      if (error) throw error;
      toast.success('Заметка сохранена');
      setShowNoteModal(null);
      setNoteText('');
      fetchMovies();
    } catch (err) {
      toast.error('Ошибка сохранения заметки');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMovie = async (movie) => {
    try {
      const { error } = await supabase
        .from('movies')
        .delete()
        .eq('id', movie.id);
      if (error) throw error;
      toast.success('Удалено');
      setMovies((prev) => prev.filter((m) => m.id !== movie.id));
    } catch (err) {
      toast.error('Ошибка удаления');
    }
  };

  const filtered = movies
    .filter((m) => m.status === activeTab)
    .sort((a, b) => {
      if (activeTab === 'want') {
        return (b.voted_by?.length || 0) - (a.voted_by?.length || 0);
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
      </div>
    );
  }

  return (
    <div className="fade-in max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="page-title flex items-center gap-2">
          <Film className="w-7 h-7" />
          Фильмы и сериалы
        </h1>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => setShowAddModal(true)}
        >
          <Plus className="w-5 h-5" />
          Добавить
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const count = movies.filter((m) => m.status === tab.key).length;
          return (
            <button
              key={tab.key}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-white/10 hover:bg-white/20 text-gray-300'
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  activeTab === tab.key
                    ? 'bg-white/20'
                    : 'bg-white/10'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Movie Cards Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Film className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">Пока ничего нет</p>
          <p className="text-sm mt-1">Добавьте фильм или сериал!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((movie) => {
            const adder = getMemberInfo(familyMembers, movie.added_by);
            const hasVoted = (movie.voted_by || []).includes(user.id);
            const voteCount = (movie.voted_by || []).length;

            return (
              <div key={movie.id} className="slide-up card overflow-hidden group">
                {/* Poster placeholder */}
                <div
                  className="h-32 flex items-center justify-center relative"
                  style={{ background: gradientFromTitle(movie.title) }}
                >
                  {movie.type === 'film' ? (
                    <Film className="w-12 h-12 text-white/40" />
                  ) : (
                    <Tv className="w-12 h-12 text-white/40" />
                  )}
                  {/* Type badge */}
                  <span className="badge absolute top-2 left-2 text-xs flex items-center gap-1">
                    {movie.type === 'film' ? (
                      <>
                        <Film className="w-3 h-3" /> Фильм
                      </>
                    ) : (
                      <>
                        <Tv className="w-3 h-3" /> Сериал
                      </>
                    )}
                  </span>
                  {/* Added by */}
                  <span
                    className="absolute top-2 right-2 text-lg"
                    title={`Добавил(а): ${adder.display_name}`}
                  >
                    {adder.avatar_emoji}
                  </span>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-lg mb-2 truncate" title={movie.title}>
                    {movie.title}
                  </h3>

                  {/* Rating display for watched */}
                  {movie.status === 'watched' && movie.rating && (
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= movie.rating
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Note */}
                  {movie.note && (
                    <p className="text-sm text-gray-400 mb-2 line-clamp-2 italic">
                      «{movie.note}»
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {/* Vote button (only in want tab) */}
                    {movie.status === 'want' && (
                      <button
                        onClick={() => toggleVote(movie)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-all ${
                          hasVoted
                            ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50'
                            : 'bg-white/10 hover:bg-white/20 text-gray-300'
                        }`}
                        title="Голосовать"
                      >
                        <ThumbsUp className={`w-4 h-4 ${hasVoted ? 'fill-purple-400' : ''}`} />
                        {voteCount}
                      </button>
                    )}

                    {/* Move status */}
                    {STATUS_TRANSITIONS[movie.status] && (
                      <button
                        onClick={() => moveStatus(movie)}
                        className="btn-accent flex items-center gap-1 text-sm px-3 py-1.5"
                        title={STATUS_LABELS[movie.status]}
                      >
                        <ArrowRight className="w-4 h-4" />
                        {STATUS_LABELS[movie.status]}
                      </button>
                    )}

                    {/* Note button */}
                    <button
                      onClick={() => {
                        setShowNoteModal(movie);
                        setNoteText(movie.note || '');
                      }}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 transition-all"
                      title="Заметка"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => deleteMovie(movie)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/30 text-gray-300 hover:text-red-400 transition-all ml-auto"
                      title="Удалить"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Movie Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Добавить</h2>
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
              placeholder="Название фильма или сериала"
              value={newMovie.title}
              onChange={(e) =>
                setNewMovie((prev) => ({ ...prev, title: e.target.value }))
              }
              onKeyDown={(e) => e.key === 'Enter' && addMovie()}
              autoFocus
            />
            <div className="flex gap-2 mb-4">
              <button
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                  newMovie.type === 'film'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
                onClick={() => setNewMovie((prev) => ({ ...prev, type: 'film' }))}
              >
                <Film className="w-4 h-4" />
                Фильм
              </button>
              <button
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                  newMovie.type === 'series'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
                onClick={() => setNewMovie((prev) => ({ ...prev, type: 'series' }))}
              >
                <Tv className="w-4 h-4" />
                Сериал
              </button>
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
                onClick={addMovie}
                disabled={submitting}
              >
                {submitting ? 'Добавляем...' : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm slide-up text-center">
            <h2 className="text-xl font-bold mb-2">Оцените</h2>
            <p className="text-gray-400 mb-4 truncate">
              {showRatingModal.title}
            </p>
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setPendingRating(s)}
                  className="transition-transform hover:scale-125"
                >
                  <Star
                    className={`w-8 h-8 ${
                      s <= pendingRating
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-gray-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Можно пропустить оценку
            </p>
            <div className="flex gap-2">
              <button
                className="btn-secondary flex-1"
                onClick={() => {
                  setShowRatingModal(null);
                  setPendingRating(0);
                }}
              >
                Отмена
              </button>
              <button
                className="btn-primary flex-1"
                onClick={confirmWatched}
                disabled={submitting}
              >
                {submitting ? 'Сохраняем...' : 'Готово'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {showNoteModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Заметка</h2>
              <button
                onClick={() => setShowNoteModal(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-400 text-sm mb-2 truncate">
              {showNoteModal.title}
            </p>
            <textarea
              className="input-field w-full mb-4 resize-none"
              rows={3}
              placeholder="Напишите заметку..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              autoFocus
            />
            <div className="flex gap-2">
              <button
                className="btn-secondary flex-1"
                onClick={() => setShowNoteModal(null)}
              >
                Отмена
              </button>
              <button
                className="btn-primary flex-1"
                onClick={saveNote}
                disabled={submitting}
              >
                {submitting ? 'Сохраняем...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
