import React, { useState, useEffect } from 'react';
import { CustodyInventoryItem, Partner } from '../types.js';
import { fetchCustodyInventory, addCustodyInventoryItem, updateCustodyInventoryStatus } from '../lib/api.js';
import { useToast } from '../context/ToastContext.js';
import {
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Building2,
  DollarSign,
  Truck,
  CheckCircle2,
  Clock,
  Send,
  Lock,
  Tag
} from 'lucide-react';

interface CustodyInventoryPanelProps {
  userToken: string;
  partnerUser: Partner;
  coopId: string;
}

export const CustodyInventoryPanel: React.FC<CustodyInventoryPanelProps> = ({
  userToken,
  partnerUser,
  coopId
}) => {
  const toast = useToast();
  const [items, setItems] = useState<CustodyInventoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // New item form
  const [ownerName, setOwnerName] = useState<string>('Capital City Device Exchange');
  const [ownerId, setOwnerId] = useState<string>('coop_austin');
  const [brand, setBrand] = useState<string>('Apple');
  const [model, setModel] = useState<string>('iPhone 15 Pro');
  const [storage, setStorage] = useState<string>('256GB');
  const [condition, setCondition] = useState<string>('like_new');
  const [imei, setImei] = useState<string>('');
  const [value, setValue] = useState<number>(650);
  const [fee, setFee] = useState<number>(50);
  const [saving, setSaving] = useState<boolean>(false);

  const loadCustody = async () => {
    setLoading(true);
    try {
      const res = await fetchCustodyInventory(userToken, coopId);
      setItems(res.items || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load custody inventory', 'Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustody();
  }, [coopId]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await addCustodyInventoryItem(
        {
          owner_coop_id: ownerId,
          owner_coop_name: ownerName,
          device_brand: brand,
          device_model: model,
          device_storage: storage,
          device_condition: condition,
          imei,
          value_dollars: Number(value),
          monthly_custody_fee: Number(fee)
        },
        userToken
      );
      toast.success(res.message || 'Device added to custody vault!', 'Vault Updated');
      setShowAddModal(false);
      loadCustody();
    } catch (err: any) {
      toast.error(err.message || 'Failed to log custody item', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await updateCustodyInventoryStatus(id, newStatus, userToken);
      toast.success(res.message || 'Custody item status updated', 'Status Updated');
      loadCustody();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update custody status', 'Error');
    }
  };

  const totalVaultValue = items.reduce((acc, i) => acc + i.value_dollars, 0);
  const totalMonthlyFees = items
    .filter((i) => i.custody_agreement_active)
    .reduce((acc, i) => acc + i.monthly_custody_fee, 0);

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-800">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 text-[10px] font-mono font-bold uppercase tracking-wider">
              Tier 3 Vault Sovereign Feature
            </span>
            <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
              Active Custody Revenue
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-indigo-400" />
            <span>Cross-Store Inventory Custody Vault</span>
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Maintain selective inventory in your vault for other stores at a agreed custody rate (e.g. $50/mo per store). Fulfill dropship transfers or hold devices safely with immutable custody event logs.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            type="button"
            onClick={loadCustody}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Vault</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Log Custody Device</span>
          </button>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Vault Items Stored</span>
          <span className="text-2xl font-bold font-mono tracking-tight text-slate-900">{items.length} Devices</span>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest block flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            <span>Monthly Custody Fee Revenue</span>
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight text-emerald-700">${totalMonthlyFees} / mo</span>
        </div>

        <div className="bg-indigo-50/50 border border-indigo-200 p-4 rounded-xl shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest block flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>Total Vault Asset Value</span>
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight text-indigo-900">${totalVaultValue}</span>
        </div>
      </div>

      {/* CUSTODY ITEMS TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h3 className="font-extrabold text-slate-900 text-sm">Vault Items Held for Partner Stores</h3>
          </div>
          <span className="text-xs font-mono text-slate-500 font-medium">Agreement Rate: $50/mo per store</span>
        </div>

        {items.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No Custody Items in Vault</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Store devices belonging to other co-op partners and charge a monthly agreement custody fee ($50/mo).
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all"
            >
              Add First Custody Device
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-3.5">Device Description</th>
                  <th className="p-3.5">Owner Partner Store</th>
                  <th className="p-3.5">IMEI</th>
                  <th className="p-3.5">Asset Value</th>
                  <th className="p-3.5">Custody Fee</th>
                  <th className="p-3.5">Vault Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>{item.device_brand} {item.device_model}</div>
                      <div className="text-[10px] font-normal text-slate-500 font-mono">
                        {item.device_storage} • {item.device_condition.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.owner_coop_name}</span>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-slate-600">{item.imei || 'N/A'}</td>
                    <td className="p-3.5 font-mono font-bold text-emerald-700">${item.value_dollars}</td>
                    <td className="p-3.5 font-mono font-extrabold text-indigo-600">
                      ${item.monthly_custody_fee}/mo
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                          item.status === 'in_vault'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : item.status === 'ship_requested'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {item.status === 'in_vault' && 'In Vault'}
                        {item.status === 'ship_requested' && 'Ship Requested'}
                        {item.status === 'transferred' && 'Transferred'}
                        {item.status === 'sold' && 'Sold'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1">
                      {item.status === 'in_vault' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.id, 'ship_requested')}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] transition-colors border border-indigo-200"
                        >
                          Request Ship
                        </button>
                      )}
                      {item.status === 'ship_requested' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.id, 'transferred')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition-colors"
                        >
                          Mark Transferred
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD ITEM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-5 border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Package className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Log Device into Vault Custody</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Owner Store Name</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Lone Star Mobile Trade-In"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Brand</label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Apple">Apple</option>
                    <option value="Samsung">Samsung</option>
                    <option value="Google">Google</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Model</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
                    placeholder="e.g. iPhone 15 Pro Max"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Storage</label>
                  <input
                    type="text"
                    value={storage}
                    onChange={(e) => setStorage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
                    placeholder="256GB"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
                  >
                    <option value="like_new">Like New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="broken">Broken</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Value ($)</label>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">IMEI (15 digits)</label>
                  <input
                    type="text"
                    value={imei}
                    onChange={(e) => setImei(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    placeholder="359012384910293"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Monthly Custody Fee ($)</label>
                  <input
                    type="number"
                    value={fee}
                    onChange={(e) => setFee(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-emerald-700 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm flex items-center gap-1.5"
                >
                  {saving ? 'Logging...' : 'Confirm Vault Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
