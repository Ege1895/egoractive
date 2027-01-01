import { istanbulYearMonthDay } from "./monthly-schedule";
import { istanbulDayAndHour } from "./weekly-schedule";

export type HourlyJobName =
  | "refreshRemoteConfigCache"
  | "weeklySubscriberSummary"
  | "badgeCheck"
  | "weeklyGymReport"
  | "monthlyGymReport"
  | "feedbackReminderCheck"
  | "monthlyFeedbackSummary"
  | "recurringExpenseCheck"
  | "trialExpiryCheck"
  | "subscriptionRenewalCheck";

/** Bütün saatler İstanbul yerel saatidir. */
const CONFIG_REFRESH_INTERVAL_HOURS = 2;
const REPORT_HOUR = 6;
const BADGE_CHECK_HOUR = 6;
const FEEDBACK_HOUR = 10;
const DAILY_MAINTENANCE_HOUR = 22;

const MONDAY = 1;
const FIRST_DAY_OF_MONTH = 1;

/**
 * Verilen saat diliminde hangi işlerin çalışacağını döner. Saf fonksiyon —
 * takvim Firebase'e dokunmadan test edilebilsin diye ayrı tutuldu.
 *
 * `weeklySubscriberSummary` her saat döner: gün/saatini Remote Config'ten
 * kendisi okuyor (`isWeeklyReportDue`). Geri bildirim işleri de her gün
 * döner, ayın doğru günü olup olmadığını kendileri kontrol eder.
 */
export function jobsDueAt(slot: Date): HourlyJobName[] {
  const { isoDayOfWeek, hour } = istanbulDayAndHour(slot);
  const { day } = istanbulYearMonthDay(slot);
  const jobs: HourlyJobName[] = [];

  if (hour % CONFIG_REFRESH_INTERVAL_HOURS === 0) jobs.push("refreshRemoteConfigCache");

  jobs.push("weeklySubscriberSummary");

  if (hour === BADGE_CHECK_HOUR) jobs.push("badgeCheck");
  if (hour === REPORT_HOUR && isoDayOfWeek === MONDAY) jobs.push("weeklyGymReport");
  if (hour === REPORT_HOUR && day === FIRST_DAY_OF_MONTH) jobs.push("monthlyGymReport");
  if (hour === FEEDBACK_HOUR) jobs.push("feedbackReminderCheck", "monthlyFeedbackSummary");
  if (hour === DAILY_MAINTENANCE_HOUR) {
    jobs.push("recurringExpenseCheck", "trialExpiryCheck", "subscriptionRenewalCheck");
  }

  return jobs;
}
