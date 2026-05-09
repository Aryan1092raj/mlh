import { Octokit } from "octokit"

export function getOctokit(accessToken: string) {
  return new Octokit({ auth: accessToken })
}

export async function getUserRepositories(accessToken: string) {
  const octokit = getOctokit(accessToken)
  
  const { data: repos } = await octokit.request("GET /user/repos", {
    sort: "updated",
    per_page: 100,
   affiliation: "owner,collaborator,organization_member",
  })
  
  return repos.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    language: repo.language,
    defaultBranch: repo.default_branch,
    private: repo.private,
    updatedAt: repo.updated_at,
  }))
}

export async function installWebhook(
  accessToken: string,
  owner: string,
  repo: string,
  webhookUrl: string,
  secret: string
) {
  const octokit = getOctokit(accessToken)
  
  const { data: webhook } = await octokit.request("POST /repos/{owner}/{repo}/hooks", {
    owner,
    repo,
    config: {
      url: webhookUrl,
      content_type: "json",
      secret,
    },
    events: ["push"],
    active: true,
  })
  
  return webhook
}

export async function removeWebhook(
  accessToken: string,
  owner: string,
  repo: string,
  webhookId: number
) {
  const octokit = getOctokit(accessToken)
  
  await octokit.request("DELETE /repos/{owner}/{repo}/hooks/{hook_id}", {
    owner,
    repo,
    hook_id: webhookId,
  })
}