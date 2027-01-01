import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import { Home, Users, LogIn, UserPlus, Plus, Key } from 'lucide-react';

export default function AuthPage() {
  const { user, family, loading, signIn, signUp, createFamily, joinFamily } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Family setup state (shown after login when no family)
  const [familyMode, setFamilyMode] = useState(null); // 'create' | 'join' | null
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isSignUp) {
        if (!displayName.trim()) {
          toast.error('Введите ваше имя');
          return;
        }
        await signUp(email, password, displayName.trim());
        toast.success('Регистрация прошла успешно!');
      } else {
        await signIn(email, password);
        toast.success('Добро пожаловать!');
      }
    } catch (err) {
      toast.error(err.message || 'Произошла ошибка');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateFamily = async (e) => {
    e.preventDefault();
    if (!familyName.trim()) {
      toast.error('Введите название семьи');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createFamily(familyName.trim());
      toast.success(`Семья «${created.name}» создана!`);
    } catch (err) {
      toast.error(err.message || 'Не удалось создать семью');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinFamily = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      toast.error('Введите код приглашения');
      return;
    }
    setSubmitting(true);
    try {
      const joined = await joinFamily(inviteCode.trim());
      toast.success(`Вы присоединились к семье «${joined.name}»!`);
    } catch (err) {
      toast.error(err.message || 'Не удалось присоединиться');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.loader}>
          <Home size={48} style={{ color: '#fff', animation: 'pulse 1.5s infinite' }} />
          <p style={styles.loadingText}>Загрузка...</p>
        </div>
      </div>
    );
  }

  // User is logged in but has no family — show family setup
  if (user && !family) {
    return (
      <div style={styles.wrapper}>
        <div className="card fade-in" style={styles.card}>
          <div style={styles.header}>
            <Home size={36} style={{ color: '#6366f1' }} />
            <h1 style={styles.title}>FamilyHub</h1>
            <p style={styles.subtitle}>Настройте вашу семью</p>
          </div>

          {!familyMode && (
            <div className="fade-in" style={styles.familyChoiceContainer}>
              <p style={styles.choiceLabel}>Что вы хотите сделать?</p>
              <button
                className="btn-primary"
                style={styles.choiceBtn}
                onClick={() => setFamilyMode('create')}
              >
                <Plus size={20} />
                Создать семью
              </button>
              <button
                className="btn-secondary"
                style={styles.choiceBtn}
                onClick={() => setFamilyMode('join')}
              >
                <Key size={20} />
                Присоединиться по коду
              </button>
            </div>
          )}

          {familyMode === 'create' && (
            <form onSubmit={handleCreateFamily} className="fade-in" style={styles.form}>
              <label style={styles.label}>Название семьи</label>
              <div style={styles.inputWrapper}>
                <Users size={18} style={styles.inputIcon} />
                <input
                  className="input-field"
                  style={styles.input}
                  type="text"
                  placeholder="Например: Семья Ивановых"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  autoFocus
                />
              </div>
              <button
                className="btn-primary"
                style={styles.submitBtn}
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Создание...' : 'Создать семью'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={styles.backBtn}
                onClick={() => setFamilyMode(null)}
              >
                Назад
              </button>
            </form>
          )}

          {familyMode === 'join' && (
            <form onSubmit={handleJoinFamily} className="fade-in" style={styles.form}>
              <label style={styles.label}>Код приглашения</label>
              <div style={styles.inputWrapper}>
                <Key size={18} style={styles.inputIcon} />
                <input
                  className="input-field"
                  style={styles.input}
                  type="text"
                  placeholder="Введите 8-значный код"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  autoFocus
                />
              </div>
              <button
                className="btn-primary"
                style={styles.submitBtn}
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Присоединение...' : 'Присоединиться'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={styles.backBtn}
                onClick={() => setFamilyMode(null)}
              >
                Назад
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Auth form (sign in / sign up)
  return (
    <div style={styles.wrapper}>
      <div className="card fade-in" style={styles.card}>
        <div style={styles.header}>
          <Home size={36} style={{ color: '#6366f1' }} />
          <h1 style={styles.title}>FamilyHub</h1>
          <p style={styles.subtitle}>
            {isSignUp ? 'Создайте аккаунт' : 'Войдите в аккаунт'}
          </p>
        </div>

        <form onSubmit={handleAuth} style={styles.form}>
          {isSignUp && (
            <div className="fade-in">
              <label style={styles.label}>Имя</label>
              <div style={styles.inputWrapper}>
                <UserPlus size={18} style={styles.inputIcon} />
                <input
                  className="input-field"
                  style={styles.input}
                  type="text"
                  placeholder="Ваше имя"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>
          )}

          <label style={styles.label}>Электронная почта</label>
          <div style={styles.inputWrapper}>
            <Users size={18} style={styles.inputIcon} />
            <input
              className="input-field"
              style={styles.input}
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label style={styles.label}>Пароль</label>
          <div style={styles.inputWrapper}>
            <Key size={18} style={styles.inputIcon} />
            <input
              className="input-field"
              style={styles.input}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            className="btn-primary"
            style={styles.submitBtn}
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? 'Загрузка...'
              : isSignUp
                ? (
                    <>
                      <UserPlus size={18} />
                      Зарегистрироваться
                    </>
                  )
                : (
                    <>
                      <LogIn size={18} />
                      Войти
                    </>
                  )}
          </button>
        </form>

        <div style={styles.toggleContainer}>
          <span style={styles.toggleText}>
            {isSignUp ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}
          </span>
          <button
            type="button"
            style={styles.toggleBtn}
            onClick={() => {
              setIsSignUp((prev) => !prev);
              setEmail('');
              setPassword('');
              setDisplayName('');
            }}
          >
            {isSignUp ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 40%, #ec4899 100%)',
    padding: '1rem',
  },
  loader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
  },
  loadingText: {
    color: '#fff',
    fontSize: '1.125rem',
    fontWeight: 500,
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    padding: '2.5rem 2rem',
    borderRadius: '1.25rem',
    background: '#fff',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
  },
  header: {
    textAlign: 'center',
    marginBottom: '2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: 700,
    color: '#1e1b4b',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.95rem',
    color: '#6b7280',
    margin: 0,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '-0.25rem',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '0.75rem',
    color: '#9ca3af',
    pointerEvents: 'none',
  },
  input: {
    width: '100%',
    paddingLeft: '2.5rem',
  },
  submitBtn: {
    marginTop: '0.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  toggleContainer: {
    marginTop: '1.5rem',
    textAlign: 'center',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
  },
  toggleText: {
    fontSize: '0.875rem',
    color: '#6b7280',
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    color: '#6366f1',
    fontWeight: 600,
    fontSize: '0.875rem',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
  },
  familyChoiceContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    alignItems: 'center',
  },
  choiceLabel: {
    fontSize: '1rem',
    color: '#374151',
    fontWeight: 500,
    marginBottom: '0.25rem',
  },
  choiceBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    borderRadius: '0.75rem',
  },
  backBtn: {
    width: '100%',
    padding: '0.6rem',
    fontSize: '0.9rem',
    cursor: 'pointer',
    borderRadius: '0.75rem',
  },
};
