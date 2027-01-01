import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Home, Target, ShoppingCart, Film, Dice6, StickyNote,
  Users, Copy, Plus, ChevronRight, Calendar, Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export default function DashboardPage() {
  const { user, family, familyMembers } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeGoalsCount: 0,
    latestGoalTitle: '',
    shoppingCount: 0,
    moviesToWatchCount: 0,
    currentlyWatching: '',
    topActivity: '',
    pinnedNotesCount: 0,
  });

  useEffect(() => {
    if (family?.id) {
      fetchStats();
    }
  }, [family?.id]);

  async function fetchStats() {
    try {
      setLoading(true);

      const [
        goalsRes,
        shoppingRes,
        moviesToWatchRes,
        watchingRes,
        activitiesRes,
        notesRes,
      ] = await Promise.all([
        // Active goals count + latest title
        supabase
          .from('goals')
          .select('id, title')
          .eq('family_id', family.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
        // Shopping items to buy
        supabase
          .from('shopping_items')
          .select('id', { count: 'exact', head: true })
          .eq('family_id', family.id)
          .eq('is_bought', false),
        // Movies to watch
        supabase
          .from('movies')
          .select('id', { count: 'exact', head: true })
          .eq('family_id', family.id)
          .eq('status', 'want'),
        // Currently watching
        supabase
          .from('movies')
          .select('title')
          .eq('family_id', family.id)
          .eq('status', 'watching')
          .limit(1)
          .single(),
        // Top voted activity (not done, most votes)
        supabase
          .from('activities')
          .select('title, votes')
          .eq('family_id', family.id)
          .eq('is_done', false)
          .order('votes', { ascending: false })
          .limit(1)
          .single(),
        // Pinned notes count
        supabase
          .from('notes')
          .select('id', { count: 'exact', head: true })
          .eq('family_id', family.id)
          .eq('pinned', true),
      ]);

      setStats({
        activeGoalsCount: goalsRes.data?.length || 0,
        latestGoalTitle: goalsRes.data?.[0]?.title || '',
        shoppingCount: shoppingRes.count || 0,
        moviesToWatchCount: moviesToWatchRes.count || 0,
        currentlyWatching: watchingRes.data?.title || '',
        topActivity: activitiesRes.data?.title || '',
        pinnedNotesCount: notesRes.count || 0,
      });
    } catch (err) {
      toast.error('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }

  function handleCopyInvite() {
    if (family?.invite_code) {
      navigator.clipboard.writeText(family.invite_code);
      toast.success('Код приглашения скопирован');
    }
  }

  function formatDate() {
    return new Date().toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  const summaryCards = [
    {
      key: 'goals',
      title: 'Активные цели',
      count: stats.activeGoalsCount,
      subtitle: stats.latestGoalTitle || 'Нет активных целей',
      icon: Target,
      color: '#4c6ef5',
      bgGradient: 'linear-gradient(135deg, #4c6ef5 0%, #748ffc 100%)',
      link: '/goals',
    },
    {
      key: 'shopping',
      title: 'Список покупок',
      count: stats.shoppingCount,
      subtitle: 'товаров к покупке',
      icon: ShoppingCart,
      color: '#40c057',
      bgGradient: 'linear-gradient(135deg, #40c057 0%, #69db7c 100%)',
      link: '/shopping',
    },
    {
      key: 'movies-want',
      title: 'Хотим посмотреть',
      count: stats.moviesToWatchCount,
      subtitle: 'фильмов в очереди',
      icon: Film,
      color: '#f76707',
      bgGradient: 'linear-gradient(135deg, #f76707 0%, #ffa94d 100%)',
      link: '/movies',
    },
    {
      key: 'movies-watching',
      title: 'Сейчас смотрим',
      count: stats.currentlyWatching ? 1 : 0,
      subtitle: stats.currentlyWatching || 'Ничего не смотрим',
      icon: Film,
      color: '#e64980',
      bgGradient: 'linear-gradient(135deg, #e64980 0%, #f783ac 100%)',
      link: '/movies',
    },
    {
      key: 'activities',
      title: 'Топ активность',
      count: stats.topActivity ? '★' : 0,
      subtitle: stats.topActivity || 'Нет предложений',
      icon: Dice6,
      color: '#ae3ec9',
      bgGradient: 'linear-gradient(135deg, #ae3ec9 0%, #da77f2 100%)',
      link: '/activities',
    },
    {
      key: 'notes',
      title: 'Закреплённые заметки',
      count: stats.pinnedNotesCount,
      subtitle: 'важных заметок',
      icon: StickyNote,
      color: '#f59f00',
      bgGradient: 'linear-gradient(135deg, #f59f00 0%, #ffd43b 100%)',
      link: '/notes',
    },
  ];

  const quickActions = [
    { label: 'Добавить цель', icon: Target, link: '/goals', color: '#4c6ef5' },
    { label: 'Добавить покупку', icon: ShoppingCart, link: '/shopping', color: '#40c057' },
    { label: 'Добавить фильм', icon: Film, link: '/movies', color: '#f76707' },
  ];

  return (
    <div className="fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* Gradient Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '1rem',
          padding: '2rem',
          marginBottom: '1.5rem',
          color: '#ffffff',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            fontSize: '8rem',
            opacity: 0.1,
            lineHeight: 1,
          }}
        >
          🏠
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Home size={28} />
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>
              Привет, {family?.name || 'Семья'}! 👋
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.9, fontSize: '0.95rem' }}>
            <Calendar size={16} />
            <span>{formatDate()}</span>
          </div>
        </div>
      </div>

      {/* Family Members Row */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Users size={18} style={{ color: '#868e96' }} />
          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Члены семьи</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {familyMembers?.map((member) => (
            <div
              key={member.user_id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  border: `3px solid ${member.color || '#868e96'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  backgroundColor: `${member.color || '#868e96'}15`,
                }}
              >
                {member.avatar_emoji}
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: 500, textAlign: 'center', maxWidth: '70px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {member.display_name}
              </span>
              {member.role === 'admin' && (
                <span className="badge" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                  <Star size={10} style={{ marginRight: '2px' }} />
                  Админ
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.link}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1rem',
                borderRadius: '999px',
                backgroundColor: `${action.color}15`,
                color: action.color,
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.85rem',
                border: `1px solid ${action.color}30`,
                transition: 'background-color 0.2s, transform 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = `${action.color}25`;
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = `${action.color}15`;
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <Plus size={16} />
              {action.label}
            </Link>
          );
        })}
      </div>

      {/* Summary Cards Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
          <Home size={48} style={{ marginBottom: '1rem', opacity: 0.3 }} />
          <p>Загрузка данных...</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.key}
                to={card.link}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div
                  className="card"
                  style={{
                    padding: '1.25rem',
                    cursor: 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '';
                  }}
                >
                  {/* Decorative gradient stripe */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '4px',
                      background: card.bgGradient,
                    }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '0.5rem',
                            background: card.bgGradient,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                          }}
                        >
                          <Icon size={18} />
                        </div>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{card.title}</span>
                      </div>
                      <div style={{ fontSize: '2rem', fontWeight: 700, color: card.color, marginBottom: '0.25rem' }}>
                        {card.count}
                      </div>
                      <div
                        style={{
                          fontSize: '0.85rem',
                          color: '#868e96',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '220px',
                        }}
                      >
                        {card.subtitle}
                      </div>
                    </div>
                    <ChevronRight size={20} style={{ color: '#ced4da', marginTop: '0.5rem' }} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Invite Code */}
      {family?.invite_code && (
        <div
          className="card"
          style={{
            padding: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem' }}>
              Код приглашения семьи
            </div>
            <div
              style={{
                fontFamily: 'monospace',
                fontSize: '1.25rem',
                fontWeight: 700,
                letterSpacing: '0.15em',
                color: '#495057',
              }}
            >
              {family.invite_code}
            </div>
          </div>
          <button
            className="btn-secondary"
            onClick={handleCopyInvite}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Copy size={16} />
            Скопировать
          </button>
        </div>
      )}
    </div>
  );
}
