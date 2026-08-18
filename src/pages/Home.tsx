import { useState, useMemo } from 'react'
import { fetchSubredditVibe, formatNumber, timeAgo, type VibeResult, type RedditPost } from '@/lib/reddit'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Flame, MessageSquare, ArrowBigUp, TrendingUp, TrendingDown, Minus,
  Search, ExternalLink, Loader2, AlertCircle, Sparkles,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts'

const PRESETS = ['programming', 'worldnews', 'funny', 'aww', 'technology', 'gaming', 'science', 'movies', 'sports', 'cats']

type Filter = 'all' | 'positive' | 'neutral' | 'negative'

const LABEL_STYLES: Record<string, string> = {
  positive: 'bg-green-500/15 text-green-400 border-green-500/30',
  neutral: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  negative: 'bg-red-500/15 text-red-400 border-red-500/30',
}

export default function Home() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<VibeResult | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  async function analyze(sub?: string) {
    const target = sub ?? input
    if (!target.trim()) return
    setLoading(true)
    setError(null)
    setFilter('all')
    try {
      const data = await fetchSubredditVibe(target)
      setResult(data)
      setInput(data.subreddit)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const filteredPosts = useMemo(() => {
    if (!result) return []
    if (filter === 'all') return result.posts
    return result.posts.filter((p) => p.label === filter)
  }, [result, filter])

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      {/* subtle gradient backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,69,0,0.12),transparent_55%)]" />

      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        {/* Header */}
        <header className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-sm text-orange-300">
            <Flame className="h-4 w-4" /> Live from the Reddit API
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            The Subreddit <span className="bg-gradient-to-r from-orange-400 to-rose-400 bg-clip-text text-transparent">Vibe Check</span>
          </h1>
          <p className="mt-3 text-slate-400">
            Pulls the top 50 hot posts of any subreddit and runs client-side sentiment analysis on the titles.
          </p>
        </header>

        {/* Search */}
        <Card className="border-slate-800 bg-slate-900/70 backdrop-blur">
          <CardContent className="pt-6">
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => { e.preventDefault(); analyze() }}
            >
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">r/</span>
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="subreddit name…"
                  className="border-slate-700 bg-slate-950/60 pl-8 text-slate-100 placeholder:text-slate-500"
                />
              </div>
              <Button
                type="submit"
                disabled={loading || !input.trim()}
                className="bg-orange-600 font-semibold hover:bg-orange-500"
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                {loading ? 'Analyzing…' : 'Check the Vibe'}
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => analyze(p)}
                  disabled={loading}
                  className="rounded-full border border-slate-700 bg-slate-800/60 px-3 py-1 text-xs text-slate-300 transition hover:border-orange-500/50 hover:text-orange-300 disabled:opacity-50"
                >
                  r/{p}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert className="mt-6 border-red-500/40 bg-red-500/10 text-red-300">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl bg-slate-800/60" />)}
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div className="mt-8 space-y-6">
            <VibeSummary result={result} />
            <Charts result={result} />

            {/* Post list */}
            <Card className="border-slate-800 bg-slate-900/70">
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-orange-400" />
                      Post-by-post sentiment
                    </CardTitle>
                    <CardDescription>
                      {filteredPosts.length} of {result.posts.length} posts from r/{result.subreddit}
                    </CardDescription>
                  </div>
                  <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
                    <TabsList className="bg-slate-800/80">
                      <TabsTrigger value="all">All ({result.posts.length})</TabsTrigger>
                      <TabsTrigger value="positive">+{result.positiveCount}</TabsTrigger>
                      <TabsTrigger value="neutral">={result.neutralCount}</TabsTrigger>
                      <TabsTrigger value="negative">−{result.negativeCount}</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {filteredPosts.map((p) => <PostRow key={p.id} post={p} />)}
                {filteredPosts.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">No {filter} posts found.</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <footer className="mt-14 text-center text-xs text-slate-600">
          Sentiment computed 100% in your browser with the <code className="text-slate-500">sentiment</code> npm library ·
          Data from reddit.com/r/&#123;sub&#125;/hot.json · Not affiliated with Reddit
        </footer>
      </div>
    </div>
  )
}

/* ---------- Vibe summary cards ---------- */

function VibeSummary({ result }: { result: VibeResult }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Overall vibe */}
      <Card className="border-slate-800 bg-slate-900/70 sm:col-span-2">
        <CardContent className="flex items-center gap-5 pt-6">
          <div
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl"
            style={{ backgroundColor: result.vibeColor + '22', boxShadow: `0 0 40px ${result.vibeColor}33` }}
          >
            {result.vibeEmoji}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-slate-400">Overall vibe of r/{result.subreddit}</p>
            <p className="text-3xl font-extrabold" style={{ color: result.vibeColor }}>{result.vibeLabel}</p>
            <p className="mt-1 text-sm text-slate-500">
              Vibe score {result.vibeScore}/100 · avg sentiment {result.avgComparative.toFixed(3)}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${result.vibeScore}%`, backgroundColor: result.vibeColor }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <StatCard
        title="Sentiment split"
        icon={<TrendingUp className="h-4 w-4 text-green-400" />}
        big={`${result.positiveCount} / ${result.neutralCount} / ${result.negativeCount}`}
        sub="positive / neutral / negative titles"
      />
      <StatCard
        title="Engagement"
        icon={<ArrowBigUp className="h-4 w-4 text-orange-400" />}
        big={formatNumber(result.totalUpvotes)}
        sub={`${formatNumber(result.totalComments)} comments across 50 posts`}
      />
    </div>
  )
}

function StatCard({ title, icon, big, sub }: { title: string; icon: React.ReactNode; big: string; sub: string }) {
  return (
    <Card className="border-slate-800 bg-slate-900/70">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-sm text-slate-400">{icon}{title}</div>
        <p className="mt-2 text-3xl font-bold">{big}</p>
        <p className="mt-1 text-xs text-slate-500">{sub}</p>
      </CardContent>
    </Card>
  )
}

/* ---------- Charts ---------- */

function Charts({ result }: { result: VibeResult }) {
  const pieData = [
    { name: 'Positive', value: result.positiveCount, color: '#22c55e' },
    { name: 'Neutral', value: result.neutralCount, color: '#facc15' },
    { name: 'Negative', value: result.negativeCount, color: '#ef4444' },
  ]

  // histogram of comparative scores bucketed
  const buckets = useMemo(() => {
    const edges = [-1, -0.5, -0.2, -0.05, 0.05, 0.2, 0.5, 1.01]
    const labels = ['≤ −0.5', '−0.5…−0.2', '−0.2…−0.05', '−0.05…0.05', '0.05…0.2', '0.2…0.5', '> 0.5']
    const counts = labels.map((label) => ({ label, count: 0 }))
    result.posts.forEach((p) => {
      for (let i = 0; i < edges.length - 1; i++) {
        if (p.comparative > edges[i] && p.comparative <= edges[i + 1]) { counts[i].count++; break }
      }
    })
    return counts
  }, [result])

  const tooltipStyle = { backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0' }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader>
          <CardTitle className="text-base">Sentiment distribution</CardTitle>
          <CardDescription>Share of the 50 hot posts by sentiment class</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} strokeWidth={0}>
                {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader>
          <CardTitle className="text-base">Score histogram</CardTitle>
          <CardDescription>Normalized sentiment score (comparative) buckets</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={buckets} margin={{ left: -18, right: 8 }}>
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {buckets.map((_, i) => (
                  <Cell key={i} fill={i < 3 ? '#ef4444' : i === 3 ? '#facc15' : '#22c55e'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Post row ---------- */

function PostRow({ post }: { post: RedditPost }) {
  const Icon = post.label === 'positive' ? TrendingUp : post.label === 'negative' ? TrendingDown : Minus
  return (
    <a
      href={post.permalink}
      target="_blank"
      rel="noreferrer"
      className="group flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3 transition hover:border-slate-600 hover:bg-slate-900/80"
    >
      <div className={`mt-0.5 rounded-md border p-1.5 ${LABEL_STYLES[post.label]}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-slate-200 group-hover:text-white">{post.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>u/{post.author}</span>
          <span className="flex items-center gap-1"><ArrowBigUp className="h-3.5 w-3.5" />{formatNumber(post.score)}</span>
          <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" />{formatNumber(post.numComments)}</span>
          <span>{timeAgo(post.createdUtc)}</span>
          {post.positiveWords.length > 0 && (
            <span className="text-green-500/80">+ {post.positiveWords.slice(0, 3).join(', ')}</span>
          )}
          {post.negativeWords.length > 0 && (
            <span className="text-red-500/80">− {post.negativeWords.slice(0, 3).join(', ')}</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge variant="outline" className={LABEL_STYLES[post.label]}>{post.label}</Badge>
        <span className="text-xs tabular-nums text-slate-500">{post.comparative.toFixed(2)}</span>
        <ExternalLink className="h-3.5 w-3.5 text-slate-600 group-hover:text-slate-400" />
      </div>
    </a>
  )
}
