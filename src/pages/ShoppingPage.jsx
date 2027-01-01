import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  Plus,
  Trash2,
  Check,
  Package,
  X,
} from 'lucide-react';

const CATEGORIES = [
  'Продукты',
  'Бытовая химия',
  'Здоровье',
  'Одежда',
  'Для дома',
  'Другое',
];

const CATEGORY_ICONS = {
  'Продукты': '🛒',
  'Бытовая химия': '🧴',
  'Здоровье': '💊',
  'Одежда': '👕',
  'Для дома': '🏠',
  'Другое': '📦',
};

const FILTER_TABS = [
  { key: 'all', label: 'Все' },
  { key: 'tobuy', label: 'Купить' },
  { key: 'bought', label: 'Куплено' },
];

export default function ShoppingPage() {
  const { user, family, familyMembers } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Продукты');
  const [adding, setAdding] = useState(false);

  /* ───────── fetch ───────── */
  const fetchItems = useCallback(async () => {
    if (!family?.id) return;
    try {
      const { data, error } = await supabase
        .from('shopping_items')
        .select('*')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      toast.error('Не удалось загрузить список покупок');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  /* ───────── helpers ───────── */
  const getMember = (userId) =>
    familyMembers.find((m) => m.user_id === userId);

  /* ───────── CRUD ───────── */
  const handleAdd = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      toast.error('Введите название товара');
      return;
    }
    setAdding(true);
    try {
      const { data, error } = await supabase
        .from('shopping_items')
        .insert({
          family_id: family.id,
          name,
          category: newCategory,
          is_bought: false,
          bought_by: null,
          added_by: user.id,
        })
        .select()
        .single();
      if (error) throw error;
      setItems((prev) => [data, ...prev]);
      setNewName('');
      toast.success('Товар добавлен');
    } catch (err) {
      toast.error('Не удалось добавить товар');
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  const toggleBought = async (item) => {
    const newBought = !item.is_bought;
    const updates = {
      is_bought: newBought,
      bought_by: newBought ? user.id : null,
    };
    // Optimistic update
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, ...updates } : i)),
    );
    try {
      const { error } = await supabase
        .from('shopping_items')
        .update(updates)
        .eq('id', item.id);
      if (error) throw error;
    } catch {
      // Revert
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? { ...i, is_bought: item.is_bought, bought_by: item.bought_by }
            : i,
        ),
      );
      toast.error('Не удалось обновить товар');
    }
  };

  const handleDelete = async (itemId) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      const { error } = await supabase
        .from('shopping_items')
        .delete()
        .eq('id', itemId);
      if (error) throw error;
    } catch {
      toast.error('Не удалось удалить товар');
      await fetchItems();
    }
  };

  const clearBought = async () => {
    const boughtIds = items.filter((i) => i.is_bought).map((i) => i.id);
    if (boughtIds.length === 0) {
      toast('Нет купленных товаров', { icon: '🤷' });
      return;
    }
    if (!window.confirm(`Удалить ${boughtIds.length} купленных товаров?`)) return;
    try {
      const { error } = await supabase
        .from('shopping_items')
        .delete()
        .in('id', boughtIds);
      if (error) throw error;
      setItems((prev) => prev.filter((i) => !i.is_bought));
      toast.success('Купленные товары удалены');
    } catch {
      toast.error('Не удалось очистить список');
    }
  };

  /* ───────── filtered & grouped ───────── */
  const filtered = items.filter((item) => {
    if (filter === 'tobuy') return !item.is_bought;
    if (filter === 'bought') return item.is_bought;
    return true;
  });

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const catItems = filtered.filter((i) => i.category === cat);
    if (catItems.length) acc.push({ category: cat, items: catItems });
    return acc;
  }, []);

  const totalCount = items.length;
  const boughtCount = items.filter((i) => i.is_bought).length;
  const toBuyCount = totalCount - boughtCount;

  /* ───────── render ───────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="page-title flex items-center gap-2">
          <ShoppingCart className="w-7 h-7 text-indigo-500" />
          Список покупок
        </h1>
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span>📋 {totalCount} всего</span>
          <span>🛒 {toBuyCount} купить</span>
          <span>✅ {boughtCount} куплено</span>
        </div>
      </div>

      {/* Quick add */}
      <form onSubmit={handleAdd} className="card mb-6 slide-up">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="item-name" className="sr-only">
              Название товара
            </label>
            <input
              id="item-name"
              type="text"
              className="input-field w-full"
              placeholder="Добавить товар..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <div className="sm:w-48">
            <label htmlFor="item-category" className="sr-only">
              Категория
            </label>
            <select
              id="item-category"
              className="input-field w-full"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_ICONS[cat]} {cat}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="btn-primary flex items-center justify-center gap-2 sm:w-auto"
            disabled={adding}
          >
            <Plus className="w-5 h-5" />
            {adding ? 'Добавление...' : 'Добавить'}
          </button>
        </div>
      </form>

      {/* Filters + clear button */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.key === 'all'
              ? totalCount
              : tab.key === 'tobuy'
                ? toBuyCount
                : boughtCount;
          return (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                filter === tab.key
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
              <span className="ml-1.5 opacity-75">{count}</span>
            </button>
          );
        })}

        {boughtCount > 0 && (
          <button
            onClick={clearBought}
            className="ml-auto btn-secondary flex items-center gap-1.5 text-sm"
          >
            <X className="w-4 h-4" />
            Очистить купленные
          </button>
        )}
      </div>

      {/* Items */}
      {grouped.length === 0 && (
        <div className="card text-center py-16 text-gray-400 slide-up">
          <Package className="w-16 h-16 mx-auto mb-4 opacity-40" />
          <p className="text-lg">Список пуст</p>
          <p className="text-sm mt-1">Добавьте товары для покупки</p>
        </div>
      )}

      {grouped.map(({ category, items: catItems }) => (
        <div key={category} className="mb-6 slide-up">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">{CATEGORY_ICONS[category]}</span>
            <h2 className="text-lg font-semibold text-gray-700">{category}</h2>
            <span className="badge">{catItems.length}</span>
          </div>

          <div className="space-y-2">
            {catItems.map((item) => {
              const buyer = item.bought_by ? getMember(item.bought_by) : null;
              const adder = getMember(item.added_by);

              return (
                <div
                  key={item.id}
                  className={`card flex items-center gap-3 transition-all duration-300 ${
                    item.is_bought ? 'opacity-60 bg-gray-50' : ''
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleBought(item)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 ${
                      item.is_bought
                        ? 'bg-green-500 border-green-500 text-white scale-110'
                        : 'border-gray-300 hover:border-indigo-400'
                    }`}
                    aria-label={item.is_bought ? 'Отметить как некупленный' : 'Отметить как купленный'}
                  >
                    {item.is_bought && <Check className="w-4 h-4" />}
                  </button>

                  {/* Name + meta */}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium transition-all duration-300 ${
                        item.is_bought
                          ? 'line-through text-gray-400'
                          : 'text-gray-800'
                      }`}
                    >
                      {item.name}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                      {adder && (
                        <span>
                          Добавил {adder.avatar_emoji} {adder.display_name}
                        </span>
                      )}
                      {buyer && item.is_bought && (
                        <span className="text-green-500">
                          • Купил {buyer.avatar_emoji} {buyer.display_name}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors shrink-0"
                    title="Удалить"
                    aria-label="Удалить товар"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
