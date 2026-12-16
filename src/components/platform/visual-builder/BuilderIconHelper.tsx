import React from 'react';
import {
  Calendar,
  Clock,
  Coins,
  Columns3,
  Compass,
  Crown,
  Flame,
  Frame,
  Gift,
  Grid,
  Grid2x2,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Megaphone,
  MessageSquareHeart,
  Minus,
  MousePointerClick,
  MoveVertical,
  Package,
  Percent,
  PlaySquare,
  Search,
  Sparkle,
  Sparkles,
  Star,
  Store,
  Tag,
  TicketPercent,
  TrendingUp,
  Type,
  UtensilsCrossed,
  Coffee,
  Wine,
} from 'lucide-react';

export const BuilderCatalogIcon: React.FC<{
  name: string;
  className?: string;
}> = ({ name, className = 'w-4 h-4' }) => {
  switch (name) {
    case 'Image':
      return <ImageIcon className={className} />;
    case 'Frame':
      return <Frame className={className} />;
    case 'Type':
      return <Type className={className} />;
    case 'MousePointerClick':
      return <MousePointerClick className={className} />;
    case 'Minus':
      return <Minus className={className} />;
    case 'MoveVertical':
      return <MoveVertical className={className} />;
    case 'LayoutGrid':
      return <LayoutGrid className={className} />;
    case 'Compass':
      return <Compass className={className} />;
    case 'Grid':
      return <Grid className={className} />;
    case 'Store':
      return <Store className={className} />;
    case 'MapPin':
      return <MapPin className={className} />;
    case 'Star':
      return <Star className={className} />;
    case 'Flame':
      return <Flame className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Package':
      return <Package className={className} />;
    case 'Grid2x2':
      return <Grid2x2 className={className} />;
    case 'Columns3':
      return <Columns3 className={className} />;
    case 'Tag':
      return <Tag className={className} />;
    case 'TicketPercent':
      return <TicketPercent className={className} />;
    case 'Percent':
      return <Percent className={className} />;
    case 'Megaphone':
      return <Megaphone className={className} />;
    case 'Calendar':
      return <Calendar className={className} />;
    case 'Sparkle':
      return <Sparkle className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    case 'PlaySquare':
      return <PlaySquare className={className} />;
    case 'MessageSquareHeart':
      return <MessageSquareHeart className={className} />;
    case 'Coins':
      return <Coins className={className} />;
    case 'Gift':
      return <Gift className={className} />;
    case 'Crown':
      return <Crown className={className} />;
    case 'Clock':
      return <Clock className={className} />;
    case 'UtensilsCrossed':
      return <UtensilsCrossed className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'Wine':
      return <Wine className={className} />;
    case 'Search':
      return <Search className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
};
