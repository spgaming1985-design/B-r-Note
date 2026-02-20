/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Folder, Image as ImageIcon, X, ChevronLeft, Trash2, Maximize2, Edit2, ChevronUp, ChevronDown, Settings, Moon, Sun, Smartphone, Palette, Download, Upload, Check, GripVertical } from 'lucide-react';
import { motion, AnimatePresence, PanInfo, Reorder, useDragControls } from 'motion/react';
import { get, set } from 'idb-keyval';
import { ImageEditor } from './components/ImageEditor';

interface Item {
  id: string;
  name: string;
  imageUrl: string;
}

interface Category {
  id: string;
  name: string;
  items: Item[];
}

const STORAGE_KEY = 'category-gallery-data-v3';
const SETTINGS_KEY = 'category-gallery-settings';

const CategoryItem = ({ category, index, darkMode, setActiveCategoryId, setEditingCategoryId, setEditingName, deleteCategory }: any) => {
  const dragControls = useDragControls();
  return (
    <Reorder.Item
      value={category}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ delay: index * 0.01 }}
      className={`group relative flex items-center justify-between px-6 py-5 cursor-pointer transition-colors border-b last:border-0 ${darkMode ? 'border-white/5 active:bg-white/5' : 'border-black/5 active:bg-black/5'}`}
    >
      <div className="flex items-center gap-4 flex-1">
        <GripVertical 
          size={18} 
          className={`opacity-40 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing p-1 -m-1 ${darkMode ? 'text-white' : 'text-black'}`} 
          onPointerDown={(e) => dragControls.start(e)}
        />
        <div className="flex-1 py-1" onClick={() => setActiveCategoryId(category.id)}>
          <span className="text-lg font-medium tracking-tight">{category.name}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setEditingCategoryId(category.id);
            setEditingName(category.name);
          }}
          className={`p-2 transition-all sm:opacity-0 sm:group-hover:opacity-100 ${darkMode ? 'text-white/20 hover:text-emerald-400' : 'text-black/20 hover:text-emerald-600'}`}
        >
          <Edit2 size={18} />
        </button>
        <button 
          onClick={(e) => deleteCategory(category.id, e)}
          className={`p-2 transition-all sm:opacity-0 sm:group-hover:opacity-100 ${darkMode ? 'text-white/20 hover:text-red-400' : 'text-black/20 hover:text-red-500'}`}
        >
          <Trash2 size={18} />
        </button>
        <ChevronLeft size={20} className={`rotate-180 ${darkMode ? 'text-white/20' : 'text-black/20'}`} />
      </div>
    </Reorder.Item>
  );
};

const NoteItem = ({ item, index, darkMode, setSelectedItemId, setEditingItem, setEditingItemId, setEditingName, deleteItem }: any) => {
  const dragControls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ delay: index * 0.01 }}
      className={`group relative flex items-center justify-between px-6 py-5 cursor-pointer transition-colors border-b last:border-0 ${darkMode ? 'border-white/5 active:bg-white/5' : 'border-black/5 active:bg-black/5'}`}
    >
      <div className="flex items-center gap-4 flex-1">
        <GripVertical 
          size={18} 
          className={`opacity-40 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing p-1 -m-1 ${darkMode ? 'text-white' : 'text-black'}`} 
          onPointerDown={(e) => dragControls.start(e)}
        />
        <div className="flex-1 py-1" onClick={() => setSelectedItemId(item.id)}>
          <span className="text-lg font-medium tracking-tight">{item.name}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setEditingItem(item);
          }}
          className={`p-2 transition-all sm:opacity-0 sm:group-hover:opacity-100 ${darkMode ? 'text-white/20 hover:text-emerald-400' : 'text-black/20 hover:text-emerald-600'}`}
          title="Bild bearbeiten"
        >
          <Palette size={18} />
        </button>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setEditingItemId(item.id);
            setEditingName(item.name);
          }}
          className={`p-2 transition-all sm:opacity-0 sm:group-hover:opacity-100 ${darkMode ? 'text-white/20 hover:text-emerald-400' : 'text-black/20 hover:text-emerald-600'}`}
          title="Name ändern"
        >
          <Edit2 size={18} />
        </button>
        <button 
          onClick={(e) => deleteItem(item.id, e)}
          className={`p-2 transition-all sm:opacity-0 sm:group-hover:opacity-100 ${darkMode ? 'text-white/20 hover:text-red-400' : 'text-black/20 hover:text-red-500'}`}
        >
          <Trash2 size={18} />
        </button>
        <Maximize2 size={18} className={`${darkMode ? 'text-white/20' : 'text-black/20'}`} />
      </div>
    </Reorder.Item>
  );
};

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Settings
  const [darkMode, setDarkMode] = useState(false);
  const [gyroDimming, setGyroDimming] = useState(false);
  const [targetOrientation, setTargetOrientation] = useState<{beta: number, gamma: number} | null>(null);
  const [isDimmed, setIsDimmed] = useState(false);
  const [currentOrientation, setCurrentOrientation] = useState<{beta: number, gamma: number}>({ beta: 0, gamma: 0 });

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [editingName, setEditingName] = useState('');
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isLandscape, setIsLandscape] = useState(window.innerWidth > window.innerHeight);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const dimTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Handle orientation change
  useEffect(() => {
    const handleResize = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load data and settings
  useEffect(() => {
    async function loadData() {
      try {
        const idbData = await get<Category[]>(STORAGE_KEY);
        if (idbData) {
          setCategories(idbData);
        } else {
          const localData = localStorage.getItem('category-gallery-data');
          if (localData) {
            setCategories(JSON.parse(localData));
          }
        }

        const settings = localStorage.getItem(SETTINGS_KEY);
        if (settings) {
          const { darkMode, gyroDimming, targetOrientation } = JSON.parse(settings);
          setDarkMode(darkMode);
          setGyroDimming(gyroDimming);
          if (targetOrientation) setTargetOrientation(targetOrientation);
        }
      } catch (e) {
        console.error('Failed to load data', e);
      } finally {
        setIsInitialLoad(false);
      }
    }
    loadData();
  }, []);

  // Save data
  useEffect(() => {
    if (isInitialLoad) return;
    set(STORAGE_KEY, categories);
  }, [categories, isInitialLoad]);

  // Save settings
  useEffect(() => {
    if (isInitialLoad) return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ darkMode, gyroDimming, targetOrientation }));
  }, [darkMode, gyroDimming, targetOrientation, isInitialLoad]);

  // Gyro Sensor logic
  useEffect(() => {
    if (!gyroDimming || !selectedItemId) {
      setIsDimmed(false);
      if (dimTimeoutRef.current) {
        clearTimeout(dimTimeoutRef.current);
        dimTimeoutRef.current = null;
      }
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const { beta, gamma } = event;
      if (beta === null || gamma === null) return;
      
      setCurrentOrientation({ beta, gamma });

      let isOutOfBounds = false;
      if (targetOrientation) {
        const dBeta = Math.abs(beta - targetOrientation.beta);
        const dGamma = Math.abs(gamma - targetOrientation.gamma);
        isOutOfBounds = dBeta > 30 || dGamma > 30;
      } else {
        isOutOfBounds = Math.abs(beta) > 60 || Math.abs(gamma) > 60;
      }

      if (isOutOfBounds) {
        // If we are out of bounds and not already dimmed/waiting to dim
        if (!dimTimeoutRef.current && !isDimmed) {
          dimTimeoutRef.current = setTimeout(() => {
            setIsDimmed(true);
            dimTimeoutRef.current = null;
          }, 3000);
        }
      } else {
        // If we are back in bounds, cancel any pending dim and undim immediately
        if (dimTimeoutRef.current) {
          clearTimeout(dimTimeoutRef.current);
          dimTimeoutRef.current = null;
        }
        setIsDimmed(false);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (dimTimeoutRef.current) {
        clearTimeout(dimTimeoutRef.current);
        dimTimeoutRef.current = null;
      }
    };
  }, [gyroDimming, selectedItemId, targetOrientation, isDimmed]);

  const activeCategory = categories.find(c => c.id === activeCategoryId);
  const selectedItem = activeCategory?.items.find(i => i.id === selectedItemId);
  const selectedIndex = activeCategory?.items.findIndex(i => i.id === selectedItemId) ?? -1;

  const addCategory = () => {
    if (!newCategoryName.trim()) return;
    const newCat: Category = {
      id: crypto.randomUUID(),
      name: newCategoryName,
      items: []
    };
    setCategories([...categories, newCat]);
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const deleteCategory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Möchtest du diese Kategorie wirklich löschen?')) {
      setCategories(categories.filter(c => c.id !== id));
      if (activeCategoryId === id) setActiveCategoryId(null);
    }
  };

  const renameCategory = () => {
    if (!editingName.trim() || !editingCategoryId) return;
    setCategories(categories.map(c => 
      c.id === editingCategoryId ? { ...c, name: editingName } : c
    ));
    setEditingCategoryId(null);
    setEditingName('');
  };

  const addItem = (imageUrl: string) => {
    if (!newItemName.trim() || !activeCategoryId) return;
    const newItem: Item = {
      id: crypto.randomUUID(),
      name: newItemName,
      imageUrl
    };
    setCategories(categories.map(c => 
      c.id === activeCategoryId ? { ...c, items: [...c.items, newItem] } : c
    ));
    setNewItemName('');
    setIsAddingItem(false);
  };

  const deleteItem = (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Möchtest du diese Noten wirklich löschen?')) {
      setCategories(categories.map(c => 
        c.id === activeCategoryId ? { ...c, items: c.items.filter(i => i.id !== itemId) } : c
      ));
    }
  };

  const renameItem = () => {
    if (!editingName.trim() || !editingItemId || !activeCategoryId) return;
    setCategories(categories.map(c => 
      c.id === activeCategoryId 
        ? { ...c, items: c.items.map(i => i.id === editingItemId ? { ...i, name: editingName } : i) } 
        : c
    ));
    setEditingItemId(null);
    setEditingName('');
  };

  const saveEditedImage = (newImageUrl: string) => {
    if (!editingItem || !activeCategoryId) return;
    setCategories(categories.map(c => 
      c.id === activeCategoryId 
        ? { ...c, items: c.items.map(i => i.id === editingItem.id ? { ...i, imageUrl: newImageUrl } : i) } 
        : c
    ));
    setEditingItem(null);
  };

  const reorderItems = (newItems: Item[]) => {
    if (!activeCategoryId) return;
    setCategories(categories.map(c => 
      c.id === activeCategoryId ? { ...c, items: newItems } : c
    ));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        addItem(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const exportBackup = () => {
    const backupData = {
      categories,
      settings: { darkMode, gyroDimming },
      version: '1.0',
      timestamp: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(backupData)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noten-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.categories && Array.isArray(data.categories)) {
          if (confirm('Möchtest du das Backup importieren? Alle aktuellen Daten werden überschrieben.')) {
            setCategories(data.categories);
            if (data.settings) {
              setDarkMode(data.settings.darkMode ?? false);
              setGyroDimming(data.settings.gyroDimming ?? false);
            }
            alert('Backup erfolgreich importiert!');
            setIsSettingsOpen(false);
          }
        } else {
          alert('Ungültiges Backup-Format.');
        }
      } catch (err) {
        console.error('Import failed', err);
        alert('Fehler beim Importieren des Backups.');
      }
    };
    reader.readAsText(file);
  };

  const calibrateOrientation = () => {
    setTargetOrientation(currentOrientation);
    alert('Position festgelegt! Der Bildschirm bleibt in dieser Ausrichtung hell.');
  };

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (!activeCategory || selectedIndex === -1) return;
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      if (selectedIndex < activeCategory.items.length - 1) {
        setSelectedItemId(activeCategory.items[selectedIndex + 1].id);
      }
    } else if (info.offset.x > swipeThreshold) {
      if (selectedIndex > 0) {
        setSelectedItemId(activeCategory.items[selectedIndex - 1].id);
      }
    }
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${darkMode ? 'bg-[#0A0A0A] text-white selection:bg-emerald-900' : 'bg-[#F5F5F4] text-[#141414] selection:bg-emerald-100'}`}>
      {/* Header */}
      <header className={`sticky top-0 z-10 border-b px-6 py-4 flex items-center justify-between backdrop-blur-md ${darkMode ? 'bg-black/80 border-white/5' : 'bg-white/80 border-black/5'}`}>
        <div className="flex items-center gap-3">
          {activeCategoryId && (
            <button 
              onClick={() => setActiveCategoryId(null)}
              className={`p-2 rounded-full transition-colors ${darkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <h1 className="text-xl font-semibold tracking-tight">
            {activeCategory ? activeCategory.name : 'Meine Kategorien'}
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          {!activeCategoryId && (
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className={`p-2 rounded-full transition-colors ${darkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              <Settings size={20} />
            </button>
          )}
          
          {!activeCategoryId ? (
            <button 
              onClick={() => setIsAddingCategory(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-95 ${darkMode ? 'bg-white text-black hover:bg-white/90' : 'bg-[#141414] text-white hover:bg-black/80'}`}
            >
              <Plus size={18} />
              <span>Kategorie</span>
            </button>
          ) : (
            <button 
              onClick={() => setIsAddingItem(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-95 ${darkMode ? 'bg-white text-black hover:bg-white/90' : 'bg-[#141414] text-white hover:bg-black/80'}`}
            >
              <Plus size={18} />
              <span>Noten</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto">
        {!activeCategoryId ? (
          /* Categories List */
          <Reorder.Group 
            axis="y" 
            values={categories} 
            onReorder={setCategories}
            className={`border-y sm:border sm:rounded-2xl overflow-hidden ${darkMode ? 'bg-[#141414] border-white/5' : 'bg-white border-black/5'}`}
          >
            <AnimatePresence mode="popLayout">
              {categories.map((category, index) => (
                <CategoryItem 
                  key={category.id}
                  category={category}
                  index={index}
                  darkMode={darkMode}
                  setActiveCategoryId={setActiveCategoryId}
                  setEditingCategoryId={setEditingCategoryId}
                  setEditingName={setEditingName}
                  deleteCategory={deleteCategory}
                />
              ))}
            </AnimatePresence>
            
            {categories.length === 0 && !isAddingCategory && (
              <div className={`py-20 flex flex-col items-center justify-center gap-4 ${darkMode ? 'text-white/20' : 'text-black/30'}`}>
                <Folder size={48} strokeWidth={1} />
                <p className="text-lg">Keine Kategorien</p>
              </div>
            )}
          </Reorder.Group>
        ) : (
          /* Items List */
          <Reorder.Group 
            axis="y" 
            values={activeCategory?.items || []} 
            onReorder={reorderItems}
            className={`border-y sm:border sm:rounded-2xl overflow-hidden ${darkMode ? 'bg-[#141414] border-white/5' : 'bg-white border-black/5'}`}
          >
            <AnimatePresence mode="popLayout">
              {activeCategory?.items.map((item, index) => (
                <NoteItem 
                  key={item.id}
                  item={item}
                  index={index}
                  darkMode={darkMode}
                  setSelectedItemId={setSelectedItemId}
                  setEditingItem={setEditingItem}
                  setEditingItemId={setEditingItemId}
                  setEditingName={setEditingName}
                  deleteItem={deleteItem}
                />
              ))}
            </AnimatePresence>

            {activeCategory?.items.length === 0 && !isAddingItem && (
              <div className={`py-20 flex flex-col items-center justify-center gap-4 ${darkMode ? 'text-white/20' : 'text-black/30'}`}>
                <ImageIcon size={48} strokeWidth={1} />
                <p className="text-lg">Keine Noten</p>
              </div>
            )}
          </Reorder.Group>
        )}
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSettingsOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className={`relative w-full max-w-md rounded-3xl shadow-2xl p-8 ${darkMode ? 'bg-[#1A1A1A] text-white' : 'bg-white text-black'}`}>
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">Einstellungen</h2>
                <button onClick={() => setIsSettingsOpen(false)} className={`p-2 rounded-full ${darkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}><X size={24} /></button>
              </div>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {darkMode ? <Moon size={20} className="text-emerald-400" /> : <Sun size={20} className="text-orange-500" />}
                    <span className="font-medium">Dark Mode</span>
                  </div>
                  <button onClick={() => setDarkMode(!darkMode)} className={`w-12 h-6 rounded-full transition-colors relative ${darkMode ? 'bg-emerald-500' : 'bg-black/10'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${darkMode ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone size={20} className={gyroDimming ? 'text-emerald-400' : 'text-black/20'} />
                    <div>
                      <span className="font-medium block">Dimmen</span>
                      <span className="text-xs opacity-40">Bildschirm dunkelt ab beim Neigen</span>
                    </div>
                  </div>
                  <button onClick={() => setGyroDimming(!gyroDimming)} className={`w-12 h-6 rounded-full transition-colors relative ${gyroDimming ? 'bg-emerald-500' : 'bg-black/10'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gyroDimming ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>

                {gyroDimming && (
                  <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-white/5 border-white/10' : 'bg-black/5 border-black/10'}`}>
                    <p className="text-sm mb-4 opacity-70">Halte das Smartphone in der gewünschten Position und klicke auf "Festlegen".</p>
                    <button 
                      onClick={calibrateOrientation}
                      className="w-full py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Check size={18} />
                      <span>Position festlegen</span>
                    </button>
                    {targetOrientation && (
                      <p className="text-[10px] mt-2 opacity-30 font-mono text-center">
                        Gespeichert: B:{Math.round(targetOrientation.beta)}° G:{Math.round(targetOrientation.gamma)}°
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-6 border-t border-black/10 dark:border-white/10 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-40">Datensicherung</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={exportBackup}
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'}`}
                    >
                      <Download size={18} />
                      <span>Backup</span>
                    </button>
                    <button 
                      onClick={() => backupInputRef.current?.click()}
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${darkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'}`}
                    >
                      <Upload size={18} />
                      <span>Import</span>
                    </button>
                    <input 
                      type="file" 
                      ref={backupInputRef} 
                      onChange={importBackup} 
                      accept=".json" 
                      className="hidden" 
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals (Add/Edit) */}
      <AnimatePresence>
        {(isAddingCategory || editingCategoryId || isAddingItem || editingItemId) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setIsAddingCategory(false); setEditingCategoryId(null); setIsAddingItem(false); setEditingItemId(null); }} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className={`relative w-full max-w-md rounded-3xl shadow-2xl p-8 ${darkMode ? 'bg-[#1A1A1A] text-white' : 'bg-white text-black'}`}>
              <h2 className="text-2xl font-bold mb-6">
                {isAddingCategory ? 'Neue Kategorie' : editingCategoryId ? 'Kategorie umbenennen' : isAddingItem ? 'Neue Noten' : 'Noten umbenennen'}
              </h2>
              
              {isAddingItem ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider opacity-40 mb-2 block">Name</label>
                    <input autoFocus type="text" placeholder="z.B. Mein Urlaubsbild" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className={`w-full px-4 py-3 rounded-xl border outline-none transition-all ${darkMode ? 'bg-white/5 border-white/10 focus:border-emerald-500' : 'bg-black/5 border-black/10 focus:border-emerald-500'}`} />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider opacity-40 mb-2 block">Bild auswählen</label>
                    <button onClick={() => fileInputRef.current?.click()} className={`w-full aspect-video border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-2 transition-all group ${darkMode ? 'border-white/10 hover:border-emerald-500 hover:bg-white/5' : 'border-black/10 hover:border-emerald-500 hover:bg-emerald-50'}`}>
                      <ImageIcon size={32} className="opacity-20 group-hover:text-emerald-500 transition-colors" />
                      <span className="text-sm opacity-40 group-hover:text-emerald-400">Galerie öffnen</span>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                  </div>
                </div>
              ) : (
                <input 
                  autoFocus 
                  type="text" 
                  placeholder="Name..." 
                  value={isAddingCategory ? newCategoryName : editingName} 
                  onChange={(e) => isAddingCategory ? setNewCategoryName(e.target.value) : setEditingName(e.target.value)} 
                  onKeyDown={(e) => e.key === 'Enter' && (isAddingCategory ? addCategory() : editingCategoryId ? renameCategory() : renameItem())}
                  className={`w-full px-4 py-3 rounded-xl border outline-none transition-all mb-6 ${darkMode ? 'bg-white/5 border-white/10 focus:border-emerald-500' : 'bg-black/5 border-black/10 focus:border-emerald-500'}`} 
                />
              )}

              <div className="flex gap-3 mt-8">
                <button onClick={() => { setIsAddingCategory(false); setEditingCategoryId(null); setIsAddingItem(false); setEditingItemId(null); }} className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${darkMode ? 'hover:bg-white/5 text-white/60' : 'hover:bg-black/5 text-black/60'}`}>Abbrechen</button>
                {!isAddingItem && (
                  <button 
                    onClick={() => isAddingCategory ? addCategory() : editingCategoryId ? renameCategory() : renameItem()} 
                    disabled={isAddingCategory ? !newCategoryName.trim() : !editingName.trim()}
                    className={`flex-1 px-4 py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${darkMode ? 'bg-white text-black hover:bg-white/90' : 'bg-[#141414] text-white hover:bg-black/80'}`}
                  >
                    {isAddingCategory ? 'Erstellen' : 'Speichern'}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Image Editor */}
      <AnimatePresence>
        {editingItem && (
          <ImageEditor 
            imageUrl={editingItem.imageUrl}
            darkMode={darkMode}
            onSave={saveEditedImage}
            onCancel={() => setEditingItem(null)}
          />
        )}
      </AnimatePresence>

      {/* Fullscreen Image Viewer */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className={`fixed inset-0 z-[100] bg-black flex items-center justify-center overflow-hidden ${isLandscape ? 'touch-pan-y' : 'touch-none'} ${isLandscape ? 'landscape-viewer' : ''}`}
          >
            {/* Dimming Overlay */}
            <AnimatePresence>
              {isDimmed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.95 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black z-[105] pointer-events-none" />
              )}
            </AnimatePresence>

            <button onClick={() => setSelectedItemId(null)} className="absolute top-6 right-6 z-[110] p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all"><X size={24} /></button>
            <div className="absolute top-6 left-6 z-[110] text-white/60 text-sm font-mono">{selectedIndex + 1} / {activeCategory?.items.length}</div>

            <motion.div 
              key={selectedItem.id} 
              drag="x"
              dragConstraints={{ left: 0, right: 0 }} 
              dragElastic={0.2}
              onDragEnd={handleDragEnd} 
              className={`w-full h-full flex justify-center ${isLandscape ? 'overflow-y-auto touch-pan-y items-start' : 'items-center'}`}
            >
              <motion.img 
                initial={{ scale: 0.9, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                exit={{ scale: 0.9, opacity: 0 }} 
                transition={{ type: 'spring', damping: 25, stiffness: 300 }} 
                src={selectedItem.imageUrl} 
                alt={selectedItem.name} 
                className={`${isLandscape ? 'w-full h-auto object-contain mt-0' : 'max-w-full max-h-full object-contain'} pointer-events-none`} 
              />
            </motion.div>

            {!isLandscape && (
              <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-2 z-[110]">
                {activeCategory?.items.map((_, idx) => (
                  <div key={idx} className={`w-1.5 h-1.5 rounded-full transition-all ${idx === selectedIndex ? 'bg-white w-4' : 'bg-white/20'}`} />
                ))}
              </div>
            )}
            
            {isLandscape && (
              <div className="absolute bottom-4 right-6 z-[110] flex gap-2">
                <button 
                  disabled={selectedIndex === 0}
                  onClick={() => activeCategory && setSelectedItemId(activeCategory.items[selectedIndex - 1].id)}
                  className="p-3 bg-white/10 text-white rounded-full backdrop-blur-md disabled:opacity-20"
                >
                  <ChevronLeft size={20} />
                </button>
                <button 
                  disabled={activeCategory && selectedIndex === activeCategory.items.length - 1}
                  onClick={() => activeCategory && setSelectedItemId(activeCategory.items[selectedIndex + 1].id)}
                  className="p-3 bg-white/10 text-white rounded-full backdrop-blur-md disabled:opacity-20"
                >
                  <ChevronLeft size={20} className="rotate-180" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
