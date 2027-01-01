-- ============================================
-- FamilyHub - Supabase Database Schema
-- Запустите этот SQL в Supabase SQL Editor
-- ============================================

-- 1. Профили пользователей
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_emoji TEXT DEFAULT '😊',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Семьи
CREATE TABLE IF NOT EXISTS families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL DEFAULT substr(md5(random()::text), 1, 8),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Члены семьи
CREATE TABLE IF NOT EXISTS family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  color TEXT DEFAULT '#4c6ef5',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(family_id, user_id)
);

-- 4. Семейные цели
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  progress INT DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Список покупок
CREATE TABLE IF NOT EXISTS shopping_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'Другое',
  is_bought BOOLEAN DEFAULT FALSE,
  bought_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  added_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Фильмы и сериалы
CREATE TABLE IF NOT EXISTS movies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT DEFAULT 'film' CHECK (type IN ('film', 'series')),
  status TEXT DEFAULT 'want' CHECK (status IN ('want', 'watching', 'watched')),
  rating INT CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  added_by UUID REFERENCES profiles(id),
  voted_by UUID[] DEFAULT '{}',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Досуг / Активности
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'home' CHECK (category IN ('home', 'outdoor', 'trip', 'restaurant', 'sport', 'creative')),
  description TEXT,
  votes UUID[] DEFAULT '{}',
  is_done BOOLEAN DEFAULT FALSE,
  added_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Заметки
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'general' CHECK (category IN ('reminder', 'important', 'general')),
  color TEXT DEFAULT '#ffd43b',
  author_id UUID REFERENCES profiles(id),
  pinned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security (RLS) Policies
-- ============================================

-- Включаем RLS на всех таблицах
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Profiles: пользователь видит и редактирует свой профиль, видит профили членов семьи
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view family members profiles" ON profiles
  FOR SELECT USING (
    id IN (
      SELECT fm.user_id FROM family_members fm
      WHERE fm.family_id IN (
        SELECT fm2.family_id FROM family_members fm2 WHERE fm2.user_id = auth.uid()
      )
    )
  );

-- Families: члены видят свою семью
CREATE POLICY "Family members can view family" ON families
  FOR SELECT USING (
    id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Authenticated users can create families" ON families
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Anyone can read families by invite code" ON families
  FOR SELECT USING (true);

-- Family members: видят участников своей семьи
CREATE POLICY "View family members" ON family_members
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Join family" ON family_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Для остальных таблиц: доступ только к данным своей семьи
-- Goals
CREATE POLICY "Family goals access" ON goals
  FOR ALL USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Shopping Items
CREATE POLICY "Family shopping access" ON shopping_items
  FOR ALL USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Movies
CREATE POLICY "Family movies access" ON movies
  FOR ALL USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Activities
CREATE POLICY "Family activities access" ON activities
  FOR ALL USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Notes
CREATE POLICY "Family notes access" ON notes
  FOR ALL USING (
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );
