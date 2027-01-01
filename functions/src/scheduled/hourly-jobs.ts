import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";

import { HourlyJobName, jobsDueAt } from "../shared/hourly-jobs-schedule";
import { runJobPhases } from "../shared/run-jobs";
import { badgeCheck } from "./badge-check";
import { feedbackReminderCheck } from "./feedback-reminder-check";
import { monthlyFeedbackSummary } from "./monthly-feedback-summary";
import { monthlyGymReport } from "./monthly-gym-report";
import { recurringExpenseCheck } from "./recurring-expense-check";
import { refreshRemoteConfigCache } from "./refresh-remote-config-cache";
import { subscriptionRenewalCheck, subscriptionRenewalSecrets } from "./subscription-renewal-check";
import { trialExpiryCheck } from "./trial-expiry-check";
import { weeklyGymReport } from "./weekly-gym-report";
import { weeklySubscriberSummary } from "./weekly-subscriber-summary";

const JOB_HANDLERS: Record<HourlyJobName, () => Promise<void>> = {
  refreshRemoteConfigCache,
  weeklySubscriberSummary,
  badgeCheck,
  weeklyGymReport,
  monthlyGymReport,
  feedbackReminderCheck,
  monthlyFeedbackSummary,
  recurringExpenseCheck,
  trialExpiryCheck,
  subscriptionRenewalCheck,
};

/** Diğer işler Remote Config cache'ini okuduğu için yenileme önce biter. */
const FIRST_JOBS: HourlyJobName[] = ["refreshRemoteConfigCache"];

/**
 * `trialExpiryCheck` ile aynı `subscriptionStatus` alanını yazıyor; aynı anda
 * çalışırlarsa store'un "active" dediği salon "expired" kalabilir. Son sözü
 * store söylesin diye en sonda çalışır.
 */
const LAST_JOBS: HourlyJobName[] = ["subscriptionRenewalCheck"];

/**
 * Projedeki TEK zamanlanmış fonksiyon. Cloud Scheduler görev başına aylık
 * ücret alıyor ve faturalandırma hesabı başına (proje başına DEĞİL) yalnız
 * 3 görev ücretsiz; eskiden her iş ayrı bir görevdi (10 görev). Yeni bir
 * zamanlanmış iş gerekirse `onSchedule` ile yeni fonksiyon AÇMA: işi buraya
 * ve saatini `hourly-jobs-schedule.ts`'e ekle.
 *
 * Her iş kendi `withFailureAlerting` sarmalayıcısını korur; yani
 * `functionHealth` sayaçları ve alarm mailleri iş bazında aynen sürer.
 *
 * Saat `scheduleTime`'dan okunur: fonksiyon geç başlasa bile doğru saatin
 * işleri çalışır.
 */
export const hourlyJobs = onSchedule(
  {
    schedule: "0 * * * *",
    timeZone: "Europe/Istanbul",
    timeoutSeconds: 180,
    memory: "512MiB",
    secrets: subscriptionRenewalSecrets,
  },
  async (event) => {
    const dueNames = jobsDueAt(new Date(event.scheduleTime));
    logger.info(`Saatlik işler: ${dueNames.join(", ")}`);

    const toJobs = (names: HourlyJobName[]) => names.map((name) => ({ name, run: JOB_HANDLERS[name] }));
    await runJobPhases([
      toJobs(dueNames.filter((name) => FIRST_JOBS.includes(name))),
      toJobs(dueNames.filter((name) => !FIRST_JOBS.includes(name) && !LAST_JOBS.includes(name))),
      toJobs(dueNames.filter((name) => LAST_JOBS.includes(name))),
    ]);
  },
);
