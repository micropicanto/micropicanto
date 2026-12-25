// Count public, non-fork repositories owned by the profile. All times use IST.
// The only network operations here are GETs for public GitHub data.
const owner = 'micropicanto'
const extensions = {
  py:'Python', pyw:'Python', js:'JavaScript', jsx:'JavaScript', mjs:'JavaScript',
  cjs:'JavaScript', ts:'TypeScript', tsx:'TypeScript', sql:'SQL', html:'HTML',
  htm:'HTML', css:'CSS', java:'Java', cpp:'C++', hpp:'C++', cc:'C++',
  sh:'Shell', bash:'Shell', c:'C', go:'Go', rs:'Rust', rb:'Ruby', php:'PHP',
  vue:'Vue', svelte:'Svelte', kt:'Kotlin', cs:'C#', swift:'Swift', dart:'Dart'
}
const localDate = time => new Date(Date.parse(time) + 330 * 60000)
const dayKey = time => localDate(time).toISOString().slice(0,10)

export function summarize(repos, time = new Date().toISOString()) {
  const dates = new Map()
  const bytes = {}
  let stars = 0
  for (const repo of repos) {
    stars += repo.stars
    for (const [sha, date] of repo.dates) dates.set(sha, date)
    // Keep the README generator itself out of the project language chart.
    if (repo.name === owner) continue
    for (const {path, size} of repo.files) {
      if (/(^|\/)(node_modules|dist|vendor|build|\.venv)\/|\.min\.(css|js)$/i.test(path)) continue
      const lang = extensions[path.split('.').at(-1).toLowerCase()]
      if (typeof lang === 'string' && size > 0) bytes[lang] = (bytes[lang] || 0) + size
    }
  }
  const hours = Array(24).fill(0)
  const days = Array(7).fill(0)
  const daily = {}
  for (const date of dates.values()) {
    const local = localDate(date)
    hours[local.getUTCHours()]++
    days[local.getUTCDay()]++
    const key = dayKey(date)
    daily[key] = (daily[key] || 0) + 1
  }
  return { asOf: dayKey(time), repos: repos.length, stars, hours, days, daily, bytes }
}

async function get(path, emptyOK = false) {
  const headers = {Accept: 'application/vnd.github+json', 'User-Agent': 'micropicanto-profile'}
  // The profile workflow supplies its short-lived GitHub token for the API rate limit.
  if (process.env.PROFILE_API_TOKEN) headers.Authorization = 'Bearer ' + process.env.PROFILE_API_TOKEN
  const res = await fetch('https://api.github.com/' + path, {headers, signal: AbortSignal.timeout(30000)})
  if (res.status === 409 && emptyOK) {
    const error = await res.json()
    if (/repository is empty/i.test(error.message)) return []
  }
  if (!res.ok) throw Error('GitHub HTTP ' + res.status + ' on ' + path)
  return res.json()
}

async function pages(path, emptyOK = false) {
  const result = []
  for (let page = 1; ; page++) {
    const rows = await get(path + '&per_page=100&page=' + page, emptyOK)
    result.push(...rows)
    if (rows.length < 100) return result
  }
}

export async function refresh() {
  const repos = await pages('users/' + owner + '/repos?type=owner')
  const publicData = []
  for (const repo of repos) {
    if (repo.fork || repo.private || repo.owner.login.toLowerCase() !== owner) continue
    const base = 'repos/' + owner + '/' + encodeURIComponent(repo.name)
    const commits = await pages(base + '/commits?author=' + owner, true)
    const tree = repo.name === owner ? [] : await get(base + '/git/trees/' +
      encodeURIComponent(repo.default_branch) + '?recursive=1', true)
    if (tree.truncated) throw Error('Incomplete tree for ' + repo.name)
    publicData.push({
      name: repo.name, stars: repo.stargazers_count,
      dates: commits.map(c => [c.sha, c.commit.author.date]),
      files: (tree.tree || []).filter(f => f.type === 'blob')
    })
  }
  if (!publicData.length) throw Error('No public repositories found')
  return summarize(publicData)
}
