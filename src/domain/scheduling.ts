import type {
  AvailabilityException,
  ServiceAppointment,
  ServiceTicket,
  ServiceZone,
  Technician,
} from '@/types/models';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  reason?: string;
  conflictingAppointment?: ServiceAppointment;
}

export function checkAppointmentConflict(params: {
  technician: Technician;
  date: string;
  startTime: string;
  endTime: string;
  travelBufferMinutes?: number;
  existingAppointments: ServiceAppointment[];
  exceptions: AvailabilityException[];
  excludeAppointmentId?: string;
}): ConflictCheckResult {
  const {
    technician,
    date,
    startTime,
    endTime,
    travelBufferMinutes = 20,
    existingAppointments,
    exceptions,
    excludeAppointmentId,
  } = params;

  const leave = exceptions.find(
    (e) => e.technicianId === technician.id && e.date === date
  );
  if (leave) {
    return {
      hasConflict: true,
      reason: `Technician marked "${leave.type}" on ${date}`,
    };
  }

  const reqStart = timeToMinutes(startTime);
  const reqEnd = timeToMinutes(endTime);
  if (reqEnd <= reqStart) {
    return { hasConflict: true, reason: 'End time must be after start time' };
  }

  const workStart = timeToMinutes(technician.workingStart);
  const workEnd = timeToMinutes(technician.workingEnd);
  if (reqStart < workStart || reqEnd > workEnd) {
    return {
      hasConflict: true,
      reason: `Outside working hours (${technician.workingStart}–${technician.workingEnd})`,
    };
  }

  const dayAppts = existingAppointments.filter(
    (a) =>
      a.technicianId === technician.id &&
      a.date === date &&
      a.status !== 'Cancelled' &&
      a.id !== excludeAppointmentId
  );

  for (const appt of dayAppts) {
    const aStart = timeToMinutes(appt.startTime) - travelBufferMinutes;
    const aEnd = timeToMinutes(appt.endTime) + travelBufferMinutes;
    if (reqStart < aEnd && reqEnd > aStart) {
      return {
        hasConflict: true,
        reason: `Overlaps with ${appt.appointmentNo} (${appt.startTime}–${appt.endTime} incl. ${travelBufferMinutes}m buffer)`,
        conflictingAppointment: appt,
      };
    }
  }

  const existingHours = dayAppts.reduce(
    (sum, a) => sum + (timeToMinutes(a.endTime) - timeToMinutes(a.startTime)) / 60,
    0
  );
  const newHours = (reqEnd - reqStart) / 60;
  if (existingHours + newHours > technician.maxDailyHours) {
    return {
      hasConflict: true,
      reason: `Exceeds configured daily limit of ${technician.maxDailyHours}h`,
    };
  }

  return { hasConflict: false };
}

export interface TechnicianRecommendation {
  technician: Technician;
  score: number;
  zoneMatch: boolean;
  skillMatch: boolean;
  available: boolean;
  existingJobsToday: number;
  existingHoursToday: number;
  suggestedSlot: string;
  explanation: string[];
  conflictReason?: string;
}

export function recommendTechnicians(params: {
  ticket: ServiceTicket;
  requiredSkill: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  technicians: Technician[];
  zones: ServiceZone[];
  appointments: ServiceAppointment[];
  exceptions: AvailabilityException[];
}): TechnicianRecommendation[] {
  const {
    ticket,
    requiredSkill,
    date,
    startTime,
    durationMinutes,
    technicians,
    zones,
    appointments,
    exceptions,
  } = params;

  const endTime = minutesToTime(timeToMinutes(startTime) + durationMinutes);
  const zone = zones.find((z) => z.id === ticket.zoneId);
  const buffer = zone?.travelBufferMinutes ?? 20;

  return technicians
    .filter((t) => t.active && t.branchId === ticket.branchId)
    .map((tech) => {
      const zoneMatch = tech.zoneIds.includes(ticket.zoneId);
      const skillMatch = tech.skills.some((s) =>
        s.toLowerCase().includes(requiredSkill.toLowerCase()) ||
        requiredSkill.toLowerCase().includes(s.toLowerCase())
      );

      const dayAppts = appointments.filter(
        (a) => a.technicianId === tech.id && a.date === date && a.status !== 'Cancelled'
      );
      const existingHoursToday = dayAppts.reduce(
        (sum, a) => sum + (timeToMinutes(a.endTime) - timeToMinutes(a.startTime)) / 60,
        0
      );

      const conflict = checkAppointmentConflict({
        technician: tech,
        date,
        startTime,
        endTime,
        travelBufferMinutes: buffer,
        existingAppointments: appointments,
        exceptions,
      });

      let score = 50;
      const explanation: string[] = [];

      if (zoneMatch) {
        score += 20;
        explanation.push(`Covers assigned service zone (${buffer}m travel buffer)`);
      } else {
        explanation.push('Cross-zone assignment (manual review advised)');
      }

      if (skillMatch) {
        score += 20;
        explanation.push(`Skill match: ${requiredSkill}`);
      }

      if (!conflict.hasConflict) {
        score += 15;
        explanation.push(`Slot ${startTime}–${endTime} is available`);
      } else {
        score -= 40;
        explanation.push(`Unavailable: ${conflict.reason}`);
      }

      score -= Math.min(20, dayAppts.length * 5);

      return {
        technician: tech,
        score: Math.max(0, Math.min(100, score)),
        zoneMatch,
        skillMatch,
        available: !conflict.hasConflict,
        existingJobsToday: dayAppts.length,
        existingHoursToday: Number(existingHoursToday.toFixed(1)),
        suggestedSlot: `${startTime}–${endTime}`,
        explanation,
        conflictReason: conflict.reason,
      };
    })
    .sort((a, b) => b.score - a.score);
}
