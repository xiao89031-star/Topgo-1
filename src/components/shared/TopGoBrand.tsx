import React, { useState } from 'react';
import {
  Banknote,
  Building2,
  Coffee,
  Compass,
  CreditCard,
  Croissant,
  Dumbbell,
  Grid2x2,
  QrCode,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Ticket,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';

export function resolveAssetUrl(url?: string): string | undefined {
  if (!url) return url;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) {
    return `.${url}`;
  }
  return url;
}

export const TopGoLogo: React.FC<{
  variant: 'green' | 'orange';
  subtitle?: string;
  compact?: boolean;
  logoSrc?: string;
}> = ({ variant, subtitle, compact = false, logoSrc }) => {
  const bg = variant === 'green' ? '#16A34A' : '#F97316';
  const accentText = variant === 'green' ? 'text-green-600' : 'text-orange-600';
  const resolvedLogoSrc = resolveAssetUrl(
    logoSrc ?? (variant === 'orange' ? '/assets/aistudio/image_dba311c1.png' : undefined)
  );
  const iconSizeClass = compact ? 'w-7 h-7' : 'w-8 h-8';

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      {resolvedLogoSrc ? (
        <img
          src={resolvedLogoSrc}
          alt={subtitle ? `TopGo ${subtitle} logo` : 'TopGo CMS logo'}
          width={compact ? 28 : 32}
          height={compact ? 28 : 32}
          className={`${iconSizeClass} rounded-full object-contain shrink-0`}
        />
      ) : (
        <svg
          width={compact ? 28 : 32}
          height={compact ? 28 : 32}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="36" height="36" rx="10" fill={bg} />
          <path
            d="M18 7.5C13.3056 7.5 9.5 11.3056 9.5 16C9.5 21.8 18 28.5 18 28.5C18 28.5 26.5 21.8 26.5 16C26.5 11.3056 22.6944 7.5 18 7.5Z"
            fill="white"
          />
          <path
            d="M15.2 15.6L18 12.2L21.5 16.5H18.8V19.6H17.2V16.5H14.5L15.2 15.6Z"
            fill={bg}
          />
        </svg>
      )}
      <div className="flex flex-col leading-none">
        <span className="font-display font-extrabold tracking-tight text-slate-900 text-lg whitespace-nowrap">
          Top<span className={accentText}>Go</span>
        </span>
        {subtitle && (
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  switch (name) {
    case 'UtensilsCrossed':
      return <UtensilsCrossed className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'Compass':
      return <Compass className={className} />;
    case 'Dumbbell':
      return <Dumbbell className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Ticket':
      return <Ticket className={className} />;
    case 'Wine':
      return <Wine className={className} />;
    case 'Croissant':
      return <Croissant className={className} />;
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'QrCode':
      return <QrCode className={className} />;
    case 'Banknote':
      return <Banknote className={className} />;
    case 'CreditCard':
      return <CreditCard className={className} />;
    case 'Grid2x2':
      return <Grid2x2 className={className} />;
    default:
      return <Store className={className} />;
  }
};

export const CategoryVisual: React.FC<{
  icon?: string;
  imageUrl?: string;
  alt?: string;
  iconClassName?: string;
  imgClassName?: string;
  emptyFallback?: React.ReactNode;
}> = ({
  icon,
  imageUrl,
  alt = 'Category visual',
  iconClassName = 'w-5 h-5',
  imgClassName = 'w-full h-full object-cover',
  emptyFallback = null,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedImageUrl = resolveAssetUrl(imageUrl);

  if (resolvedImageUrl && !imgFailed) {
    const isIconAsset =
      resolvedImageUrl.startsWith('data:image/svg+xml') ||
      resolvedImageUrl.startsWith('data:image/x-icon') ||
      /\.(svg|ico)(\?.*)?$/i.test(resolvedImageUrl);
    return (
      <img
        src={resolvedImageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={isIconAsset ? 'w-full h-full object-contain p-1' : imgClassName}
      />
    );
  }

  if (icon && icon.trim()) {
    return <CategoryIcon name={icon} className={iconClassName} />;
  }

  return <>{emptyFallback}</>;
};

export const SafeImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Store className="w-6 h-6 text-slate-400 mb-1.5" />
        <span className="text-xs font-medium line-clamp-2">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const StatusLabel: React.FC<{
  status: string;
  size?: 'sm' | 'md';
}> = ({ status, size = 'sm' }) => {
  const normalized = status.toLowerCase();
  let tone = 'text-slate-700 bg-slate-100';
  if (
    ['active', 'confirmed', 'approved', 'completed', 'paid', 'open', 'positive'].includes(
      normalized
    )
  ) {
    tone = 'text-emerald-700 bg-emerald-50';
  } else if (['pending', 'processing', 'scheduled', 'neutral'].includes(normalized)) {
    tone = 'text-amber-700 bg-amber-50';
  } else if (
    ['inactive', 'rejected', 'cancelled', 'suspended', 'hidden', 'reported', 'expired', 'closed', 'negative'].includes(
      normalized
    )
  ) {
    tone = 'text-rose-700 bg-rose-50';
  } else if (['redeemed'].includes(normalized)) {
    tone = 'text-blue-700 bg-blue-50';
  }

  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span
      className={`inline-flex items-center font-medium rounded-md whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      } ${tone}`}
    >
      {label}
    </span>
  );
};

export function formatPriceLevel(level: 1 | 2 | 3 | 4): string {
  return '$'.repeat(level);
}
