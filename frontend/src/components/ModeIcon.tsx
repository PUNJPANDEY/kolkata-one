import React from 'react';
import {
  TrainFront,
  Bus,
  CarTaxiFront,
  Zap,
  TramFront,
  Train,
  Ship,
  Footprints,
} from 'lucide-react';
import { TRANSPORT_MODES } from '../services/transportModes';

export const ModeIcon: React.FC<{ mode: string; className?: string }> = ({
  mode,
  className = 'w-4 h-4',
}) => {
  switch (mode.toLowerCase()) {
    case 'metro':
      return <TrainFront className={className} style={{ color: TRANSPORT_MODES.metro.color }} />;
    case 'bus':
      return <Bus className={className} style={{ color: TRANSPORT_MODES.bus.color }} />;
    case 'taxi':
      return <CarTaxiFront className={className} style={{ color: TRANSPORT_MODES.taxi.color }} />;
    case 'auto':
      return <Zap className={className} style={{ color: TRANSPORT_MODES.auto.color }} />;
    case 'tram':
      return <TramFront className={className} style={{ color: TRANSPORT_MODES.tram.color }} />;
    case 'train':
      return <Train className={className} style={{ color: TRANSPORT_MODES.train.color }} />;
    case 'ferry':
      return <Ship className={className} style={{ color: TRANSPORT_MODES.ferry.color }} />;
    default:
      return <Footprints className={className} style={{ color: TRANSPORT_MODES.walking.color }} />;
  }
};
