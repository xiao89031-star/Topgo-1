import React, { useState } from 'react';
import { Check, LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { t } from '../../logic/i18n';
import { CITY_COORDINATES, haversineKm } from '../../logic/topgoEngine';

interface LocationSelectorModalProps {
  open: boolean;
  onClose: () => void;
}

export const LocationSelectorModal: React.FC<LocationSelectorModalProps> = ({ open, onClose }) => {
  const {
    state,
    language,
    selectedCity,
    setSelectedCity,
    userCoordinates,
    setUserCoordinates,
    showToast,
  } = useTopGo();

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');

  if (!open) return null;

  const activeLocations = state.platformSettings.locations.filter((l) => l.status === 'active');

  const handleUseGps = () => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS geolocation is not supported on this device. Please choose a city manually below.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const { latitude, longitude } = pos.coords;
        let closestCity = selectedCity === 'All Cities' ? state.platformSettings.defaultCity : selectedCity;
        let bestDist = Infinity;
        for (const [city, coords] of Object.entries(CITY_COORDINATES)) {
          const d = haversineKm(latitude, longitude, coords.lat, coords.lng);
          if (d < bestDist) {
            bestDist = d;
            closestCity = city;
          }
        }
        setUserCoordinates({
          lat: latitude,
          lng: longitude,
          label: `GPS (${closestCity})`,
          source: 'gps',
        });
        setSelectedCity(closestCity);
        showToast(`GPS location updated near ${closestCity}.`);
        onClose();
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('GPS permission was denied. Select your city and district manually below.');
        } else {
          setGpsError('Unable to determine GPS position right now. Select your city manually below.');
        }
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  };

  const handleSelectCity = (city: string, district?: string) => {
    setSelectedCity(city);
    setSelectedDistrict(district ?? '');
    if (city === 'All Cities') {
      setUserCoordinates(null);
    } else {
      const coords = CITY_COORDINATES[city] ?? CITY_COORDINATES['Phnom Penh'];
      setUserCoordinates({
        lat: coords.lat,
        lng: coords.lng,
        label: district ? `${district}, ${city}` : city,
        source: 'manual',
      });
    }
    showToast(`Location set to ${district ? `${district}, ${city}` : city}.`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'locationSelector')}
    >
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-base">
              {t(language, 'locationSelector')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              GPS + manual city & district discovery across Cambodia
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location selector"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* GPS Option */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <LocateFixed className="w-4 h-4 shrink-0" />
                <span>{gpsLoading ? 'Detecting GPS position...' : t(language, 'gpsLocation')}</span>
              </span>
              {userCoordinates?.source === 'gps' && <Check className="w-4 h-4" />}
            </button>

            {userCoordinates && (
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Navigation className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span className="font-medium text-slate-800 truncate">{userCoordinates.label}</span>
                </span>
                <span className="tabular-nums text-[11px] text-slate-400 shrink-0">
                  {userCoordinates.lat.toFixed(3)}, {userCoordinates.lng.toFixed(3)}
                </span>
              </div>
            )}

            {gpsError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800"
              >
                {gpsError}
              </div>
            )}
          </div>

          {/* Manual City & District Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {t(language, 'manualLocation')}
              </h3>
              <button
                type="button"
                onClick={() => handleSelectCity('All Cities')}
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer ${
                  selectedCity === 'All Cities'
                    ? 'bg-green-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All Cities
              </button>
            </div>

            <div className="space-y-3">
              {activeLocations.map((loc) => {
                const isCitySelected = selectedCity === loc.city;
                return (
                  <div
                    key={loc.id}
                    className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                      isCitySelected ? 'border-green-500 bg-green-50/40' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCity(loc.city)}
                      className="w-full flex items-center justify-between text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-slate-900">
                        <MapPin className="w-4 h-4 text-green-600" />
                        <span>{loc.city}</span>
                      </span>
                      {isCitySelected && !selectedDistrict && (
                        <Check className="w-4 h-4 text-green-600" />
                      )}
                    </button>

                    {loc.districts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {loc.districts.map((dist) => {
                          const active = isCitySelected && selectedDistrict === dist;
                          return (
                            <button
                              key={dist}
                              type="button"
                              onClick={() => handleSelectCity(loc.city, dist)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                                active
                                  ? 'bg-green-600 border-green-600 text-white'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-green-400'
                              }`}
                            >
                              {dist}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
