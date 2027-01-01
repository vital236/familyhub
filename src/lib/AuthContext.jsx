import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase.js';

const AuthContext = createContext(null);

const MEMBER_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
  '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#06b6d4',
];

function pickColor(existingColors) {
  const available = MEMBER_COLORS.filter((c) => !existingColors.includes(c));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  return MEMBER_COLORS[Math.floor(Math.random() * MEMBER_COLORS.length)];
}

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [family, setFamily] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch the user profile from the profiles table
  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) {
      console.error('Error fetching profile:', error.message);
      return null;
    }
    return data;
  }, []);

  // Fetch the family and members for the current user
  const fetchFamily = useCallback(async (userId) => {
    // Find the family_members row for this user
    const { data: membership, error: membershipError } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (membershipError) {
      console.error('Error fetching membership:', membershipError.message);
      return;
    }

    if (!membership) {
      setFamily(null);
      setFamilyMembers([]);
      return;
    }

    // Fetch the family record
    const { data: familyData, error: familyError } = await supabase
      .from('families')
      .select('*')
      .eq('id', membership.family_id)
      .single();

    if (familyError) {
      console.error('Error fetching family:', familyError.message);
      return;
    }

    setFamily(familyData);

    // Fetch all family members with joined profiles
    const { data: members, error: membersError } = await supabase
      .from('family_members')
      .select('*, profiles(*)')
      .eq('family_id', membership.family_id)
      .order('joined_at', { ascending: true });

    if (membersError) {
      console.error('Error fetching family members:', membersError.message);
      return;
    }

    // Flatten profiles into member objects so pages can use member.display_name directly
    const flatMembers = (members || []).map((m) => ({
      ...m,
      display_name: m.profiles?.display_name ?? 'Пользователь',
      avatar_emoji: m.profiles?.avatar_emoji ?? '😊',
      email: m.profiles?.email ?? '',
    }));
    setFamilyMembers(flatMembers);
  }, []);

  // Reload profile and family data for current user
  const refreshData = useCallback(async (userId) => {
    const prof = await fetchProfile(userId);
    setProfile(prof);
    await fetchFamily(userId);
  }, [fetchProfile, fetchFamily]);

  // Listen for auth state changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession?.user) {
        refreshData(currentSession.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession);
        if (currentSession?.user) {
          refreshData(currentSession.user.id);
        } else {
          setProfile(null);
          setFamily(null);
          setFamilyMembers([]);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [refreshData]);

  // Sign up with email, password, and display name
  const signUp = async (email, password, displayName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          avatar_emoji: '😊',
        },
      },
    });
    if (error) throw error;

    const user = data.user;
    if (!user) throw new Error('Регистрация не удалась');

    // Upsert profile (trigger usually creates it, but we ensure it exists)
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: user.id,
      email,
      display_name: displayName,
      avatar_emoji: '😊',
    }, { onConflict: 'id' });

    if (profileError) console.warn('Profile upsert warning:', profileError.message);

    await refreshData(user.id);
    return data;
  };

  // Sign in with email and password
  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    await refreshData(data.user.id);
    return data;
  };

  // Sign out
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    setSession(null);
    setProfile(null);
    setFamily(null);
    setFamilyMembers([]);
  };

  // Create a new family and add the creator as admin
  const createFamily = async (familyName) => {
    if (!session?.user) throw new Error('Необходимо войти в систему');

    const inviteCode = generateInviteCode();

    const { data: familyData, error: familyError } = await supabase
      .from('families')
      .insert({
        name: familyName,
        invite_code: inviteCode,
        created_by: session.user.id,
      })
      .select()
      .single();

    if (familyError) throw familyError;

    const { error: memberError } = await supabase
      .from('family_members')
      .insert({
        family_id: familyData.id,
        user_id: session.user.id,
        role: 'admin',
        color: MEMBER_COLORS[0],
      });

    if (memberError) throw memberError;

    await refreshData(session.user.id);
    return familyData;
  };

  // Join a family by invite code
  const joinFamily = async (inviteCode) => {
    if (!session?.user) throw new Error('Необходимо войти в систему');

    const { data: familyData, error: familyError } = await supabase
      .from('families')
      .select('*')
      .eq('invite_code', inviteCode.toUpperCase().trim())
      .single();

    if (familyError || !familyData) {
      throw new Error('Семья с таким кодом не найдена');
    }

    // Check if already a member
    const { data: existing } = await supabase
      .from('family_members')
      .select('id')
      .eq('family_id', familyData.id)
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (existing) {
      throw new Error('Вы уже состоите в этой семье');
    }

    // Get existing member colors to avoid duplicates
    const { data: existingMembers } = await supabase
      .from('family_members')
      .select('color')
      .eq('family_id', familyData.id);

    const usedColors = (existingMembers || []).map((m) => m.color);

    const { error: memberError } = await supabase
      .from('family_members')
      .insert({
        family_id: familyData.id,
        user_id: session.user.id,
        role: 'member',
        color: pickColor(usedColors),
      });

    if (memberError) throw memberError;

    await refreshData(session.user.id);
    return familyData;
  };

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    family,
    familyMembers,
    loading,
    signUp,
    signIn,
    signOut,
    createFamily,
    joinFamily,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
