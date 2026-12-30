const PULL_REQUEST_URL = /github\.com\/([^/\s]+\/[^/\s]+)\/pull\/(\d+)/

/** The repository and number inside a pasted pull request URL, if there is one. */
export function fromPullRequestUrl(text: string) {
  const url = text.match(PULL_REQUEST_URL)
  return url && { repository: url[1], number: url[2] }
}

/** Accepts "owner/name" plus a number, or a pasted pull request URL. */
export function parsePullRequest(repository: string, number: string) {
  const url = fromPullRequestUrl(repository)
  if (url) return { repository: url.repository, prNumber: Number(url.number) }
  return { repository: repository.trim(), prNumber: Number(number.trim().replace(/^#/, '')) }
}
