import { githubClient } from "@/lib/github/client";

export type GitHubCommentInput = {
  path: string;
  line: number;
  body: string;
};

export async function postGitHubReviewComments(params: {
  token: string;
  owner: string;
  repo: string;
  pullNumber: number;
  commitId: string;
  comments: GitHubCommentInput[];
}) {
  if (params.comments.length === 0) {
    return;
  }

  const octokit = githubClient(params.token);

  await octokit.pulls.createReview({
    owner: params.owner,
    repo: params.repo,
    pull_number: params.pullNumber,
    commit_id: params.commitId,
    event: "COMMENT",
    comments: params.comments.map((comment) => ({
      path: comment.path,
      line: comment.line,
      side: "RIGHT",
      body: comment.body
    }))
  });
}
