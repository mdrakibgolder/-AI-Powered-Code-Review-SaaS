import { Queue } from "bullmq";
import { redis } from "@/lib/redis";

export const REVIEW_QUEUE = "review-pr";

export type ReviewJobPayload = {
  workspaceId: string;
  repositoryId: string;
  owner: string;
  repo: string;
  pullNumber: number;
};

export const reviewQueue = new Queue<ReviewJobPayload>(REVIEW_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5_000
    },
    removeOnComplete: 200,
    removeOnFail: 200
  }
});
