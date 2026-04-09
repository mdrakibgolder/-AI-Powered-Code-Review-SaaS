import { Worker } from "bullmq";
import { REVIEW_QUEUE } from "@/lib/jobs/queue";
import { processReviewJob } from "@/lib/jobs/process-review";
import { redis } from "@/lib/redis";

const worker = new Worker(
  REVIEW_QUEUE,
  async (job) => {
    await processReviewJob(job.data);
  },
  {
    connection: redis,
    concurrency: 5
  }
);

worker.on("completed", (job) => {
  console.log(`Review job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
  console.error(`Review job ${job?.id} failed`, error);
});

console.log("Worker is listening for review jobs...");
