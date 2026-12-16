import React, { useEffect, useState } from 'react';
import { CalendarDays, Lock, Plus, Unlock } from 'lucide-react';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import { usePhase3Rules } from '../../../context/PlatformBusinessRulesPhase3Context';
import { VerticalRulesBundle } from '../../../types/platformBusinessRulesPhase3';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { formatMoney } from '../phase2/Phase2SharedUi';
import {
  VerticalRulesWorkspaceLayout,
  WorkflowConfigurator,
} from './Phase3SharedSections';

function getMonthCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const res: (string | null)[] = [];
  for (let i = 0; i < firstDay; i += 1) res.push(null);
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let d = 1; d <= days; d += 1) res.push(`${year}-${pad(monthIndex + 1)}-${pad(d)}`);
  return res;
}

export const HotelRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const {
    products,
    pricingRules,
    dateAvailability,
    saveDateAvailability,
  } = usePhase2Catalog();

  const saved = getVerticalRules('vert_hotel')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  // Calendar state
  const [calMonth, setCalMonth] = useState<'2026-12' | '2027-01'>('2026-12');
  const [selectedDate, setSelectedDate] = useState('2026-12-18');
  const [roomTotalInput, setRoomTotalInput] = useState('14');
  const [blockReasonInput, setBlockReasonInput] = useState('Seasonal maintenance / Private group');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const hotel = draft.hotel!;
  const hotelProduct = products.find((p) => p.verticalId === 'vert_hotel');
  const hotelPricing = hotelProduct
    ? pricingRules.find((r) => r.productId === hotelProduct.id)
    : undefined;
  const hotelDates = dateAvailability.filter((d) => d.verticalId === 'vert_hotel');

  const [yr, mo] = calMonth.split('-').map(Number);
  const monthCells = getMonthCells(yr, mo - 1);

  const selectedDateRecord = hotelDates.find((d) => d.date === selectedDate);
  const selectedBlocked = hotel.blockedDates.find((b) => b.date === selectedDate);

  const handleSelectCalDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const rec = hotelDates.find((d) => d.date === dateStr);
    setRoomTotalInput(String(rec?.totalCapacity ?? 14));
  };

  const handleSaveRoomDateCapacity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelProduct) return;
    const cap = Number(roomTotalInput);
    if (Number.isNaN(cap) || cap < 0) return;
    saveDateAvailability({
      id: selectedDateRecord?.id,
      productId: hotelProduct.id,
      verticalId: 'vert_hotel',
      unitLabel: selectedDateRecord?.unitLabel ?? 'Deluxe Room',
      date: selectedDate,
      totalCapacity: cap,
      reservedCount: selectedDateRecord?.reservedCount ?? 0,
    });
    setBannerMsg(`Updated Hotel room inventory for ${selectedDate} (${cap} total rooms).`);
  };

  const toggleDateBlocked = () => {
    const exists = hotel.blockedDates.some((b) => b.date === selectedDate);
    setDraft({
      ...draft,
      hotel: {
        ...hotel,
        blockedDates: exists
          ? hotel.blockedDates.filter((b) => b.date !== selectedDate)
          : [
              ...hotel.blockedDates,
              { date: selectedDate, reason: blockReasonInput.trim() || 'Blocked by Platform Admin' },
            ],
      },
    });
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
        const res = saveVerticalDraft('vert_hotel', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Hotel Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_hotel', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Hotel Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Hotel Booking, Rooms, Calendar & Pricing"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Hotel Booking Configuration */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Hotel Booking Configuration (Date-based Availability)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Hotel uses date-based room availability rather than standard retail stock.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hotel: { ...hotel, enableRoomBooking: !hotel.enableRoomBooking },
                  })
                }
                className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
                  hotel.enableRoomBooking
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                Room Booking: {hotel.enableRoomBooking ? 'Enabled' : 'Disabled'}
              </button>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirmation Mode
                </label>
                <select
                  value={hotel.bookingConfirmationMode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: {
                        ...hotel,
                        bookingConfirmationMode: e.target.value as
                          | 'Instant Booking'
                          | 'Booking Confirmation Required',
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Instant Booking">Instant Booking</option>
                  <option value="Booking Confirmation Required">Booking Confirmation Required</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Check-in / Check-out Time
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="time"
                    value={hotel.checkInTime}
                    onChange={(e) =>
                      setDraft({ ...draft, hotel: { ...hotel, checkInTime: e.target.value } })
                    }
                    className="px-2 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                  />
                  <input
                    type="time"
                    value={hotel.checkOutTime}
                    onChange={(e) =>
                      setDraft({ ...draft, hotel: { ...hotel, checkOutTime: e.target.value } })
                    }
                    className="px-2 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hotel: { ...hotel, allowSameDayBooking: !hotel.allowSameDayBooking },
                  })
                }
                className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer self-end ${
                  hotel.allowSameDayBooking
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Same-day Booking: {hotel.allowSameDayBooking ? 'Allowed' : 'Blocked'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Stay (Nights)
                </label>
                <input
                  type="number"
                  min="1"
                  value={hotel.minStayNights}
                  onChange={(e) =>
                    setDraft({ ...draft, hotel: { ...hotel, minStayNights: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Maximum Stay (Nights)
                </label>
                <input
                  type="number"
                  min="1"
                  value={hotel.maxStayNights}
                  onChange={(e) =>
                    setDraft({ ...draft, hotel: { ...hotel, maxStayNights: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Min Advance (Hours)
                </label>
                <input
                  type="number"
                  min="0"
                  value={hotel.minAdvanceBookingHours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, minAdvanceBookingHours: Number(e.target.value) },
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
                  value={hotel.maxAdvanceBookingDays}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, maxAdvanceBookingDays: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
            </div>
          </section>

          {/* B. Room Configuration (Linked to Phase 2) */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  B. Room Configuration (Linked to Phase 2 Product Types & Room Products)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Room capacities, adult/children limits, bed setups, facilities, and active status.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hotel: {
                      ...hotel,
                      rooms: [
                        ...hotel.rooms,
                        {
                          id: `rm_${Date.now().toString(36)}`,
                          productId: hotelProduct?.id ?? 'PRD-6006',
                          roomType: 'New Room Category',
                          roomCapacity: 2,
                          adultCapacity: 2,
                          childrenCapacity: 1,
                          bedType: 'Queen Bed',
                          facilities: ['Wi-Fi', 'A/C'],
                          status: 'Active',
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room Config</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Room Type</th>
                    <th className="py-2.5 px-3">Capacity</th>
                    <th className="py-2.5 px-3">Adults / Kids</th>
                    <th className="py-2.5 px-3">Bed Type</th>
                    <th className="py-2.5 px-3">Facilities</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {hotel.rooms.map((rm, idx) => (
                    <tr key={rm.id}>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={rm.roomType}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              hotel: {
                                ...hotel,
                                rooms: hotel.rooms.map((r, i) =>
                                  i === idx ? { ...r, roomType: e.target.value } : r
                                ),
                              },
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-semibold bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="1"
                          value={rm.roomCapacity}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              hotel: {
                                ...hotel,
                                rooms: hotel.rooms.map((r, i) =>
                                  i === idx ? { ...r, roomCapacity: Number(e.target.value) } : r
                                ),
                              },
                            })
                          }
                          className="w-16 px-2 py-1 border border-slate-300 rounded font-mono bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            value={rm.adultCapacity}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                hotel: {
                                  ...hotel,
                                  rooms: hotel.rooms.map((r, i) =>
                                    i === idx ? { ...r, adultCapacity: Number(e.target.value) } : r
                                  ),
                                },
                              })
                            }
                            aria-label="Adult capacity"
                            className="w-12 px-1.5 py-1 border border-slate-300 rounded font-mono bg-white"
                          />
                          <span>/</span>
                          <input
                            type="number"
                            min="0"
                            value={rm.childrenCapacity}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                hotel: {
                                  ...hotel,
                                  rooms: hotel.rooms.map((r, i) =>
                                    i === idx ? { ...r, childrenCapacity: Number(e.target.value) } : r
                                  ),
                                },
                              })
                            }
                            aria-label="Children capacity"
                            className="w-12 px-1.5 py-1 border border-slate-300 rounded font-mono bg-white"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={rm.bedType}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              hotel: {
                                ...hotel,
                                rooms: hotel.rooms.map((r, i) =>
                                  i === idx ? { ...r, bedType: e.target.value } : r
                                ),
                              },
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={rm.facilities.join(', ')}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              hotel: {
                                ...hotel,
                                rooms: hotel.rooms.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        facilities: e.target.value
                                          .split(',')
                                          .map((s) => s.trim())
                                          .filter(Boolean),
                                      }
                                    : r
                                ),
                              },
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-[11px]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={rm.status}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              hotel: {
                                ...hotel,
                                rooms: hotel.rooms.map((r, i) =>
                                  i === idx ? { ...r, status: e.target.value as Phase1Status } : r
                                ),
                              },
                            })
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* C. Room Availability Calendar */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-orange-500" />
                  <span>C. Room Availability Calendar</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Shows Total Rooms, Reserved Rooms, Available Rooms, and Blocked/Unavailable Dates.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCalMonth('2026-12')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    calMonth === '2026-12'
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  December 2026
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth('2027-01')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    calMonth === '2027-01'
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  January 2027
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 pb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthCells.map((dateStr, idx) => {
                    if (!dateStr) return <div key={`e-${idx}`} className="h-16 rounded-lg bg-slate-50/40" />;
                    const rec = hotelDates.find((d) => d.date === dateStr);
                    const blocked = hotel.blockedDates.find((b) => b.date === dateStr);
                    const total = rec?.totalCapacity ?? 14;
                    const reserved = rec?.reservedCount ?? 0;
                    const avail = blocked ? 0 : Math.max(0, total - reserved);
                    const isSel = selectedDate === dateStr;
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => handleSelectCalDate(dateStr)}
                        className={`h-16 p-1.5 rounded-lg border text-left flex flex-col justify-between cursor-pointer ${
                          isSel
                            ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                            : blocked
                              ? 'border-rose-300 bg-rose-50/70'
                              : avail <= 2
                                ? 'border-amber-300 bg-amber-50/60'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[11px] font-mono text-slate-500">
                            {dateStr.slice(-2)}
                          </span>
                          {blocked && <Lock className="w-2.5 h-2.5 text-rose-600" />}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums leading-tight">
                          {blocked ? (
                            <span className="font-semibold text-rose-700">Blocked</span>
                          ) : (
                            <>
                              <span className="font-bold text-emerald-700">{avail} avail</span>
                              <span className="block text-slate-400">
                                {reserved}/{total} res
                              </span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-4 h-fit text-xs">
                <div>
                  <p className="font-display font-bold text-slate-900 text-sm">
                    Date Details · {selectedDate}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {selectedDateRecord
                      ? `Total ${selectedDateRecord.totalCapacity} · Reserved ${selectedDateRecord.reservedCount}`
                      : 'Default Allotment: 14 Rooms · 0 Reserved'}
                  </p>
                </div>

                <form onSubmit={handleSaveRoomDateCapacity} className="space-y-2.5">
                  <label className="block font-semibold text-slate-700">
                    Total Available Rooms for Date
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={roomTotalInput}
                    onChange={(e) => setRoomTotalInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                  >
                    Update Date Allotment
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <label className="block font-semibold text-slate-700">
                    Block / Unblock Date
                  </label>
                  <input
                    type="text"
                    value={blockReasonInput}
                    onChange={(e) => setBlockReasonInput(e.target.value)}
                    placeholder="Reason for blocking date"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={toggleDateBlocked}
                    className={`w-full py-2 rounded-lg border font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedBlocked
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-rose-300 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {selectedBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{selectedBlocked ? 'Unblock Date' : 'Block Date'}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* D. Hotel Pricing Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  D. Hotel Pricing Rules (Synced with Phase 2 Nightly Pricing)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Configure weekend surcharges, peak season overrides, extra guest fees, and stay taxes.
                </p>
              </div>
              {hotelPricing && (
                <span className="font-mono text-xs font-semibold text-slate-700">
                  Phase 2 Base Rate: {formatMoney(hotelPricing.basePrice, hotelPricing.currency)} / night
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Weekend Rate Surcharge (%)
                </label>
                <input
                  type="number"
                  min="0"
                  value={hotel.weekendSurchargePercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, weekendSurchargePercent: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Extra Adult Fee ($ / Night)
                </label>
                <input
                  type="number"
                  min="0"
                  value={hotel.extraAdultFeeUsd}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, extraAdultFeeUsd: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Children Stay Free Max Age
                </label>
                <input
                  type="number"
                  min="0"
                  value={hotel.childrenStayFreeMaxAge}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, childrenStayFreeMaxAge: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Service Charge (%)
                </label>
                <input
                  type="number"
                  min="0"
                  value={hotel.serviceChargePercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, serviceChargePercent: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  value={hotel.cityTaxPercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hotel: { ...hotel, cityTaxPercent: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hotel: {
                      ...hotel,
                      peakSeasonPricingEnabled: !hotel.peakSeasonPricingEnabled,
                    },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer self-end ${
                  hotel.peakSeasonPricingEnabled
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Peak Season Calendar Rates: {hotel.peakSeasonPricingEnabled ? 'Active' : 'Off'}
              </button>
            </div>
          </section>

          <WorkflowConfigurator
            title="E. Hotel Booking Workflow"
            subtitle="Configure stay booking statuses and front-desk progression."
            steps={hotel.workflow}
            onChange={(workflow) => setDraft({ ...draft, hotel: { ...hotel, workflow } })}
          />
        </div>
      )}
    />
  );
};

export const MallRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, variants } = usePhase2Catalog();

  const saved = getVerticalRules('vert_mall')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const mall = draft.mall!;
  const mallProducts = products.filter((p) => p.verticalId === 'vert_mall');
  const mallVariantsCount = variants.filter((v) =>
    mallProducts.some((p) => p.id === v.productId)
  ).length;

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_mall', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Mall Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_mall', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Mall Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Mall Retail, SKU & Order Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Retail Fulfillment & Shipping */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Mall Retail Fulfillment, Shipping & Returns
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    mall: { ...mall, courierDeliveryEnabled: !mall.courierDeliveryEnabled },
                  })
                }
                className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                  mall.courierDeliveryEnabled
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span>Standard Courier Delivery</span>
                <span>{mall.courierDeliveryEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    mall: { ...mall, expressSameDayEnabled: !mall.expressSameDayEnabled },
                  })
                }
                className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                  mall.expressSameDayEnabled
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span>Express Same-Day Courier</span>
                <span>{mall.expressSameDayEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    mall: { ...mall, inStorePickupEnabled: !mall.inStorePickupEnabled },
                  })
                }
                className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                  mall.inStorePickupEnabled
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span>In-Mall Store Pickup</span>
                <span>{mall.inStorePickupEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Order ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={mall.minimumOrderAmount}
                  onChange={(e) =>
                    setDraft({ ...draft, mall: { ...mall, minimumOrderAmount: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Free Shipping Threshold ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={mall.freeShippingThresholdUsd}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      mall: { ...mall, freeShippingThresholdUsd: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Packaging Dispatch SLA (hrs)
                </label>
                <input
                  type="number"
                  min="1"
                  value={mall.packagingDispatchHours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      mall: { ...mall, packagingDispatchHours: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Return / Exchange Window (days)
                </label>
                <input
                  type="number"
                  min="0"
                  value={mall.returnWindowDays}
                  onChange={(e) =>
                    setDraft({ ...draft, mall: { ...mall, returnWindowDays: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
            </div>
          </section>

          {/* B. SKU, Variant & Inventory Governance */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                B. Mall Product, Variant Matrix & Stock Rules
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, mall: { ...mall, enforceUniqueSku: !mall.enforceUniqueSku } })
                }
                className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
                  mall.enforceUniqueSku
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Enforce Unique SKU: {mall.enforceUniqueSku ? 'Yes' : 'No'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    mall: { ...mall, enforceVariantMatrix: !mall.enforceVariantMatrix },
                  })
                }
                className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
                  mall.enforceVariantMatrix
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Variant Matrix Support: {mall.enforceVariantMatrix ? 'Yes' : 'No'}
              </button>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Low Stock Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  value={mall.lowStockAlertThreshold}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      mall: { ...mall, lowStockAlertThreshold: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Out-of-stock Display
                </label>
                <select
                  value={mall.outOfStockBehavior}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      mall: {
                        ...mall,
                        outOfStockBehavior: e.target.value as
                          | 'Show Out of Stock'
                          | 'Hide Out-of-stock Variants',
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Show Out of Stock">Show Out of Stock</option>
                  <option value="Hide Out-of-stock Variants">Hide Out-of-stock Variants</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">
                Phase 2 Retail Catalog Sync: {mallProducts.length} Mall Product(s) ·{' '}
                {mallVariantsCount} Tracked Variant SKU(s)
              </span>
              <span className="text-[11px] text-slate-500">
                Multi-shop Cart Split: {mall.allowMultiShopCartSplit ? 'Enabled' : 'Disabled'} · Warranty Badge:{' '}
                {mall.warrantyBadgeRequired ? 'Required' : 'Optional'}
              </span>
            </div>
          </section>

          <WorkflowConfigurator
            title="C. Mall Retail Order Workflow"
            subtitle="Configure order packing, courier dispatch, and delivery lifecycle."
            steps={mall.workflow}
            onChange={(workflow) => setDraft({ ...draft, mall: { ...mall, workflow } })}
          />
        </div>
      )}
    />
  );
};
