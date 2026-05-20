import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { BusinessHours } from '@/lib/types';

export function useBusinessHours(segment?: string) {
  const [hours, setHours] = useState<BusinessHours[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHours = useCallback(async () => {
    setIsLoading(true);

    let query = supabase
      .from('business_hours')
      .select('*')
      .order('day_of_week', { ascending: true });

    if (segment) {
      query = query.eq('segment', segment);
    }

    const { data } = await query;
    setHours((data as BusinessHours[]) || []);
    setIsLoading(false);
  }, [segment]);

  useEffect(() => {
    fetchHours();
  }, [fetchHours]);

  const isOpenToday = () => {
    const today = new Date().getDay();
    const todayHours = hours.find((h) => h.day_of_week === today);
    return todayHours?.is_open ?? false;
  };

  return { hours, isLoading, isOpenToday, refresh: fetchHours };
}
