import React from 'react';
import { Radio, AlertTriangle, CheckCircle, Ship, Train, Activity } from 'lucide-react';

export const StatusBulletin: React.FC = () => {
  const alerts = [
    {
      id: 'green_line',
      icon: Train,
      title: 'Green Line Metro (Underwater)',
      status: 'Normal Service',
      note: 'Underwater river tunnel section running at 8-min headways between Howrah & Esplanade.',
      type: 'success',
      tag: 'VERIFIED'
    },
    {
      id: 'ferry_grid',
      icon: Ship,
      title: 'Hooghly River Ferries',
      status: 'Normal Service',
      note: 'Howrah Ghat ↔ Fairlie Place & Babu Ghat operational with regular 10-min departures.',
      type: 'success',
      tag: 'VERIFIED'
    },
    {
      id: 'road_corridor',
      icon: Activity,
      title: 'Ultadanga & EM Bypass',
      status: 'Moderate Peak Density',
      note: 'Feeder auto queues active at Hudco crossing; expect 6-10 min boarding buffer.',
      type: 'warning',
      tag: 'ESTIMATED'
    }
  ];

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-slate-400" />
            Live Kolkata Transit Bulletin
          </h3>
        </div>
        <span className="text-[10px] font-semibold text-slate-400">
          Updated: Just now
        </span>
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
                  ? 'bg-emerald-50/50 border-emerald-200/80 text-emerald-950' 
                  : 'bg-amber-50/50 border-amber-200/80 text-amber-950'
              }`}
            >
              <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                isSuccess ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[11px] truncate">{alert.title}</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                    isSuccess ? 'bg-emerald-200/70 text-emerald-800' : 'bg-amber-200/70 text-amber-800'
                  }`}>
                    {alert.tag}
                  </span>
                </div>
                <div className={`text-[10px] font-semibold mt-0.5 ${
                  isSuccess ? 'text-emerald-700' : 'text-amber-700'
                }`}>
                  {alert.status}
                </div>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-tight">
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
