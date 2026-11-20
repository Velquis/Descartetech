import { useEffect, useRef, useState } from 'react';
import { getPoints } from '../services/api';
import { geocodeCity } from '../services/geocode';
import { Point } from '../types';
import { useLive } from './useLive';

const EMPTY: Point[] = [];

export function usePoints() {
  const { data, loading } = useLive(getPoints, EMPTY);
  const [points, setPoints] = useState<Point[]>(EMPTY);
  const coordinates = useRef(new Map<string, { lat: number; lng: number } | null>());

  useEffect(() => {
    let active = true;
    const loadCoordinates = async () => {
      const enriched = await Promise.all(data.map(async (point) => {
        if (point.lat != null && point.lng != null) return point;
        const key = `${point.id}:${point.address}:${point.city}`;
        if (!coordinates.current.has(key)) {
          try {
            const result = (await geocodeCity(`${point.address}, ${point.city}`))
              ?? (await geocodeCity(point.city));
            coordinates.current.set(key, result ? {
              lat: result.coords.latitude,
              lng: result.coords.longitude,
            } : null);
          } catch {
            coordinates.current.set(key, null);
          }
        }
        const coords = coordinates.current.get(key);
        return coords ? { ...point, lat: coords.lat, lng: coords.lng } : point;
      }));
      if (active) setPoints(enriched);
    };
    void loadCoordinates();
    return () => {
      active = false;
    };
  }, [data]);

  return { points, loading };
}
