import React, { useState, useEffect, useMemo } from 'react';
import { StickyNote, Plus, Trash2, Pin, PinOff, Bell, AlertTriangle, Edit, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

const COLORS = ['#ffd43b', '#69db7c', '#74c0fc', '#f783ac', '#da77f2', '#ffa94d'];

const CATEGORIES = [
  { value: 'reminder', label: 'Напоминание', icon: Bell },
  { value: 'important', label: 'Важно', icon: AlertTriangle },
  { value: 'general', label: 'Заметка', icon: StickyNote },
];

function getCategoryInfo(category) {
  return CATEGORIES.find((c) => c.value === category) || CATEGORIES[2];
}

function getTextColor(bgColor) {
  // Darker text for light backgrounds
  const darkBgColors = [];
  if (darkBgColors.includes(bgColor)) return '#ffffff';
  return '#1a1a2e';
}

export default function NotesPage() {
  const { user, family, familyMembers } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');

  // Form state
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (family?.id) {
      fetchNotes();
    }
  }, [family?.id]);

  async function fetchNotes() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('family_id', family.id)
        .order('pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotes(data || []);
    } catch (err) {
      toast.error('Не удалось загрузить заметки');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!content.trim()) {
      toast.error('Введите текст заметки');
      return;
    }

    try {
      setSubmitting(true);
      const { data, error } = await supabase
        .from('notes')
        .insert({
          family_id: family.id,
          content: content.trim(),
          category,
          color: selectedColor,
          author_id: user.id,
          pinned: false,
        })
        .select()
        .single();

      if (error) throw error;

      setNotes((prev) => [data, ...prev]);
      setContent('');
      setCategory('general');
      setSelectedColor(COLORS[0]);
      setShowForm(false);
      toast.success('Заметка добавлена');
    } catch (err) {
      toast.error('Не удалось добавить заметку');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTogglePin(note) {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !note.pinned })
        .eq('id', note.id);

      if (error) throw error;

      setNotes((prev) =>
        prev
          .map((n) => (n.id === note.id ? { ...n, pinned: !n.pinned } : n))
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
            return new Date(b.created_at) - new Date(a.created_at);
          })
      );

      toast.success(note.pinned ? 'Заметка откреплена' : 'Заметка закреплена');
    } catch (err) {
      toast.error('Не удалось обновить заметку');
    }
  }

  async function handleDelete(noteId) {
    try {
      const { error } = await supabase.from('notes').delete().eq('id', noteId);

      if (error) throw error;

      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      toast.success('Заметка удалена');
    } catch (err) {
      toast.error('Не удалось удалить заметку');
    }
  }

  function getAuthor(authorId) {
    return familyMembers?.find((m) => m.user_id === authorId);
  }

  const filteredNotes = useMemo(() => {
    if (filterCategory === 'all') return notes;
    return notes.filter((n) => n.category === filterCategory);
  }, [notes, filterCategory]);

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <div className="fade-in" style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <StickyNote size={28} style={{ color: '#ffa94d' }} />
          <h1 className="page-title" style={{ margin: 0 }}>Заметки</h1>
        </div>
        <button
          className="btn-primary"
          onClick={() => setShowForm(!showForm)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Отмена' : 'Новая заметка'}
        </button>
      </div>

      {/* Add Note Form */}
      {showForm && (
        <div className="card slide-up" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
          <form onSubmit={handleAddNote}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                Текст заметки
              </label>
              <textarea
                className="input-field"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Введите текст заметки..."
                rows={3}
                style={{ width: '100%', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {/* Category select */}
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                  Категория
                </label>
                <select
                  className="input-field"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ width: '100%' }}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Color picker */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                  Цвет
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: color,
                        border: selectedColor === color ? '3px solid #1a1a2e' : '2px solid transparent',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease',
                        transform: selectedColor === color ? 'scale(1.15)' : 'scale(1)',
                        outline: 'none',
                      }}
                      aria-label={`Выбрать цвет ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Preview */}
            <div
              style={{
                backgroundColor: selectedColor,
                color: getTextColor(selectedColor),
                padding: '1rem',
                borderRadius: '0.75rem',
                marginBottom: '1rem',
                minHeight: '60px',
                fontSize: '0.9rem',
              }}
            >
              {content || 'Предпросмотр заметки...'}
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Plus size={18} />
              {submitting ? 'Сохранение...' : 'Добавить заметку'}
            </button>
          </form>
        </div>
      )}

      {/* Category Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          className={filterCategory === 'all' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setFilterCategory('all')}
          style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
        >
          Все
        </button>
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.value}
              className={filterCategory === cat.value ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setFilterCategory(cat.value)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
            >
              <Icon size={14} />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
          <StickyNote size={48} style={{ marginBottom: '1rem', opacity: 0.3 }} />
          <p>Загрузка заметок...</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredNotes.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
          <StickyNote size={48} style={{ marginBottom: '1rem', opacity: 0.3 }} />
          <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>
            {filterCategory === 'all' ? 'Пока нет заметок' : 'Нет заметок в этой категории'}
          </p>
          <p style={{ fontSize: '0.9rem' }}>
            Нажмите «Новая заметка», чтобы добавить первую
          </p>
        </div>
      )}

      {/* Masonry Grid */}
      {!loading && filteredNotes.length > 0 && (
        <div
          style={{
            columnCount: 3,
            columnGap: '1rem',
            maxWidth: '100%',
          }}
          className="notes-masonry"
        >
          {filteredNotes.map((note) => {
            const author = getAuthor(note.author_id);
            const catInfo = getCategoryInfo(note.category);
            const CatIcon = catInfo.icon;
            const textColor = getTextColor(note.color);

            return (
              <div
                key={note.id}
                className="slide-up"
                style={{
                  backgroundColor: note.color || '#ffd43b',
                  color: textColor,
                  borderRadius: '0.75rem',
                  padding: '1rem',
                  marginBottom: '1rem',
                  breakInside: 'avoid',
                  position: 'relative',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }}
              >
                {/* Pin indicator */}
                {note.pinned && (
                  <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}>
                    <Pin size={16} style={{ opacity: 0.6 }} />
                  </div>
                )}

                {/* Category badge */}
                <div style={{ marginBottom: '0.5rem' }}>
                  <span
                    className="badge"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      backgroundColor: 'rgba(0,0,0,0.12)',
                      color: textColor,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '999px',
                    }}
                  >
                    <CatIcon size={12} />
                    {catInfo.label}
                  </span>
                </div>

                {/* Content */}
                <p style={{ margin: '0.5rem 0', whiteSpace: 'pre-wrap', lineHeight: 1.5, fontSize: '0.95rem' }}>
                  {note.content}
                </p>

                {/* Footer */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '0.75rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid rgba(0,0,0,0.1)',
                  }}
                >
                  {/* Author info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', opacity: 0.8 }}>
                    {author && (
                      <>
                        <span style={{ fontSize: '1.1rem' }}>{author.avatar_emoji}</span>
                        <span>{author.display_name}</span>
                      </>
                    )}
                    <span style={{ marginLeft: '0.25rem' }}>· {formatDate(note.created_at)}</span>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      onClick={() => handleTogglePin(note)}
                      title={note.pinned ? 'Открепить' : 'Закрепить'}
                      style={{
                        background: 'rgba(0,0,0,0.08)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: textColor,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.18)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.08)')}
                      aria-label={note.pinned ? 'Открепить заметку' : 'Закрепить заметку'}
                    >
                      {note.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                      onClick={() => handleDelete(note.id)}
                      title="Удалить"
                      style={{
                        background: 'rgba(0,0,0,0.08)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: textColor,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(220,50,50,0.2)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.08)')}
                      aria-label="Удалить заметку"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Responsive masonry CSS */}
      <style>{`
        .notes-masonry {
          column-count: 3;
        }
        @media (max-width: 900px) {
          .notes-masonry {
            column-count: 2;
          }
        }
        @media (max-width: 550px) {
          .notes-masonry {
            column-count: 1;
          }
        }
      `}</style>
    </div>
  );
}
