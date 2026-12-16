import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, Lock, Plus, Sparkles, Unlock } from 'lucide-react';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import { usePhase3Rules } from '../../../context/PlatformBusinessRulesPhase3Context';
import { VerticalRulesBundle } from '../../../types/platformBusinessRulesPhase3';
import { CatalogStatusBadge, formatMoney } from '../phase2/Phase2SharedUi';
import {
  VerticalRulesWorkspaceLayout,
  WorkflowConfigurator,
} from './Phase3SharedSections';

// ---------------------------------------------------------------------------
// 1. Tours Rules Page
// ---------------------------------------------------------------------------

export const ToursRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, dateAvailability, saveDateAvailability } = usePhase2Catalog();

  const saved = getVerticalRules('vert_tours')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  const [newLanguage, setNewLanguage] = useState('');
  const [newDepartureDate, setNewDepartureDate] = useState('2026-12-22');
  const [newDepartureCapacity, setNewDepartureCapacity] = useState('18');
  const [newBlockedDate, setNewBlockedDate] = useState('2026-12-28');
  const [newBlockedReason, setNewBlockedReason] = useState('Mekong River Charter Reserved');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const tours = draft.tours!;
  const tourProducts = products.filter((p) => p.verticalId === 'vert_tours');
  const tourDates = dateAvailability.filter((d) => d.verticalId === 'vert_tours');

  const handleAddLanguage = () => {
    const clean = newLanguage.trim();
    if (!clean) return;
    if (!tours.supportedGuideLanguages.includes(clean)) {
      setDraft({
        ...draft,
        tours: {
          ...tours,
          supportedGuideLanguages: [...tours.supportedGuideLanguages, clean],
        },
      });
    }
    setNewLanguage('');
  };

  const handleSaveDepartureCapacity = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProduct = tourProducts[0];
    if (!targetProduct || !newDepartureDate) return;
    const cap = Number(newDepartureCapacity);
    if (Number.isNaN(cap) || cap < 0) return;
    const existing = tourDates.find((d) => d.date === newDepartureDate);
    saveDateAvailability({
      id: existing?.id,
      productId: targetProduct.id,
      verticalId: 'vert_tours',
      unitLabel: existing?.unitLabel ?? 'Departure Seats',
      date: newDepartureDate,
      totalCapacity: cap,
      reservedCount: existing?.reservedCount ?? 0,
    });
    setBannerMsg(`Updated Tours departure seat quota for ${newDepartureDate} (${cap} seats).`);
  };

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_tours', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Tours Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_tours', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Tours Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Tours Booking, Departures & Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Participant & Booking Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Tour Participant, Cutoff & Guide Language Rules
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Configure seat bounds, departure cutoffs, private charter toggles, child discounts, and weather rescheduling.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirmation Mode
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, instantConfirmation: !tours.instantConfirmation },
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                    tours.instantConfirmation
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-amber-400 bg-amber-50 text-amber-800'
                  }`}
                >
                  {tours.instantConfirmation ? 'Instant Confirmation' : 'Operator Approval Required'}
                </button>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Min Participants / Booking
                </label>
                <input
                  type="number"
                  min="1"
                  value={tours.minParticipants}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, minParticipants: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Participants / Departure
                </label>
                <input
                  type="number"
                  min="1"
                  value={tours.maxParticipants}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, maxParticipants: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Booking Cutoff (Hours Before)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tours.bookingCutoffHours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, bookingCutoffHours: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Advance Window (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={tours.maxAdvanceDays}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, maxAdvanceDays: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Meeting Point Check-in (mins prior)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tours.meetingCheckInMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, meetingCheckInMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Child Discount (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tours.childDiscountPercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, childDiscountPercent: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, allowPrivateCharter: !tours.allowPrivateCharter },
                    })
                  }
                  className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                    tours.allowPrivateCharter
                      ? 'border-orange-500 bg-orange-50 text-orange-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Private Charter: {tours.allowPrivateCharter ? 'Enabled' : 'Off'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Weather Reschedule Policy
                </label>
                <input
                  type="text"
                  value={tours.weatherReschedulePolicy}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tours: { ...tours, weatherReschedulePolicy: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Supported Guide Languages ({tours.supportedGuideLanguages.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        tours: { ...tours, requirePickupLocation: !tours.requirePickupLocation },
                      })
                    }
                    className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      tours.requirePickupLocation
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Hotel Pickup Req: {tours.requirePickupLocation ? 'Yes' : 'No'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {tours.supportedGuideLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 font-medium text-slate-800"
                    >
                      <span>{lang}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            tours: {
                              ...tours,
                              supportedGuideLanguages: tours.supportedGuideLanguages.filter(
                                (l) => l !== lang
                              ),
                            },
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      placeholder="Add language"
                      className="w-28 px-2 py-1 border border-slate-300 rounded text-[11px] bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddLanguage}
                      className="px-2 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* B. Departure Availability Linked to Phase 2 */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-orange-600" />
                  <span>B. Departure Capacity & Blackout Dates (Phase 2 Sync)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Live tour departure dates synced from Phase 2 Inventory plus blocked charter dates.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {tourProducts.length} Tour Packages · {tourDates.length} Scheduled Dates
              </span>
            </div>

            {/* Linked Tour Packages */}
            {tourProducts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {tourProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.name.en}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.pricingModel} · {formatMoney(p.basePrice, p.currency)}
                      </p>
                    </div>
                    <CatalogStatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Departure dates list + quick capacity editor */}
              <div className="space-y-3">
                <form
                  onSubmit={handleSaveDepartureCapacity}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Departure Date
                    </label>
                    <input
                      type="date"
                      value={newDepartureDate}
                      onChange={(e) => setNewDepartureDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Total Seats
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newDepartureCapacity}
                      onChange={(e) => setNewDepartureCapacity(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="sm:col-span-3 py-1.5 px-3 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                  >
                    Set Seats
                  </button>
                </form>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Unit</th>
                        <th className="py-2 px-3">Booked / Cap</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {tourDates.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                            {d.date}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{d.unitLabel}</td>
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-800">
                            {d.reservedCount} / {d.totalCapacity}
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Blackout Dates */}
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                  <p className="font-semibold text-slate-800">Add Blocked Departure Date</p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="date"
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="sm:col-span-4 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                    <input
                      type="text"
                      value={newBlockedReason}
                      onChange={(e) => setNewBlockedReason(e.target.value)}
                      placeholder="Blackout reason"
                      className="sm:col-span-5 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newBlockedDate) return;
                        if (tours.blockedDepartureDates.some((b) => b.date === newBlockedDate)) return;
                        setDraft({
                          ...draft,
                          tours: {
                            ...tours,
                            blockedDepartureDates: [
                              ...tours.blockedDepartureDates,
                              {
                                date: newBlockedDate,
                                reason: newBlockedReason.trim() || 'Blocked departure',
                              },
                            ],
                          },
                        });
                      }}
                      className="sm:col-span-3 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Block</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {tours.blockedDepartureDates.map((b) => (
                    <div
                      key={b.date}
                      className="p-2.5 rounded-lg border border-rose-200 bg-rose-50/50 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-mono font-semibold text-rose-900">{b.date}</p>
                        <p className="text-[11px] text-rose-700">{b.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            tours: {
                              ...tours,
                              blockedDepartureDates: tours.blockedDepartureDates.filter(
                                (x) => x.date !== b.date
                              ),
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                      >
                        <Unlock className="w-3 h-3" />
                        <span>Unblock</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* C. Tours Workflow */}
          <WorkflowConfigurator
            title="C. Tours Booking Status Workflow"
            subtitle="Configure guide assignment, departure tracking, and completion stages for Tours."
            steps={tours.workflow}
            onChange={(workflow) => setDraft({ ...draft, tours: { ...tours, workflow } })}
          />
        </div>
      )}
    />
  );
};

// ---------------------------------------------------------------------------
// 2. Sports Rules Page
// ---------------------------------------------------------------------------

const SPORTS_MODES: (
  | 'Court / Slot Rental'
  | 'Coaching / Class Session'
  | 'Day Pass / Membership'
)[] = ['Court / Slot Rental', 'Coaching / Class Session', 'Day Pass / Membership'];

export const SportsRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, timeSlotAvailability, saveTimeSlotAvailability } = usePhase2Catalog();

  const saved = getVerticalRules('vert_sports')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  const [slotDate, setSlotDate] = useState('2026-12-16');
  const [slotWindow, setSlotWindow] = useState('19:00 - 20:00');
  const [slotCap, setSlotCap] = useState('6');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const sports = draft.sports!;
  const sportsProducts = products.filter((p) => p.verticalId === 'vert_sports');
  const sportsSlots = timeSlotAvailability.filter((t) => t.verticalId === 'vert_sports');

  const toggleMode = (mode: (typeof SPORTS_MODES)[number]) => {
    const has = sports.enabledModes.includes(mode);
    setDraft({
      ...draft,
      sports: {
        ...sports,
        enabledModes: has
          ? sports.enabledModes.filter((m) => m !== mode)
          : [...sports.enabledModes, mode],
      },
    });
  };

  const handleAddSportsSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProduct = sportsProducts[0];
    if (!targetProduct || !slotDate || !slotWindow.trim()) return;
    const cap = Number(slotCap);
    if (Number.isNaN(cap) || cap < 1) return;
    const existing = sportsSlots.find(
      (s) => s.date === slotDate && s.timeSlot === slotWindow.trim()
    );
    saveTimeSlotAvailability({
      id: existing?.id,
      productId: targetProduct.id,
      verticalId: 'vert_sports',
      date: slotDate,
      timeSlot: slotWindow.trim(),
      capacity: cap,
      reservedSlots: existing?.reservedSlots ?? 0,
    });
    setBannerMsg(`Updated Sports slot ${slotDate} (${slotWindow.trim()}) capacity to ${cap}.`);
  };

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_sports', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Sports Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_sports', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Sports Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Sports Modes, Time-Slots & Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Configurable Sports Modes */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Configurable Sports Operating Modes & Court Rules
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Support court rentals, coaching sessions, or day passes cleanly under one Sports vertical.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {SPORTS_MODES.map((mode) => {
                const active = sports.enabledModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleMode(mode)}
                    className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span>{mode}</span>
                    <span>{active ? 'Active' : 'Disabled'}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Default Slot Duration (mins)
                </label>
                <input
                  type="number"
                  min="15"
                  step="15"
                  value={sports.defaultSlotMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, defaultSlotMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Turnover Buffer (mins)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={sports.bufferMinutesBetweenSlots}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, bufferMinutesBetweenSlots: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Courts / Booking
                </label>
                <input
                  type="number"
                  min="1"
                  value={sports.maxCourtsPerBooking}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, maxCourtsPerBooking: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Bookings / User / Day
                </label>
                <input
                  type="number"
                  min="1"
                  value={sports.maxBookingsPerUserPerDay}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, maxBookingsPerUserPerDay: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Peak Hour Surcharge (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={sports.peakHourSurchargePercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, peakHourSurchargePercent: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Peak Hour Window
                </label>
                <input
                  type="text"
                  value={sports.peakHourWindow}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sports: { ...sports, peakHourWindow: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sports: {
                        ...sports,
                        equipmentRentalAvailable: !sports.equipmentRentalAvailable,
                      },
                    })
                  }
                  className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                    sports.equipmentRentalAvailable
                      ? 'border-orange-500 bg-orange-50 text-orange-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Gear Rental: {sports.equipmentRentalAvailable ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sports: {
                        ...sports,
                        rainOutdoorRescheduleEnabled: !sports.rainOutdoorRescheduleEnabled,
                      },
                    })
                  }
                  className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                    sports.rainOutdoorRescheduleEnabled
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Rain Reschedule: {sports.rainOutdoorRescheduleEnabled ? 'Free' : 'Off'}
                </button>
              </div>
            </div>
          </section>

          {/* B. Sports Time-Slot Schedule (Linked to Phase 2) */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-orange-600" />
                  <span>B. Court & Session Time-Slot Schedule (Phase 2 Sync)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Manage hourly court slot capacity synced with Phase 2 Inventory time-slot records.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {sportsProducts.length} Sports Facilities · {sportsSlots.length} Configured Slots
              </span>
            </div>

            <form
              onSubmit={handleAddSportsSlot}
              className="p-3 rounded-lg border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Time Window
                </label>
                <input
                  type="text"
                  value={slotWindow}
                  onChange={(e) => setSlotWindow(e.target.value)}
                  placeholder="18:00 - 19:00"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Courts / Cap
                </label>
                <input
                  type="number"
                  min="1"
                  value={slotCap}
                  onChange={(e) => setSlotCap(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-2 py-1.5 px-3 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
              >
                Save Slot
              </button>
            </form>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Time Slot</th>
                    <th className="py-2.5 px-3">Reserved / Capacity</th>
                    <th className="py-2.5 px-3">Availability Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sportsSlots.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
                        {slot.date}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800">{slot.timeSlot}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {slot.reservedSlots} / {slot.capacity}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          {slot.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {sportsSlots.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-5 px-3 text-center text-slate-500">
                        No time slots configured yet for Sports. Use the form above to add a court window.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* C. Sports Workflow */}
          <WorkflowConfigurator
            title="C. Sports Booking Status Workflow"
            subtitle="Configure court hold, venue check-in, and session completion milestones."
            steps={sports.workflow}
            onChange={(workflow) => setDraft({ ...draft, sports: { ...sports, workflow } })}
          />
        </div>
      )}
    />
  );
};

// ---------------------------------------------------------------------------
// 3. SPA Rules Page
// ---------------------------------------------------------------------------

export const SpaRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, optionGroups, timeSlotAvailability, saveTimeSlotAvailability } =
    usePhase2Catalog();

  const saved = getVerticalRules('vert_spa')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  const [newDurationInput, setNewDurationInput] = useState('45');
  const [spaSlotDate, setSpaSlotDate] = useState('2026-12-16');
  const [spaSlotWindow, setSpaSlotWindow] = useState('16:00 - 17:30');
  const [spaSlotCap, setSpaSlotCap] = useState('4');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const spa = draft.spa!;
  const spaProducts = products.filter((p) => p.verticalId === 'vert_spa');
  const spaOptionGroups = optionGroups.filter((g) => g.verticalId === 'vert_spa');
  const spaSlots = timeSlotAvailability.filter((t) => t.verticalId === 'vert_spa');

  const handleAddDuration = () => {
    const mins = Number(newDurationInput);
    if (Number.isNaN(mins) || mins < 15) return;
    if (!spa.supportedDurationsMinutes.includes(mins)) {
      setDraft({
        ...draft,
        spa: {
          ...spa,
          supportedDurationsMinutes: [...spa.supportedDurationsMinutes, mins].sort(
            (a, b) => a - b
          ),
        },
      });
    }
  };

  const handleSaveSpaSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProduct = spaProducts[0];
    if (!targetProduct || !spaSlotDate || !spaSlotWindow.trim()) return;
    const cap = Number(spaSlotCap);
    if (Number.isNaN(cap) || cap < 1) return;
    const existing = spaSlots.find(
      (s) => s.date === spaSlotDate && s.timeSlot === spaSlotWindow.trim()
    );
    saveTimeSlotAvailability({
      id: existing?.id,
      productId: targetProduct.id,
      verticalId: 'vert_spa',
      date: spaSlotDate,
      timeSlot: spaSlotWindow.trim(),
      capacity: cap,
      reservedSlots: existing?.reservedSlots ?? 0,
    });
    setBannerMsg(`Updated SPA treatment slot ${spaSlotDate} (${spaSlotWindow.trim()}) capacity to ${cap}.`);
  };

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_spa', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved SPA Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_spa', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published SPA Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="SPA Treatments, Time-Slots & Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Treatment & Suite Booking Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange-600" />
                <span>A. Wellness Treatment, Therapist & Suite Configuration</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Configure treatment durations, room turnover buffer, therapist gender preference, and couple suite options.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirmation Mode
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      spa: { ...spa, instantConfirmation: !spa.instantConfirmation },
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                    spa.instantConfirmation
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-amber-400 bg-amber-50 text-amber-800'
                  }`}
                >
                  {spa.instantConfirmation ? 'Instant Confirmation' : 'Therapist Assignment Req'}
                </button>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Room Turnover Buffer (mins)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={spa.roomTurnoverBufferMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      spa: { ...spa, roomTurnoverBufferMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Arrival Lead Time (mins prior)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={spa.arrivalLeadMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      spa: { ...spa, arrivalLeadMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Treatment Add-ons
                </label>
                <input
                  type="number"
                  min="0"
                  value={spa.addonUpsellLimit}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      spa: { ...spa, addonUpsellLimit: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    spa: {
                      ...spa,
                      allowTherapistGenderPreference: !spa.allowTherapistGenderPreference,
                    },
                  })
                }
                className={`p-3 rounded-lg border font-semibold text-left cursor-pointer ${
                  spa.allowTherapistGenderPreference
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Therapist Gender Preference: {spa.allowTherapistGenderPreference ? 'Enabled' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    spa: { ...spa, allowCoupleSuiteBooking: !spa.allowCoupleSuiteBooking },
                  })
                }
                className={`p-3 rounded-lg border font-semibold text-left cursor-pointer ${
                  spa.allowCoupleSuiteBooking
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Couple Suite Booking: {spa.allowCoupleSuiteBooking ? 'Enabled' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    spa: { ...spa, requireHealthScreeningNote: !spa.requireHealthScreeningNote },
                  })
                }
                className={`p-3 rounded-lg border font-semibold text-left cursor-pointer ${
                  spa.requireHealthScreeningNote
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Health Screening Note: {spa.requireHealthScreeningNote ? 'Required' : 'Optional'}
              </button>
            </div>

            {/* Supported Durations */}
            <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
              <p className="font-semibold text-slate-700">
                Supported Treatment Durations (Minutes)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {spa.supportedDurationsMinutes.map((mins) => (
                  <span
                    key={mins}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 font-mono font-semibold text-slate-800"
                  >
                    <span>{mins} mins</span>
                    {spa.supportedDurationsMinutes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            spa: {
                              ...spa,
                              supportedDurationsMinutes: spa.supportedDurationsMinutes.filter(
                                (d) => d !== mins
                              ),
                            },
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                <div className="inline-flex items-center gap-1.5">
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={newDurationInput}
                    onChange={(e) => setNewDurationInput(e.target.value)}
                    className="w-20 px-2.5 py-1 border border-slate-300 rounded font-mono bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddDuration}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* B. SPA Treatment Time-Slots & Add-ons (Phase 2 Sync) */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  B. SPA Time-Slot Schedule & Add-on Catalog Links (Phase 2)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Live wellness treatments, aromatherapy add-ons, and appointment slots pulled from Phase 2.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {spaProducts.length} Treatments · {spaOptionGroups.length} Option Groups · {spaSlots.length} Slots
              </span>
            </div>

            {spaProducts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {spaProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.name.en}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.pricingModel} · {formatMoney(p.basePrice, p.currency)}
                      </p>
                    </div>
                    <CatalogStatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSaveSpaSlot}
              className="p-3 rounded-lg border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Appointment Date
                </label>
                <input
                  type="date"
                  value={spaSlotDate}
                  onChange={(e) => setSpaSlotDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Session Window
                </label>
                <input
                  type="text"
                  value={spaSlotWindow}
                  onChange={(e) => setSpaSlotWindow(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Suites Cap
                </label>
                <input
                  type="number"
                  min="1"
                  value={spaSlotCap}
                  onChange={(e) => setSpaSlotCap(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-2 py-1.5 px-3 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
              >
                Save Slot
              </button>
            </form>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Session Window</th>
                    <th className="py-2.5 px-3">Reserved / Suites</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {spaSlots.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
                        {slot.date}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800">{slot.timeSlot}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {slot.reservedSlots} / {slot.capacity}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          {slot.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {spaSlots.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-5 px-3 text-center text-slate-500">
                        No appointment slots configured yet for SPA.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* C. SPA Workflow */}
          <WorkflowConfigurator
            title="C. SPA Appointment Status Workflow"
            subtitle="Configure therapist/suite assignment, active treatment tracking, and completion stages."
            steps={spa.workflow}
            onChange={(workflow) => setDraft({ ...draft, spa: { ...spa, workflow } })}
          />
        </div>
      )}
    />
  );
};
