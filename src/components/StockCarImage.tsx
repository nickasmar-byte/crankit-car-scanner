import React, { useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import { buildStockCarPhotoUrl } from '../utils/stockPhoto';

interface StockCarImageProps {
  make: string;
  model: string;
  year?: number;
  bodyType?: string;
  alt?: string;
  className?: string;
  iconSize?: number;
}

export const StockCarImage: React.FC<StockCarImageProps> = ({
  make,
  model,
  year,
  bodyType,
  alt,
  className = 'car-card-thumb',
  iconSize = 22,
}) => {
  const src = buildStockCarPhotoUrl({ make, model, year, bodyType });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="car-card-placeholder" aria-label={alt || `${make} ${model}`}>
        <Car size={iconSize} />
      </div>
    );
  }

  return (
    <div className={`stock-car-frame ${loaded ? 'loaded' : 'loading'}`}>
      <img
        src={src}
        alt={alt || `${year ? `${year} ` : ''}${make} ${model}`}
        className={`${className} stock-car-img`}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
};
