import React, { useState, useEffect } from 'react';
import { Database, Smartphone, Tablet, RefreshCw, CheckCircle2, AlertCircle, Search, Filter, Sparkles, Save, Calendar, DollarSign, X, Check, Edit2 } from 'lucide-react';
import { seedFirestoreDevices, fetchFirestoreDevices, updateDeviceBaseValue, SeedResult } from '../lib/deviceSeeder';
import { DeviceCatalogItem } from '../data/deviceCatalogData';

interface DeviceSeederModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeviceSeederModal: React.FC<DeviceSeederModalProps> = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);
  const [devices, setDevices] = useState<DeviceCatalogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');

  // Base value inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadSeededDevices();
    }
  }, [isOpen]);

  const loadSeededDevices = async () => {
    setFetching(true);
    try {
      const items = await fetchFirestoreDevices();
      setDevices(items);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setFetching(false);
    }
  };

  const handleRunSeed = async () => {
    setLoading(true);
    setSeedResult(null);
    try {
      const result = await seedFirestoreDevices();
      setSeedResult(result);
      if (result.success) {
        await loadSeededDevices();
      }
    } catch (err: any) {
      setSeedResult({
        success: false,
        total: 0,
        written: 0,
        errors: [err.message || String(err)],
        message: 'Bulk seeding execution failed.'
      });
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (device: DeviceCatalogItem) => {
    setEditingId(device.id);
    setEditValue((device.base_value || 300).toString());
  };

  const handleSaveBaseValue = async (deviceId: string) => {
    const num = parseFloat(editValue);
    if (isNaN(num) || num < 0) {
      alert('Please enter a valid positive number for base trade value');
      return;
    }

    setSavingId(deviceId);
    try {
      const updated = await updateDeviceBaseValue(deviceId, num);
      setDevices(prev => prev.map(d => d.id === deviceId ? { ...d, base_value: updated.base_value } : d));
      setEditingId(null);
      setSaveSuccessMsg(`Updated ${updated.model} base value to $${updated.base_value}`);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(`Failed to save base value: ${err.message || String(err)}`);
    } finally {
      setSavingId(null);
    }
  };

  if (!isOpen) return null;

  const brands = Array.from(new Set(devices.map(d => d.brand))).sort();
  const years = Array.from<number>(new Set(devices.map(d => Number(d.release_year)))).sort((a: number, b: number) => b - a);

  const filteredDevices = devices.filter(d => {
    const matchesSearch = searchQuery === '' || 
      d.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.series.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.brand.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesBrand = brandFilter === 'ALL' || d.brand === brandFilter;
    const matchesCategory = categoryFilter === 'ALL' || d.category === categoryFilter;
    const matchesYear = yearFilter === 'ALL' || d.release_year.toString() === yearFilter;

    return matchesSearch && matchesBrand && matchesCategory && matchesYear;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-indigo-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 border border-blue-400/30 rounded-xl text-blue-300">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">Neon PostgreSQL Device Catalog</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                  Live DB Active
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                Manage smartphone and tablet models, base trade-in values, and catalog seeding for instant quote pricing.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action & Stats Banner */}
        <div className="p-5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total Database Models
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {fetching ? <RefreshCw className="w-5 h-5 animate-spin text-blue-600" /> : devices.length}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">devices</span>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Catalog Capabilities
              </div>
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mt-1">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Edit base value per device & re-seed anytime
              </div>
            </div>
          </div>

          <button
            onClick={handleRunSeed}
            disabled={loading}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20 ${
              loading
                ? 'bg-blue-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
            }`}
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Seeding Database...</span>
              </>
            ) : (
              <>
                <Database className="w-4 h-4" />
                <span>Re-Seed Device Catalog</span>
              </>
            )}
          </button>
        </div>

        {/* Save success toast */}
        {saveSuccessMsg && (
          <div className="p-3 mx-6 mt-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {/* Feedback Alert */}
        {seedResult && (
          <div className={`p-4 mx-6 mt-4 rounded-xl border text-xs flex items-start gap-3 ${
            seedResult.success 
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' 
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}>
            {seedResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold text-sm">{seedResult.message}</div>
              {seedResult.errors.length > 0 && (
                <ul className="list-disc list-inside mt-1 text-rose-700 dark:text-rose-300">
                  {seedResult.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search model, brand, or series..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Brands</option>
              {brands.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              <option value="smartphone">Smartphones</option>
              <option value="tablet">Tablets</option>
            </select>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Release Years</option>
              {years.map(y => (
                <option key={y} value={y.toString()}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Data Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-800/30 sticky top-0">
                <th className="py-3 px-4">Brand</th>
                <th className="py-3 px-4">Model Name</th>
                <th className="py-3 px-4">Series</th>
                <th className="py-3 px-4">Release Year</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Base Trade Value</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDevices.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      item.brand === 'Apple' ? 'bg-slate-800 dark:bg-slate-200' :
                      item.brand === 'Samsung' ? 'bg-blue-600' :
                      item.brand === 'Google' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`} />
                    {item.brand}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {item.model}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono">
                      {item.series}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {item.release_year}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      item.category === 'smartphone'
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                    }`}>
                      {item.category === 'smartphone' ? <Smartphone className="w-3 h-3" /> : <Tablet className="w-3 h-3" />}
                      {item.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                    {editingId === item.id ? (
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-slate-400">$</span>
                        <input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveBaseValue(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-blue-500 rounded text-right font-bold text-slate-900 dark:text-white focus:outline-none"
                          autoFocus
                        />
                      </div>
                    ) : (
                      <span>${item.base_value || 300}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    {editingId === item.id ? (
                      <button
                        onClick={() => handleSaveBaseValue(item.id)}
                        disabled={savingId === item.id}
                        className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center justify-center mx-auto gap-1 text-[11px] font-semibold px-2"
                        title="Save Base Value"
                      >
                        {savingId === item.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={() => startEditing(item)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1 text-[11px] font-medium"
                        title="Edit Base Value"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredDevices.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    No matching devices found in Neon PostgreSQL database. Click "Re-Seed Device Catalog" above to populate device models.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div>
            Database Storage: <code className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-slate-800 dark:text-slate-200">Neon PostgreSQL (devices table)</code>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-semibold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
