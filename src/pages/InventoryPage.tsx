import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Trash2,
  Edit3,
  Package,
  Recycle,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  Eye,
  Trash,
  Star,
  ArrowUpDown,
} from 'lucide-react';
import { PageContainer } from '../components/PageContainer';
import { PartCard } from '../components/PartCard';
import { Modal } from '../components/Modal';
import { useGameStore } from '../store/useGameStore';
import { PART_TYPE_NAMES } from '../data/defaultConfig';
import type { Part, PartType, Rarity, SortField, SortOrder } from '../types';
import { getRarityColorClass } from '../utils/helpers';

const RARITY_ORDER: Rarity[] = ['legendary', 'epic', 'rare', 'uncommon', 'common'];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'rarity', label: '稀有度' },
  { value: 'name', label: '名称' },
  { value: 'weight', label: '重量' },
  { value: 'energy', label: '能耗' },
  { value: 'durability', label: '耐久度' },
];

export function InventoryPage() {
  const [editingPart, setEditingPart] = useState<Part | null>(null);
  const [showRecycleConfirm, setShowRecycleConfirm] = useState<string | null>(null);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [showSaveViewModal, setShowSaveViewModal] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [showViewList, setShowViewList] = useState(false);

  const parts = useGameStore((s) => s.parts);
  const config = useGameStore((s) => s.config);
  const updatePart = useGameStore((s) => s.updatePart);
  const recyclePart = useGameStore((s) => s.recyclePart);
  const materials = useGameStore((s) => s.materials);
  const views = useGameStore((s) => s.views);
  const activeViewId = useGameStore((s) => s.activeViewId);
  const currentFilter = useGameStore((s) => s.currentFilter);
  const currentSortBy = useGameStore((s) => s.currentSortBy);
  const currentSortOrder = useGameStore((s) => s.currentSortOrder);
  const setFilter = useGameStore((s) => s.setFilter);
  const setSort = useGameStore((s) => s.setSort);
  const resetFilter = useGameStore((s) => s.resetFilter);
  const addView = useGameStore((s) => s.addView);
  const removeView = useGameStore((s) => s.removeView);
  const loadView = useGameStore((s) => s.loadView);

  const activeView = useMemo(
    () => views.find((v) => v.id === activeViewId),
    [views, activeViewId]
  );

  const filteredParts = useMemo(() => {
    let result = [...parts];

    if (currentFilter.searchTerm) {
      const term = currentFilter.searchTerm.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)
      );
    }

    if (currentFilter.types.length > 0) {
      result = result.filter((p) => currentFilter.types.includes(p.type));
    }

    if (currentFilter.rarities.length > 0) {
      result = result.filter((p) => currentFilter.rarities.includes(p.rarity));
    }

    if (currentFilter.sets.length > 0) {
      result = result.filter((p) => p.setBonus && currentFilter.sets.includes(p.setBonus));
    }

    if (currentFilter.durabilityMin !== null) {
      result = result.filter((p) => p.durability >= currentFilter.durabilityMin!);
    }
    if (currentFilter.durabilityMax !== null) {
      result = result.filter((p) => p.durability <= currentFilter.durabilityMax!);
    }

    if (currentFilter.weightMin !== null) {
      result = result.filter((p) => p.weight >= currentFilter.weightMin!);
    }
    if (currentFilter.weightMax !== null) {
      result = result.filter((p) => p.weight <= currentFilter.weightMax!);
    }

    if (currentFilter.energyMin !== null) {
      result = result.filter((p) => p.energy >= currentFilter.energyMin!);
    }
    if (currentFilter.energyMax !== null) {
      result = result.filter((p) => p.energy <= currentFilter.energyMax!);
    }

    result.sort((a, b) => {
      let compareResult = 0;
      switch (currentSortBy) {
        case 'name':
          compareResult = a.name.localeCompare(b.name);
          break;
        case 'weight':
          compareResult = b.weight - a.weight;
          break;
        case 'energy':
          compareResult = b.energy - a.energy;
          break;
        case 'rarity':
          compareResult = RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity);
          break;
        case 'durability':
          compareResult = b.durability - a.durability;
          break;
        default:
          compareResult = 0;
      }
      return currentSortOrder === 'asc' ? -compareResult : compareResult;
    });

    return result;
  }, [parts, currentFilter, currentSortBy, currentSortOrder]);

  const activeFilterTags = useMemo(() => {
    const tags: { label: string; key: string; onRemove: () => void }[] = [];

    if (currentFilter.searchTerm) {
      tags.push({
        label: `搜索: ${currentFilter.searchTerm}`,
        key: 'search',
        onRemove: () => setFilter({ searchTerm: '' }),
      });
    }

    currentFilter.types.forEach((type) => {
      tags.push({
        label: `部位: ${PART_TYPE_NAMES[type]}`,
        key: `type-${type}`,
        onRemove: () =>
          setFilter({ types: currentFilter.types.filter((t) => t !== type) }),
      });
    });

    currentFilter.rarities.forEach((rarity) => {
      tags.push({
        label: `稀有度: ${config.rarities[rarity].name}`,
        key: `rarity-${rarity}`,
        onRemove: () =>
          setFilter({ rarities: currentFilter.rarities.filter((r) => r !== rarity) }),
      });
    });

    currentFilter.sets.forEach((setId) => {
      const setConfig = config.setBonuses[setId];
      if (setConfig) {
        tags.push({
          label: `套装: ${setConfig.name}`,
          key: `set-${setId}`,
          onRemove: () =>
            setFilter({ sets: currentFilter.sets.filter((s) => s !== setId) }),
        });
      }
    });

    if (currentFilter.durabilityMin !== null || currentFilter.durabilityMax !== null) {
      const min = currentFilter.durabilityMin ?? '不限';
      const max = currentFilter.durabilityMax ?? '不限';
      tags.push({
        label: `耐久: ${min}-${max}`,
        key: 'durability',
        onRemove: () => setFilter({ durabilityMin: null, durabilityMax: null }),
      });
    }

    if (currentFilter.weightMin !== null || currentFilter.weightMax !== null) {
      const min = currentFilter.weightMin ?? '不限';
      const max = currentFilter.weightMax ?? '不限';
      tags.push({
        label: `重量: ${min}-${max}`,
        key: 'weight',
        onRemove: () => setFilter({ weightMin: null, weightMax: null }),
      });
    }

    if (currentFilter.energyMin !== null || currentFilter.energyMax !== null) {
      const min = currentFilter.energyMin ?? '不限';
      const max = currentFilter.energyMax ?? '不限';
      tags.push({
        label: `能耗: ${min}-${max}`,
        key: 'energy',
        onRemove: () => setFilter({ energyMin: null, energyMax: null }),
      });
    }

    return tags;
  }, [currentFilter, config, setFilter]);

  const hasActiveFilters = activeFilterTags.length > 0;

  const rarityStats = useMemo(() => {
    const stats: Record<Rarity, number> = {
      common: 0,
      uncommon: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
    };
    parts.forEach((p) => {
      stats[p.rarity]++;
    });
    return stats;
  }, [parts]);

  const setStats = useMemo(() => {
    const stats: Record<string, number> = {};
    parts.forEach((p) => {
      if (p.setBonus) {
        stats[p.setBonus] = (stats[p.setBonus] || 0) + 1;
      }
    });
    return stats;
  }, [parts]);

  const handleEditSave = () => {
    if (editingPart) {
      updatePart(editingPart.id, editingPart);
      setEditingPart(null);
    }
  };

  const handleRecycle = (partId: string) => {
    const part = parts.find((p) => p.id === partId);
    if (part) {
      const rate = config.recyclingRates[part.rarity];
      const gained = Math.floor(part.maxDurability * rate);
      alert(`拆解成功！获得 ${gained} 材料`);
    }
    recyclePart(partId);
    setShowRecycleConfirm(null);
  };

  const toggleType = (type: PartType) => {
    const newTypes = currentFilter.types.includes(type)
      ? currentFilter.types.filter((t) => t !== type)
      : [...currentFilter.types, type];
    setFilter({ types: newTypes });
  };

  const toggleRarity = (rarity: Rarity) => {
    const newRarities = currentFilter.rarities.includes(rarity)
      ? currentFilter.rarities.filter((r) => r !== rarity)
      : [...currentFilter.rarities, rarity];
    setFilter({ rarities: newRarities });
  };

  const toggleSet = (setId: string) => {
    const newSets = currentFilter.sets.includes(setId)
      ? currentFilter.sets.filter((s) => s !== setId)
      : [...currentFilter.sets, setId];
    setFilter({ sets: newSets });
  };

  const handleSaveView = () => {
    if (newViewName.trim()) {
      addView({
        name: newViewName.trim(),
        filter: { ...currentFilter },
        sortBy: currentSortBy,
        sortOrder: currentSortOrder,
      });
      setNewViewName('');
      setShowSaveViewModal(false);
    }
  };

  const handleSortChange = (field: SortField) => {
    if (currentSortBy === field) {
      setSort(field, currentSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSort(field, 'desc');
    }
  };

  return (
    <PageContainer
      title="零件仓库"
      subtitle={`共 ${parts.length} 个零件 | 材料: ${materials}`}
    >
      <div className="card p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-center mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="搜索零件名称或描述..."
              value={currentFilter.searchTerm}
              onChange={(e) => setFilter({ searchTerm: e.target.value })}
              className="input pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowViewList(!showViewList)}
                className="btn btn-secondary flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>{activeView ? activeView.name : '视图'}</span>
                {views.length > 0 && (
                  <span className="bg-neon-blue text-black text-xs px-1.5 rounded-full">
                    {views.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showViewList && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full right-0 mt-2 w-64 bg-background-secondary border border-border-subtle rounded-lg shadow-xl z-50 overflow-hidden"
                  >
                    <div className="p-2 border-b border-border-subtle">
                      <p className="text-xs text-white/50 mb-2">常用视图</p>
                      {views.length === 0 ? (
                        <p className="text-sm text-white/30 text-center py-2">暂无保存的视图</p>
                      ) : (
                        <div className="space-y-1 max-h-60 overflow-y-auto">
                          {views.map((view) => (
                            <div
                              key={view.id}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                                activeViewId === view.id
                                  ? 'bg-neon-blue/20'
                                  : 'hover:bg-white/5'
                              }`}
                            >
                              <button
                                onClick={() => {
                                  loadView(view.id);
                                  setShowViewList(false);
                                }}
                                className="flex-1 text-left flex items-center gap-2"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    activeViewId === view.id
                                      ? 'text-neon-yellow fill-neon-yellow'
                                      : 'text-white/30'
                                  }`}
                                />
                                <span className="text-sm truncate">{view.name}</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeView(view.id);
                                }}
                                className="p-1 hover:bg-red-500/20 rounded text-white/40 hover:text-red-400 transition-colors"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <button
                        onClick={() => {
                          setShowSaveViewModal(true);
                          setShowViewList(false);
                        }}
                        className="w-full btn btn-primary text-sm flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        保存当前视图
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => setShowSaveViewModal(true)}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              保存
            </button>

            {hasActiveFilters && (
              <button
                onClick={resetFilter}
                className="btn btn-ghost flex items-center gap-2 text-red-400 hover:text-red-300"
              >
                <X className="w-4 h-4" />
                清除筛选
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center mb-4">
          <Filter className="w-4 h-4 text-white/50" />
          <span className="text-sm text-white/50">排序:</span>
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSortChange(option.value)}
              className={`px-3 py-1 rounded-lg text-sm flex items-center gap-1 transition-all ${
                currentSortBy === option.value
                  ? 'bg-neon-blue text-black font-medium'
                  : 'bg-background-tertiary text-white/70 hover:bg-white/10'
              }`}
            >
              {option.label}
              {currentSortBy === option.value && (
                <ArrowUpDown
                  className={`w-3 h-3 transition-transform ${
                    currentSortOrder === 'asc' ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            高级筛选
            {showAdvancedFilter ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {showAdvancedFilter && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 border-t border-border-subtle space-y-4">
                <div>
                  <label className="block text-sm text-white/70 mb-2">按部位筛选</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(PART_TYPE_NAMES).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => toggleType(key as PartType)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                          currentFilter.types.includes(key as PartType)
                            ? 'bg-neon-purple text-white font-medium'
                            : 'bg-background-tertiary text-white/60 hover:bg-white/10'
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-2">按稀有度筛选</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(config.rarities).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => toggleRarity(key as Rarity)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all flex items-center gap-1.5 ${
                          currentFilter.rarities.includes(key as Rarity)
                            ? 'font-medium'
                            : 'bg-background-tertiary text-white/60 hover:bg-white/10'
                        }`}
                        style={{
                          backgroundColor: currentFilter.rarities.includes(key as Rarity)
                            ? value.bgColor
                            : undefined,
                          color: currentFilter.rarities.includes(key as Rarity)
                            ? value.color
                            : undefined,
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: value.color }}
                        />
                        {value.name}
                        <span className="text-xs opacity-70">({rarityStats[key as Rarity]})</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-2">按套装筛选</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(config.setBonuses).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => toggleSet(key)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                          currentFilter.sets.includes(key)
                            ? 'bg-neon-green/20 text-neon-green font-medium border border-neon-green/50'
                            : 'bg-background-tertiary text-white/60 hover:bg-white/10'
                        }`}
                      >
                        {value.name}
                        {setStats[key] !== undefined && (
                          <span className="text-xs opacity-70 ml-1">({setStats[key]})</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-2">耐久度区间</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="最小"
                        value={currentFilter.durabilityMin ?? ''}
                        onChange={(e) =>
                          setFilter({
                            durabilityMin: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                      <span className="text-white/40">-</span>
                      <input
                        type="number"
                        placeholder="最大"
                        value={currentFilter.durabilityMax ?? ''}
                        onChange={(e) =>
                          setFilter({
                            durabilityMax: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-2">重量区间</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="最小"
                        value={currentFilter.weightMin ?? ''}
                        onChange={(e) =>
                          setFilter({
                            weightMin: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                      <span className="text-white/40">-</span>
                      <input
                        type="number"
                        placeholder="最大"
                        value={currentFilter.weightMax ?? ''}
                        onChange={(e) =>
                          setFilter({
                            weightMax: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-2">能耗区间</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="最小"
                        value={currentFilter.energyMin ?? ''}
                        onChange={(e) =>
                          setFilter({
                            energyMin: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                      <span className="text-white/40">-</span>
                      <input
                        type="number"
                        placeholder="最大"
                        value={currentFilter.energyMax ?? ''}
                        onChange={(e) =>
                          setFilter({
                            energyMax: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="input flex-1 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border-subtle">
            <span className="text-sm text-white/50">当前筛选:</span>
            {activeFilterTags.map((tag) => (
              <span
                key={tag.key}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-background-tertiary rounded-full text-xs text-white/80"
              >
                {tag.label}
                <button
                  onClick={tag.onRemove}
                  className="ml-1 hover:text-red-400 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border-subtle">
          {Object.entries(config.rarities).map(([key, value]) => (
            <div
              key={key}
              className="flex items-center gap-2 px-3 py-1 rounded-lg text-sm"
              style={{ backgroundColor: value.bgColor, color: value.color }}
            >
              <span className="font-mono font-bold">{rarityStats[key as Rarity]}</span>
              <span>{value.name}</span>
            </div>
          ))}
        </div>
      </div>

      {filteredParts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="card p-12 text-center"
        >
          <Package className="w-16 h-16 mx-auto mb-4 text-white/20" />
          <h3 className="font-display text-xl text-white/50 mb-2">
            {hasActiveFilters ? '没有符合条件的零件' : '仓库空空如也'}
          </h3>
          <p className="text-white/30">
            {hasActiveFilters ? '尝试调整筛选条件' : '去盲盒页面获取一些零件吧！'}
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence>
            {filteredParts.map((part, index) => (
              <motion.div
                key={part.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.03 }}
              >
                <PartCard
                  part={part}
                  size="lg"
                  onEdit={setEditingPart}
                  onRecycle={(id) => setShowRecycleConfirm(id)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal
        isOpen={showSaveViewModal}
        onClose={() => setShowSaveViewModal(false)}
        title="保存视图"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/70 mb-2">视图名称</label>
            <input
              type="text"
              placeholder="输入视图名称..."
              value={newViewName}
              onChange={(e) => setNewViewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveView()}
              className="input"
              autoFocus
            />
          </div>
          <div className="p-3 bg-background-tertiary rounded-lg">
            <p className="text-xs text-white/50 mb-2">将保存以下设置:</p>
            <ul className="text-xs text-white/70 space-y-1">
              <li>• 筛选条件 ({activeFilterTags.length} 个)</li>
              <li>• 排序方式: {SORT_OPTIONS.find((o) => o.value === currentSortBy)?.label}</li>
            </ul>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowSaveViewModal(false)}
              className="btn btn-ghost"
            >
              取消
            </button>
            <button
              onClick={handleSaveView}
              disabled={!newViewName.trim()}
              className="btn btn-primary"
            >
              保存
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={editingPart !== null}
        onClose={() => setEditingPart(null)}
        title="编辑零件属性"
        size="lg"
      >
        {editingPart && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-white/70 mb-1">名称</label>
                <input
                  type="text"
                  value={editingPart.name}
                  onChange={(e) =>
                    setEditingPart({ ...editingPart, name: e.target.value })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">稀有度</label>
                <select
                  value={editingPart.rarity}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      rarity: e.target.value as Rarity,
                    })
                  }
                  className="input"
                >
                  {Object.entries(config.rarities).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">类型</label>
                <select
                  value={editingPart.type}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      type: e.target.value as PartType,
                    })
                  }
                  className="input"
                >
                  {Object.entries(PART_TYPE_NAMES).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">套装词条</label>
                <select
                  value={editingPart.setBonus || ''}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      setBonus: e.target.value || null,
                    })
                  }
                  className="input"
                >
                  <option value="">无</option>
                  {Object.entries(config.setBonuses).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">重量</label>
                <input
                  type="number"
                  value={editingPart.weight}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      weight: Number(e.target.value),
                    })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">能耗</label>
                <input
                  type="number"
                  value={editingPart.energy}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      energy: Number(e.target.value),
                    })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">技能槽</label>
                <input
                  type="number"
                  value={editingPart.skillSlots}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      skillSlots: Number(e.target.value),
                    })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">最大耐久</label>
                <input
                  type="number"
                  value={editingPart.maxDurability}
                  onChange={(e) =>
                    setEditingPart({
                      ...editingPart,
                      maxDurability: Number(e.target.value),
                      durability: Number(e.target.value),
                    })
                  }
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-white/70 mb-1">描述</label>
              <textarea
                value={editingPart.description}
                onChange={(e) =>
                  setEditingPart({ ...editingPart, description: e.target.value })
                }
                className="input min-h-[80px]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => setEditingPart(null)}
                className="btn btn-ghost"
              >
                取消
              </button>
              <button onClick={handleEditSave} className="btn btn-primary">
                保存修改
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRecycleConfirm !== null}
        onClose={() => setShowRecycleConfirm(null)}
        title="确认拆解"
        size="sm"
      >
        {showRecycleConfirm && (
          <div>
            {(() => {
              const part = parts.find((p) => p.id === showRecycleConfirm);
              if (!part) return null;
              const rate = config.recyclingRates[part.rarity];
              const gained = Math.floor(part.maxDurability * rate);

              return (
                <div className="space-y-4">
                  <p className="text-white/70">
                    确定要拆解 <span className={getRarityColorClass(part.rarity)}>{part.name}</span> 吗？
                  </p>
                  <div className="flex items-center gap-2 p-3 bg-background-tertiary rounded-lg">
                    <Recycle className="w-5 h-5 text-neon-green" />
                    <span className="text-white/70">预计回收材料:</span>
                    <span className="font-mono font-bold text-neon-green">+{gained}</span>
                  </div>
                  <p className="text-xs text-white/40">
                    回收率: {Math.round(rate * 100)}% ({config.rarities[part.rarity].name})
                  </p>
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      onClick={() => setShowRecycleConfirm(null)}
                      className="btn btn-ghost"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => handleRecycle(showRecycleConfirm)}
                      className="btn btn-warning"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      确认拆解
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>
    </PageContainer>
  );
}
