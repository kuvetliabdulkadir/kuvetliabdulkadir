import fs from 'node:fs'
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping existing data or using labeled samples.')
  process.exit(0)
}
const {username} = JSON.parse(fs.readFileSync('profile/config.json'))
const query = `query($login:String!, $cursor:String) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    repositories(first:100,after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER) {
      pageInfo { endCursor hasNextPage }
      nodes { name description pushedAt isFork primaryLanguage { name }
        stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}) {
        edges { size node { name color } }
      } }
    }
  }
}`
const owned = []
let cursor, user
do {
  const r = await fetch('https://api.github.com/graphql', {
    method:'POST', headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query, variables:{login:username,cursor}})
  })
  if (!r.ok) throw Error('GitHub HTTP '+r.status)
  const result = await r.json()
  if (result.errors) throw Error(result.errors.map(e=>e.message).join(', '))
  user = result.data.user
  owned.push(...user.repositories.nodes)
  const page = user.repositories.pageInfo
  cursor = page.hasNextPage ? page.endCursor : null
} while (cursor)
const repos = owned.filter(r=>!r.isFork)
const c = user.contributionsCollection
const languages = {}
for (const repo of repos) for (const {size,node} of repo.languages.edges) {
  languages[node.name] ??= {size:0,color:node.color}
  languages[node.name].size += size
}
const data = {
  username, followers:user.followers.totalCount,
  projects:owned.filter(r=>r.name.toLowerCase()!==username.toLowerCase())
    .map(({name,description,primaryLanguage,pushedAt})=>({
      name,description,language:primaryLanguage?.name,pushedAt
    })),
  stats:[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,
    repos.reduce((n,r)=>n+r.stargazerCount,0),repos.length],
  languages,
  days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))
}
fs.mkdirSync('profile/data',{recursive:true})
fs.writeFileSync('profile/data/github.json',JSON.stringify(data))
