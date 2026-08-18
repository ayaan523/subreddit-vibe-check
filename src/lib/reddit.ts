import Sentiment from 'sentiment'

const sentiment = new Sentiment()

export interface RedditPost {
  id: string
  title: string
  author: string
  score: number
  numComments: number
  permalink: string
  createdUtc: number
  sentimentScore: number
  comparative: number
  positiveWords: string[]
  negativeWords: string[]
  label: 'positive' | 'negative' | 'neutral'
}

export interface VibeResult {
  subreddit: string
  posts: RedditPost[]
  avgComparative: number
  vibeScore: number // 0–100
  vibeLabel: string
  vibeEmoji: string
  vibeColor: string
  positiveCount: number
  neutralCount: number
  negativeCount: number
  totalComments: number
  totalUpvotes: number
}

export function classify(comparative: number): 'positive' | 'negative' | 'neutral' {
  if (comparative > 0.05) return 'positive'
  if (comparative < -0.05) return 'negative'
  return 'neutral'
}

export function vibeFromAvg(avg: number): { label: string; emoji: string; color: string } {
  if (avg >= 0.5) return { label: 'Euphoric', emoji: '🤩', color: '#22c55e' }
  if (avg >= 0.2) return { label: 'Positive', emoji: '😄', color: '#4ade80' }
  if (avg >= 0.05) return { label: 'Mildly Positive', emoji: '🙂', color: '#a3e635' }
  if (avg > -0.05) return { label: 'Neutral', emoji: '😐', color: '#facc15' }
  if (avg > -0.2) return { label: 'Mildly Negative', emoji: '😕', color: '#fb923c' }
  if (avg > -0.5) return { label: 'Negative', emoji: '😠', color: '#f87171' }
  return { label: 'Fuming', emoji: '🤬', color: '#ef4444' }
}

export async function fetchSubredditVibe(subreddit: string): Promise<VibeResult> {
  const clean = subreddit.trim().replace(/^r\//i, '').replace(/\/$/, '')
  if (!clean) throw new Error('Please enter a subreddit name.')

  const url = `https://www.reddit.com/r/${encodeURIComponent(clean)}/hot.json?limit=50`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })

  if (res.status === 404) throw new Error(`r/${clean} doesn't exist. Check the spelling and try again.`)
  if (res.status === 403) throw new Error(`r/${clean} is private or banned — can't read its posts.`)
  if (res.status === 429) throw new Error('Reddit rate-limited us. Wait a few seconds and try again.')
  if (!res.ok) throw new Error(`Reddit returned an error (HTTP ${res.status}).`)

  const json = await res.json()
  const children = json?.data?.children ?? []
  if (children.length === 0) throw new Error(`r/${clean} has no hot posts right now.`)

  const posts: RedditPost[] = children.map((c: any) => {
    const d = c.data
    const result = sentiment.analyze(d.title ?? '')
    return {
      id: d.id,
      title: d.title,
      author: d.author,
      score: d.score,
      numComments: d.num_comments,
      permalink: `https://www.reddit.com${d.permalink}`,
      createdUtc: d.created_utc,
      sentimentScore: result.score,
      comparative: result.comparative,
      positiveWords: result.positive,
      negativeWords: result.negative,
      label: classify(result.comparative),
    }
  })

  const avgComparative = posts.reduce((s, p) => s + p.comparative, 0) / posts.length
  const vibe = vibeFromAvg(avgComparative)
  // map avg comparative (-1..1-ish) to 0..100
  const vibeScore = Math.round(Math.min(100, Math.max(0, (avgComparative + 0.6) * 62.5)))

  return {
    subreddit: clean,
    posts,
    avgComparative,
    vibeScore,
    vibeLabel: vibe.label,
    vibeEmoji: vibe.emoji,
    vibeColor: vibe.color,
    positiveCount: posts.filter((p) => p.label === 'positive').length,
    neutralCount: posts.filter((p) => p.label === 'neutral').length,
    negativeCount: posts.filter((p) => p.label === 'negative').length,
    totalComments: posts.reduce((s, p) => s + p.numComments, 0),
    totalUpvotes: posts.reduce((s, p) => s + p.score, 0),
  }
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'k'
  return String(n)
}

export function timeAgo(utc: number): string {
  const diff = Date.now() / 1000 - utc
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}
