import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { StaffProfile, Profile } from '@/lib/types';

interface StaffWithProfile extends StaffProfile {
  profile: Profile;
}

export function useStaff(serviceId?: string) {
  const [staff, setStaff] = useState<StaffWithProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const fetchStaff = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    const canUpdate = () => mountedRef.current && requestIdRef.current === requestId;

    setIsLoading(true);

    try {
      if (serviceId) {
        // Get staff who provide this specific service
        const { data: staffServices } = await supabase
          .from('staff_services')
          .select('staff_id')
          .eq('service_id', serviceId);

        const staffIds = staffServices?.map((ss) => ss.staff_id) || [];

        if (staffIds.length > 0) {
          const { data } = await supabase
            .from('staff_profiles')
            .select('*, profile:profiles!staff_profiles_id_fkey(*)')
            .in('id', staffIds)
            .eq('is_active', true);

          if (canUpdate()) {
            setStaff((data as unknown as StaffWithProfile[]) || []);
          }
        } else {
          // Fallback: if no staff_services entries exist, show all active staff
          const { data } = await supabase
            .from('staff_profiles')
            .select('*, profile:profiles!staff_profiles_id_fkey(*)')
            .eq('is_active', true);

          if (canUpdate()) {
            setStaff((data as unknown as StaffWithProfile[]) || []);
          }
        }
      } else {
        const { data } = await supabase
          .from('staff_profiles')
          .select('*, profile:profiles!staff_profiles_id_fkey(*)')
          .eq('is_active', true);

        if (canUpdate()) {
          setStaff((data as unknown as StaffWithProfile[]) || []);
        }
      }
    } catch (err) {
      console.warn('[useStaff] fetch error:', err);
      if (canUpdate()) {
        setStaff([]);
      }
    }

    if (canUpdate()) {
      setIsLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    mountedRef.current = true;
    fetchStaff();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchStaff]);

  return { staff, isLoading, refresh: fetchStaff };
}
