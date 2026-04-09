import { Octokit } from "@octokit/rest";

export function githubClient(token: string) {
  return new Octokit({ auth: token });
}

export type DiffFile = {
  filename: string;
  patch: string;
};

export async function fetchPullRequestDiff(params: {
  token: string;
  owner: string;
  repo: string;
  pullNumber: number;
}) {
  const octokit = githubClient(params.token);
  const { data } = await octokit.pulls.listFiles({
    owner: params.owner,
    repo: params.repo,
    pull_number: params.pullNumber,
    per_page: 100
  });

  return data
    .filter((file) => typeof file.patch === "string" && file.patch.length > 0)
    .map((file) => ({ filename: file.filename, patch: file.patch as string } satisfies DiffFile));
}
