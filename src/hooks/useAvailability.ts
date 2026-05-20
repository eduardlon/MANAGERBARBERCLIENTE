import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { AvailabilitySlot } from '@/lib/types';

function parseLocalDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function applyTime(base: Date, value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  const result = new Date(base);
  result.setHours(hours || 0, minutes || 0, 0, 0);
  return result;
}

function makeSlot(staffId: string, startsAt: Date, durationMinutes: number): AvailabilitySlot {
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60000);
  return {
    id: `${staffId}-${startsAt.toISOString()}`,
    staff_id: staffId,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    is_booked: false,
    created_at: startsAt.toISOString(),
  };
}

export function useAvailability(staffId?: string, date?: string, segment?: 'barberia' | 'spa' | null, durationMinutes = 30) {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const requestIdRef = useRef(0);

  const fetchSlots = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (!staffId || !date || !segment) {
      setSlots([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const selectedDay = parseLocalDate(date);
    const dayStart = new Date(selectedDay);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(selectedDay);
    dayEnd.setHours(23, 59, 59, 999);

    const dayOfWeek = selectedDay.getDay();

    const [{ data: hours }, { data: appointments }] = await Promise.all([
      supabase
        .from('business_hours')
        .select('*')
        .eq('segment', segment)
        .eq('day_of_week', dayOfWeek)
        .maybeSingle(),
      supabase
        .from('appointments')
        .select('id, start_at, end_at, status')
        .eq('staff_id', staffId)
        .neq('status', 'cancelled')
        .lt('start_at', dayEnd.toISOString())
        .gt('end_at', dayStart.toISOString()),
    ]);

    if (requestIdRef.current !== requestId) return;

    if (!hours || !hours.is_open) {
      setSlots([]);
      setIsLoading(false);
      return;
    }

    const now = new Date();
    const openAt = applyTime(selectedDay, hours.opens_at);
    const closeAt = applyTime(selectedDay, hours.closes_at);
    const generated: AvailabilitySlot[] = [];
    const booked = (appointments || []) as { start_at: string; end_at: string }[];
    const duration = Math.max(30, durationMinutes || 30);

    for (let cursor = new Date(openAt); cursor.getTime() + duration * 60000 <= closeAt.getTime(); cursor = new Date(cursor.getTime() + 30 * 60000)) {
      const slotStart = new Date(cursor);
      const slotEnd = new Date(slotStart.getTime() + duration * 60000);
      const isPast = slotStart <= now;
      const conflicts = booked.some((appointment) => {
        const appointmentStart = new Date(appointment.start_at);
        const appointmentEnd = new Date(appointment.end_at);
        const sameHour = appointmentStart.getHours() === slotStart.getHours();
        const overlaps = slotStart < appointmentEnd && slotEnd > appointmentStart;
        return sameHour || overlaps;
      });

      if (!isPast && !conflicts) {
        generated.push(makeSlot(staffId, slotStart, duration));
      }
    }

    setSlots(generated);
    setIsLoading(false);
  }, [staffId, date, segment, durationMinutes]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  return { slots, isLoading, refresh: fetchSlots };
}
