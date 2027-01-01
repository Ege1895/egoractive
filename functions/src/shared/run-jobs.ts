/** Çalıştırılacak tek bir iş. */
export interface NamedJob {
  name: string;
  run: () => Promise<void>;
}

/**
 * Aşamaları SIRAYLA, bir aşamanın işlerini aynı anda çalıştırır. Bir işin
 * hatası ne aşamadaki diğer işleri ne de sonraki aşamaları durdurur. En az
 * biri hata verdiyse en sonda fırlatır ki çalışma Cloud Scheduler'da ve
 * loglarda başarısız görünsün.
 */
export async function runJobPhases(phases: NamedJob[][]): Promise<void> {
  const failedNames: string[] = [];

  for (const jobs of phases) {
    const outcomes = await Promise.allSettled(jobs.map(async (job) => job.run()));
    outcomes.forEach((outcome, index) => {
      if (outcome.status === "rejected") failedNames.push(jobs[index].name);
    });
  }

  if (failedNames.length > 0) {
    throw new Error(`Hata veren işler: ${failedNames.join(", ")}`);
  }
}
