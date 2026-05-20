import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Appointment, LoyaltyInfo } from '@/lib/types';

export function useAppointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('appointments')
      .select(`
        *,
        service:services(*),
        staff:profiles!appointments_staff_id_fkey(id, full_name, avatar_url)
      `)
      .eq('client_id', user.id)
      .order('start_at', { ascending: false });

    if (err) {
      setError(err.message);
    } else {
      setAppointments((data as unknown as Appointment[]) || []);
    }
    setIsLoading(false);
  }, [user?.id]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const upcomingAppointment = appointments
    .filter((a) => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.start_at) >= new Date())
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())[0];

  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  const loyaltyInfo: LoyaltyInfo = {
    totalCompleted: completedCount,
    freeServicesEarned: Math.floor(completedCount / 10),
    freeServicesRedeemed: 0, // TODO: Track redeemed count when backend supports it
    freeServicesAvailable: Math.floor(completedCount / 10), // - redeemed
    progressToNext: completedCount % 10,
  };

  const cancelAppointment = async (appointmentId: string) => {
    const { error: err } = await supabase
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', appointmentId)
      .eq('client_id', user?.id || '');

    if (!err) {
      await fetchAppointments();
    }
    return { error: err?.message ?? null };
  };

  const createAppointment = async (data: {
    staff_id: string;
    service_id: string;
    start_at: string;
    end_at: string;
    notes?: string;
  }) => {
    if (!user?.id) return { error: 'No autenticado' };

    const startAt = new Date(data.start_at);
    const endAt = new Date(data.end_at);
    const dayStart = new Date(startAt);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(startAt);
    dayEnd.setHours(23, 59, 59, 999);

    const { data: existingAppointments, error: conflictError } = await supabase
      .from('appointments')
      .select('id, start_at, end_at, status')
      .eq('staff_id', data.staff_id)
      .neq('status', 'cancelled')
      .lt('start_at', dayEnd.toISOString())
      .gt('end_at', dayStart.toISOString());

    if (conflictError) {
      return { error: conflictError.message };
    }

    const hasConflict = ((existingAppointments || []) as { start_at: string; end_at: string }[]).some((appointment) => {
      const appointmentStart = new Date(appointment.start_at);
      const appointmentEnd = new Date(appointment.end_at);
      const sameHour = appointmentStart.getHours() === startAt.getHours();
      const overlaps = startAt < appointmentEnd && endAt > appointmentStart;
      return sameHour || overlaps;
    });

    if (hasConflict) {
      return { error: 'Este profesional ya tiene una cita en esa hora. Elige otro horario.' };
    }

    const { error: err } = await supabase.from('appointments').insert({
      client_id: user.id,
      staff_id: data.staff_id,
      service_id: data.service_id,
      start_at: data.start_at,
      end_at: data.end_at,
      notes: data.notes || null,
      status: 'pending',
    });

    if (!err) {
      await fetchAppointments();
    }
    return { error: err?.message ?? null };
  };

  return {
    appointments,
    upcomingAppointment,
    completedCount,
    loyaltyInfo,
    isLoading,
    error,
    refresh: fetchAppointments,
    cancelAppointment,
    createAppointment,
  };
}
