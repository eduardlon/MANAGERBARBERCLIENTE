import { supabase } from '@/lib/supabase';
import type { Appointment, BusinessHours, ClientSegment, Service, StaffProfile, Profile } from '@/lib/types';

type StaffWithProfile = StaffProfile & { profile?: Profile };

const TIME_ZONE = 'America/Bogota';

export interface AssistantSlot {
  staff_id: string;
  staff_name: string;
  starts_at: string;
  ends_at: string;
  date: string;
  time: string;
}

export interface AssistantSnapshot {
  now: string;
  now_local: string;
  segment: 'barberia' | 'spa';
  upcomingAppointments: Appointment[];
  services: Service[];
  staff: StaffWithProfile[];
  nextAvailableSlots: AssistantSlot[];
}

export interface AssistantScheduleParams {
  segment?: 'barberia' | 'spa';
  service_name?: string;
  staff_name?: string;
  date?: string;
  time?: string;
  notes?: string;
}

interface SnapshotOptions {
  includeAvailability?: boolean;
}

function datePartsInBogota(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return {
    year: parts.find((part) => part.type === 'year')?.value || '1970',
    month: parts.find((part) => part.type === 'month')?.value || '01',
    day: parts.find((part) => part.type === 'day')?.value || '01',
  };
}

export function toLocalDateKey(date: Date) {
  const { year, month, day } = datePartsInBogota(date);
  return `${year}-${month}-${day}`;
}

export function formatLocalTime(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value || '00';
  const minute = parts.find((part) => part.type === 'minute')?.value || '00';
  return `${hour === '24' ? '00' : hour}:${minute}`;
}

export function formatLocalDateTime(date: Date) {
  const dateText = new Intl.DateTimeFormat('es-CO', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return `${dateText} a las ${formatLocalTime(date)}`;
}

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

function formatTime(date: Date) {
  return formatLocalTime(date);
}

function normalize(value?: string | null) {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function matchesName(candidate: string | null | undefined, query: string | null | undefined) {
  const a = normalize(candidate);
  const b = normalize(query);
  return !!a && !!b && (a.includes(b) || b.includes(a));
}

function appointmentConflicts(startAt: Date, endAt: Date, appointments: { start_at: string; end_at: string }[]) {
  return appointments.some((appointment) => {
    const appointmentStart = new Date(appointment.start_at);
    const appointmentEnd = new Date(appointment.end_at);
    const sameHour = appointmentStart.getHours() === startAt.getHours();
    const overlaps = startAt < appointmentEnd && endAt > appointmentStart;
    return sameHour || overlaps;
  });
}

async function getStaffForService(serviceId: string) {
  const { data: staffServices } = await supabase
    .from('staff_services')
    .select('staff_id')
    .eq('service_id', serviceId);

  return ((staffServices || []) as { staff_id: string }[]).map((item) => item.staff_id);
}

export async function getAvailableSlotsForStaff({
  staffId,
  staffName,
  segment,
  date,
  durationMinutes,
}: {
  staffId: string;
  staffName: string;
  segment: 'barberia' | 'spa';
  date: string;
  durationMinutes: number;
}) {
  const selectedDay = parseLocalDate(date);
  const dayStart = new Date(selectedDay);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(selectedDay);
  dayEnd.setHours(23, 59, 59, 999);

  const [{ data: hours }, { data: appointments }] = await Promise.all([
    supabase
      .from('business_hours')
      .select('*')
      .eq('segment', segment)
      .eq('day_of_week', selectedDay.getDay())
      .maybeSingle(),
    supabase
      .from('appointments')
      .select('id, start_at, end_at, status')
      .eq('staff_id', staffId)
      .neq('status', 'cancelled')
      .lt('start_at', dayEnd.toISOString())
      .gt('end_at', dayStart.toISOString()),
  ]);

  if (!hours || !hours.is_open) return [];

  const now = new Date();
  const openAt = applyTime(selectedDay, hours.opens_at);
  const closeAt = applyTime(selectedDay, hours.closes_at);
  const booked = (appointments || []) as { start_at: string; end_at: string }[];
  const duration = Math.max(30, durationMinutes || 30);
  const slots: AssistantSlot[] = [];

  for (let cursor = new Date(openAt); cursor.getTime() + duration * 60000 <= closeAt.getTime(); cursor = new Date(cursor.getTime() + 30 * 60000)) {
    const startAt = new Date(cursor);
    const endAt = new Date(startAt.getTime() + duration * 60000);

    if (startAt > now && !appointmentConflicts(startAt, endAt, booked)) {
      slots.push({
        staff_id: staffId,
        staff_name: staffName,
        starts_at: startAt.toISOString(),
        ends_at: endAt.toISOString(),
        date,
        time: formatTime(startAt),
      });
    }
  }

  return slots;
}

async function getNextSlots(staff: StaffWithProfile[], segment: 'barberia' | 'spa', durationMinutes = 30, daysAhead = 14) {
  const allSlots: AssistantSlot[] = [];
  const activeStaff = staff.slice(0, 8);
  const staffIds = activeStaff.map((staffMember) => staffMember.id);

  if (!staffIds.length) return [];

  const firstDay = parseLocalDate(toLocalDateKey(new Date()));
  const lastDay = new Date(firstDay);
  lastDay.setDate(firstDay.getDate() + daysAhead);
  lastDay.setHours(23, 59, 59, 999);

  const [{ data: hours }, { data: appointments }] = await Promise.all([
    supabase
      .from('business_hours')
      .select('*')
      .eq('segment', segment),
    supabase
      .from('appointments')
      .select('staff_id, start_at, end_at, status')
      .in('staff_id', staffIds)
      .neq('status', 'cancelled')
      .lt('start_at', lastDay.toISOString())
      .gt('end_at', firstDay.toISOString()),
  ]);

  const hoursByDay = new Map<number, BusinessHours>();
  ((hours || []) as BusinessHours[]).forEach((item) => {
    if (item.is_open) {
      hoursByDay.set(item.day_of_week, item);
    }
  });

  const booked = (appointments || []) as { staff_id: string; start_at: string; end_at: string }[];
  const now = new Date();
  const duration = Math.max(30, durationMinutes || 30);

  for (let offset = 0; offset < daysAhead; offset++) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const dateKey = toLocalDateKey(date);
    const selectedDay = parseLocalDate(dateKey);
    const dayHours = hoursByDay.get(selectedDay.getDay());

    if (!dayHours) continue;

    const openAt = applyTime(selectedDay, dayHours.opens_at);
    const closeAt = applyTime(selectedDay, dayHours.closes_at);
    const dayStart = new Date(selectedDay);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(selectedDay);
    dayEnd.setHours(23, 59, 59, 999);

    for (const staffMember of activeStaff) {
      const staffBooked = booked.filter((appointment) => {
        const appointmentStart = new Date(appointment.start_at);
        const appointmentEnd = new Date(appointment.end_at);
        return appointment.staff_id === staffMember.id && appointmentStart < dayEnd && appointmentEnd > dayStart;
      });

      for (let cursor = new Date(openAt); cursor.getTime() + duration * 60000 <= closeAt.getTime(); cursor = new Date(cursor.getTime() + 30 * 60000)) {
        const startAt = new Date(cursor);
        const endAt = new Date(startAt.getTime() + duration * 60000);

        if (startAt > now && !appointmentConflicts(startAt, endAt, staffBooked)) {
          allSlots.push({
            staff_id: staffMember.id,
            staff_name: staffMember.profile?.full_name || 'Profesional disponible',
            starts_at: startAt.toISOString(),
            ends_at: endAt.toISOString(),
            date: dateKey,
            time: formatTime(startAt),
          });
        }
      }
    }
  }

  return allSlots
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, 8);
}

export async function fetchAssistantSnapshot(
  userId: string,
  segment: ClientSegment | null | undefined,
  options: SnapshotOptions = {}
): Promise<AssistantSnapshot> {
  const activeSegment = segment === 'spa' ? 'spa' : 'barberia';
  const now = new Date();
  const soonFloor = new Date(now.getTime() - 15 * 60000);
  const includeAvailability = options.includeAvailability ?? true;

  const [{ data: appointments }, { data: services }, { data: staff }] = await Promise.all([
    supabase
      .from('appointments')
      .select('*, service:services(*), staff:profiles!appointments_staff_id_fkey(id, full_name, avatar_url, email, username, role, customer_segment, phone, is_active, push_token, created_at, updated_at)')
      .eq('client_id', userId)
      .neq('status', 'cancelled')
      .gte('start_at', soonFloor.toISOString())
      .order('start_at', { ascending: true })
      .limit(8),
    supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .eq('business_line', activeSegment)
      .order('sort_order', { ascending: true }),
    supabase
      .from('staff_profiles')
      .select('*, profile:profiles!staff_profiles_id_fkey(*)')
      .eq('is_active', true),
  ]);

  const activeServices = (services || []) as Service[];
  const activeStaff = (staff || []) as unknown as StaffWithProfile[];
  const defaultDuration = activeServices[0]?.duration_minutes || 30;
  const nextAvailableSlots = includeAvailability
    ? await getNextSlots(activeStaff, activeSegment, defaultDuration, 7)
    : [];

  return {
    now: now.toISOString(),
    now_local: `${toLocalDateKey(now)} ${formatLocalTime(now)}`,
    segment: activeSegment,
    upcomingAppointments: ((appointments || []) as unknown as Appointment[]).filter((appointment) => (
      appointment.status === 'pending' || appointment.status === 'confirmed'
    )),
    services: activeServices,
    staff: activeStaff,
    nextAvailableSlots,
  };
}

export function snapshotToPrompt(snapshot: AssistantSnapshot) {
  const appointments = snapshot.upcomingAppointments.map((appointment) => ({
    id: appointment.id,
    service: appointment.service?.name || 'Servicio',
    professional: appointment.staff?.full_name || 'Profesional',
    date: toLocalDateKey(new Date(appointment.start_at)),
    time: formatLocalTime(new Date(appointment.start_at)),
    display: formatLocalDateTime(new Date(appointment.start_at)),
    status: appointment.status,
  }));

  return JSON.stringify({
    now_local: snapshot.now_local,
    segment: snapshot.segment,
    upcomingAppointments: appointments,
    services: snapshot.services.slice(0, 8).map((service) => ({
      id: service.id,
      name: service.name,
      duration_minutes: service.duration_minutes,
    })),
    staff: snapshot.staff.slice(0, 8).map((staffMember) => ({
      id: staffMember.id,
      name: staffMember.profile?.full_name,
      type: staffMember.staff_type,
    })),
    nextAvailableSlots: snapshot.nextAvailableSlots.slice(0, 6),
  });
}

export async function scheduleAppointmentFromAssistant(userId: string, snapshot: AssistantSnapshot, params: AssistantScheduleParams) {
  const service = params.service_name
    ? snapshot.services.find((item) => matchesName(item.name, params.service_name))
    : snapshot.services[0];

  if (!service) {
    return {
      ok: false,
      text: `No encontre ese servicio. Puedes elegir: ${snapshot.services.slice(0, 5).map((item) => item.name).join(', ')}.`,
    };
  }

  if (!params.date || !/^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
    return {
      ok: false,
      text: `Para agendar necesito la fecha. Los cupos mas cercanos son: ${snapshot.nextAvailableSlots.slice(0, 3).map((slot) => `${slot.date} ${slot.time} con ${slot.staff_name}`).join('; ')}.`,
    };
  }

  if (!params.time || !/^\d{2}:\d{2}$/.test(params.time)) {
    const daySlots = snapshot.nextAvailableSlots.filter((slot) => slot.date === params.date).slice(0, 5);
    return {
      ok: false,
      text: daySlots.length
        ? `Para ese dia tengo estos horarios: ${daySlots.map((slot) => `${slot.time} con ${slot.staff_name}`).join(', ')}.`
        : 'Necesito que me indiques la hora exacta para agendar.',
    };
  }

  const requestedTime = params.time;

  const serviceStaffIds = await getStaffForService(service.id);
  const eligibleStaff = snapshot.staff.filter((staffMember) => (
    serviceStaffIds.length === 0 || serviceStaffIds.includes(staffMember.id)
  ));
  const preferredStaff = params.staff_name
    ? eligibleStaff.find((staffMember) => matchesName(staffMember.profile?.full_name, params.staff_name))
    : undefined;
  const candidates = preferredStaff ? [preferredStaff] : eligibleStaff;

  for (const staffMember of candidates) {
    const slots = await getAvailableSlotsForStaff({
      staffId: staffMember.id,
      staffName: staffMember.profile?.full_name || 'Profesional disponible',
      segment: snapshot.segment,
      date: params.date,
      durationMinutes: service.duration_minutes,
    });
    const selectedSlot = slots.find((slot) => slot.time === requestedTime);

    if (selectedSlot) {
      const { error } = await supabase.from('appointments').insert({
        client_id: userId,
        staff_id: staffMember.id,
        service_id: service.id,
        start_at: selectedSlot.starts_at,
        end_at: selectedSlot.ends_at,
        notes: params.notes || 'Agendada por Manager AI',
        status: 'pending',
      });

      if (error) {
        return { ok: false, text: error.message };
      }

      return {
        ok: true,
        text: `Listo, agende ${service.name} para el ${params.date} a las ${requestedTime} con ${staffMember.profile?.full_name || 'el profesional'}.`,
      };
    }
  }

  const alternatives = await getNextSlots(candidates, snapshot.segment, service.duration_minutes, 10);
  return {
    ok: false,
    text: alternatives.length
      ? `Ese horario no esta disponible. Los cupos mas cercanos son: ${alternatives.slice(0, 4).map((slot) => `${slot.date} ${slot.time} con ${slot.staff_name}`).join('; ')}.`
      : 'No encontre cupos disponibles para ese servicio en los proximos dias.',
  };
}
