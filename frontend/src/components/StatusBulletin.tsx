import React from 'react';
import { Radio, Ship, Train, Activity } from 'lucide-react';

export const StatusBulletin: React.FC = () => {
  const alerts = [
    {
      id: 'green_line',
      icon: Train,
      title: 'Green Line Metro (Underwater)',
      status: 'Published Schedule Active',
      note: 'Howrah Maidan ↔ Salt Lake Sector V operating on official distance slab (₹5–₹20).',
      type: 'success',
      tag: 'OFFICIAL',
    },
    {
      id: 'ferry_grid',
      icon: Ship,
      title: 'Hooghly River Ferries',
      status: 'Jetty Schedule Active',
      note: 'Howrah Ghat ↔ Fairlie Place & Babu Ghat operational (₹6 official crossing).',
      type: 'success',
      tag: 'OFFICIAL',
    },
    {
      id: 'road_corridor',
      icon: Activity,
      title: 'Surface Buses & Yellow Taxis',
      status: 'Estimated Road Telemetry',
      note: 'Live municipal bus/cab GPS unavailable; travel times & fares use OSRM + WB tariff formulas.',
      type: 'warning',
      tag: 'ESTIMATED',
    },
  ];

  return (
    <div className="bg-[#0D1627] rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F1F5F9] flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#06D6C8]" />
            Kolkata Transit Corridor Status
          </h3>
        </div>
        <span className="text-[10px] font-semibold text-[#64748B]">Tariff & Schedule Verified</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {alerts.map((alert) => {
          const Icon = alert.icon;
          const isSuccess = alert.type === 'success';
          return (
            <div
              key={alert.id}
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                isSuccess
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-[#F1F5F9]'
                  : 'bg-[#F59E0B]/10 border-[#F59E0B]/25 text-[#F1F5F9]'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                  isSuccess
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[11px] truncate">{alert.title}</span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      isSuccess
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                    }`}
                  >
                    {alert.tag}
                  </span>
                </div>
                <div
                  className={`text-[10px] font-semibold mt-0.5 ${
                    isSuccess ? 'text-emerald-300' : 'text-[#F59E0B]'
                  }`}
                >
                  {alert.status}
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1 line-clamp-2 leading-tight">
                  {alert.note}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
