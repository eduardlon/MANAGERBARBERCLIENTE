import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { Service } from '@/lib/types';

export function useServices(segment?: string) {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const requestIdRef = useRef(0);

  const fetchServices = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoading(true);

    let query = supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (segment) {
      query = query.eq('business_line', segment);
    }

    const { data } = await query;
    if (requestIdRef.current !== requestId) return;

    setServices((data as Service[]) || []);
    setIsLoading(false);
  }, [segment]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  return { services, isLoading, refresh: fetchServices };
}
