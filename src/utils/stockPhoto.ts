export interface StockCarQuery {
  make: string;
  model: string;
  year?: number;
  bodyType?: string;
}

export function buildStockCarPhotoUrl({
  make,
  model,
  year,
  bodyType,
}: StockCarQuery): string {
  const params = new URLSearchParams();
  if (make) params.set('make', make.trim());
  if (model) params.set('model', model.trim());
  if (typeof year === 'number' && Number.isFinite(year) && year >= 1900) {
    params.set('year', String(Math.round(year)));
  }
  if (bodyType) params.set('bodyType', bodyType.trim());
  params.set('v', '2');
  return `/api/stock-photo?${params.toString()}`;
}
