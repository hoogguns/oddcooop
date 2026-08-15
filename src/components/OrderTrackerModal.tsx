import React, { useState, useEffect } from 'react';
import { Order, OrderEvent } from '../types.js';
import {
  X,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  Search,
  Phone,
  Sparkles,
  Radio,
  Store
} from 'lucide-react';
import { fetchOrderDetail, trackOrdersByPhone } from '../lib/api.js';
import { LiveDriverTrackerMap } from './LiveDriverTrackerMap.js';

interface OrderTrackerModalProps {
  orderId?: string | null;
  initialPhone?: string;
  onClose: () => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  orderId,
  initialPhone = '',
  onClose
}) => {
  const [phoneInput, setPhoneInput] = useState<string>(initialPhone);
  const [searching, setSearching] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [ordersList, setOrdersList] = useState<Array<{ order: Order; events: OrderEvent[] }>>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  
  // Courier search simulation state
  const [searchingCourier, setSearchingCourier] = useState<boolean>(false);
  const [courierFoundStore, setCourierFoundStore] = useState<string | null>(null);

  // Load order by direct ID if provided
  useEffect(() => {
    if (orderId) {
      fetchOrderDetail(orderId)
        .then((res) => {
          setOrdersList([{ order: res.order, events: res.events }]);
          setSelectedIndex(0);
          triggerCourierSimulation(res.order);
        })
        .catch((err) => {
          console.error('Failed to load order:', err);
        });
    } else if (initialPhone) {
      handleSearchByPhone(initialPhone);
    }
  }, [orderId, initialPhone]);

  const triggerCourierSimulation = (ord: Order) => {
    if (ord.seller_chose_sameday && (ord.status === 'pending' || ord.status === 'assigned')) {
      setSearchingCourier(true);
      setCourierFoundStore(null);
      const timer = setTimeout(() => {
        setSearchingCourier(false);
        setCourierFoundStore(ord.store_name || 'Active Partner Store Fleet');
      }, 2500);
      return () => clearTimeout(timer);
    }
  };

  const handleSearchByPhone = async (phoneToSearch?: string) => {
    const targetPhone = phoneToSearch || phoneInput;
    if (!targetPhone.trim()) {
      setErrorMsg('Please enter your mobile cell phone number.');
      return;
    }

    setSearching(true);
    setErrorMsg('');
    try {
      const res = await trackOrdersByPhone(targetPhone);
      setOrdersList(res.orders);
      setSelectedIndex(0);
      if (res.orders.length > 0) {
        triggerCourierSimulation(res.orders[0].order);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'No orders found for this phone number.');
      setOrdersList([]);
    } finally {
      setSearching(false);
    }
  };

  const activeItem = ordersList[selectedIndex];
  const order = activeItem?.order;
  const events = activeItem?.events || [];

  const steps = [
    { id: 'pending', label: 'Order Confirmed', icon: Clock },
    { id: 'assigned', label: 'Courier Assigned', icon: Truck },
    { id: 'en_route', label: 'Courier En Route', icon: Truck },
    { id: 'arrived', label: 'Arrived at Doorstep', icon: MapPin },
    { id: 'verified', label: 'Door Check Verified', icon: ShieldCheck },
    { id: 'paid', label: 'Instant Payment Paid', icon: DollarSign }
  ];

  const getStepIndex = (status: string) => {
    const idx = steps.findIndex((s) => s.id === status);
    return idx >= 0 ? idx : 0;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm p-3 sm:p-6 flex min-h-full items-center justify-center text-center animate-fade-in">
      <div className="relative w-full max-w-2xl my-auto rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 text-left shadow-2xl text-slate-900 space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* TOP HEADER & PHONE SEARCH FORM */}
        <div className="space-y-4">
          <div>
            <span className="px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold border border-indigo-200 uppercase tracking-wider">
              Consumer Self-Service Portal
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-1 flex items-center gap-2">
              <Truck className="w-5 h-5 text-indigo-600" />
              <span>Track Your Device Sell Request</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter the mobile cell phone number used when placing your request to track order status and live courier positioning.
            </p>
          </div>

          {/* PHONE SEARCH BAR */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchByPhone();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="tel"
                placeholder="Enter cell phone # (e.g. 801-555-0144)"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? 'Searching Orders...' : 'Track Orders'}</span>
            </button>
          </form>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ORDER SELECTOR TABS IF MULTIPLE MATCHES */}
          {ordersList.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Orders:</span>
              {ordersList.map((item, idx) => (
                <button
                  key={item.order.id}
                  onClick={() => {
                    setSelectedIndex(idx);
                    triggerCourierSimulation(item.order);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all border ${
                    idx === selectedIndex
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  #{item.order.order_number} ({item.order.device_model})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ORDER DETAILS PANEL */}
        {order ? (
          <div className="space-y-5 pt-2 border-t border-slate-200">
            {/* ORDER INFO BAR */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    {order.order_number}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {order.seller_chose_sameday ? 'Instant Same-Day Courier' : 'Standard Mail-In Service'}
                  </span>
                </div>
                <h4 className="text-lg font-extrabold text-slate-900 mt-1">
                  {order.device_brand} {order.device_model} ({order.device_storage})
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pickup: <strong className="text-slate-900 font-semibold">{order.pickup_address} ({order.pickup_zip})</strong>
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Locked Payout</div>
                <div className="text-2xl font-black font-mono text-emerald-600">${order.final_payout}</div>
              </div>
            </div>

            {/* SEARCHING FOR STORE COURIER SIMULATION BANNER */}
            {searchingCourier && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-900 to-slate-900 text-white border border-indigo-700 shadow-lg flex items-center gap-3 animate-pulse">
                <Radio className="w-6 h-6 text-cyan-400 animate-spin shrink-0" />
                <div>
                  <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                    Searching for active store courier in ZIP {order.pickup_zip}...
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Locating responsible partner store dispatch for your territory...
                  </div>
                </div>
              </div>
            )}

            {!searchingCourier && (courierFoundStore || order.store_name) && order.seller_chose_sameday && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2.5">
                  <Store className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      Active Store Courier Assigned: <span className="text-emerald-700">{order.store_name || courierFoundStore}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Courier: <strong className="text-slate-900">{order.driver_name || 'Store Fleet Courier'}</strong> • Territory ZIP: <strong className="font-mono text-slate-800">{order.pickup_zip}</strong>
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
                  Active Dispatch
                </span>
              </div>
            )}

            {/* LIVE GPS COURIER MAP VIEW (For Same-Day Instant Orders) */}
            {order.seller_chose_sameday && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                  <span>Live Courier GPS Location Map</span>
                </div>
                <LiveDriverTrackerMap order={order} isConnected={true} />
              </div>
            )}

            {/* STEP PROGRESSION TIMELINE */}
            <div className="space-y-3 pt-2">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Realtime Order Progression
              </div>

              <div className="relative border-l-2 border-slate-200 pl-6 space-y-4">
                {steps.map((st, idx) => {
                  const currentStepIdx = getStepIndex(order.status);
                  const isCompleted = idx <= currentStepIdx;
                  const isCurrent = idx === currentStepIdx;

                  return (
                    <div key={st.id} className="relative flex items-center justify-between">
                      <div
                        className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-emerald-600 border-emerald-500 ring-2 ring-emerald-100'
                            : 'bg-white border-slate-300'
                        }`}
                      />
                      
                      <span
                        className={`text-xs font-bold ${
                          isCurrent
                            ? 'text-indigo-600'
                            : isCompleted
                            ? 'text-slate-900'
                            : 'text-slate-400'
                        }`}
                      >
                        {st.label}
                      </span>

                      {isCompleted && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* EVENT AUDIT LOG */}
            {events.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Audit History
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] font-mono text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {events.map((e) => (
                    <div key={e.id} className="flex justify-between">
                      <span>
                        [{new Date(e.timestamp).toLocaleTimeString()}] <strong className="text-slate-900">{e.actor_name}</strong>: {e.action}
                      </span>
                      <span className="text-emerald-700 font-bold">{e.new_status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 space-y-2">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <h5 className="text-sm font-bold text-slate-700">Enter Cell Phone Number Above</h5>
            <p className="text-xs text-slate-500">
              Type the phone number used during checkout to track status and view live courier GPS position.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
