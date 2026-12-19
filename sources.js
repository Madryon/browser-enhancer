/* Direct public website sources (Google News RSS + publisher RSS/Atom feeds) — zero API keys */
window.MYTAB_SOURCES = {
  searchEngines: {
    Brave:      { url: 'https://search.brave.com/search?q=', c: '#f97316', badge: 'B', label: 'Brave Search' },
    Google:     { url: 'https://www.google.com/search?q=', c: '#2563eb', badge: 'G', label: 'Google' },
    'G News':   { url: 'https://news.google.com/search?q=', c: '#c0266d', badge: 'N', label: 'Google News' },
    DuckDuckGo: { url: 'https://duckduckgo.com/?q=', c: '#e05a2b', badge: 'D', label: 'DuckDuckGo' },
    ChatGPT:    { url: 'https://chatgpt.com/?q=', c: '#10a37f', badge: 'C', label: 'ChatGPT' },
    Claude:     { url: 'https://claude.ai/new?q=', c: '#d97757', badge: 'A', label: 'Claude' },
    Perplexity: { url: 'https://www.perplexity.ai/search?q=', c: '#0e7490', badge: 'P', label: 'Perplexity' },
    DeepSeek:   { url: 'https://chat.deepseek.com/', c: '#4d6bfe', badge: 'S', label: 'DeepSeek', copy: true },
    Gemini:     { url: 'https://gemini.google.com/app', c: '#6366f1', badge: '✦', label: 'Gemini', copy: true },
    YouTube:    { url: 'https://www.youtube.com/results?search_query=', c: '#dc2626', badge: 'Y', label: 'YouTube' }
  },

  aiLaunchers: [
    { name: 'ChatGPT',    url: 'https://chatgpt.com/?q=', c: '#10a37f', copy: false },
    { name: 'Claude',     url: 'https://claude.ai/new?q=', c: '#d97757', copy: false },
    { name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=', c: '#0e7490', copy: false },
    { name: 'Gemini',     url: 'https://gemini.google.com/app', c: '#6366f1', copy: true },
    { name: 'DeepSeek',   url: 'https://chat.deepseek.com/', c: '#4d6bfe', copy: true }
  ],

  worldClocks: [
    { code: 'DEL', label: 'Delhi',    tz: 'Asia/Kolkata' },
    { code: 'LDN', label: 'London',   tz: 'Europe/London' },
    { code: 'NYC', label: 'New York', tz: 'America/New_York' },
    { code: 'TYO', label: 'Tokyo',    tz: 'Asia/Tokyo' },
    { code: 'DXB', label: 'Dubai',    tz: 'Asia/Dubai' }
  ],

  liveScores: {
    name: 'ESPNcricinfo',
    short: 'CRIC',
    url: 'https://static.cricinfo.com/rss/livescores.xml',
    site: 'https://www.espncricinfo.com/live-cricket-score',
    color: '#0369a1'
  },

  newsCategories: {
    google: {
      label: 'Google News',
      title: 'Google News',
      site: 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en',
      feeds: [
        { name: 'Google News', short: 'GN',  url: 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en', color: '#c0266d', isGoogleNews: true },
        { name: 'BBC News',    short: 'BBC', url: 'https://feeds.bbci.co.uk/news/rss.xml', site: 'https://www.bbc.com/news', color: '#b91c1c' },
        { name: 'The Hindu',   short: 'TH',  url: 'https://www.thehindu.com/news/national/feeder/default.rss', site: 'https://www.thehindu.com/', color: '#0f4c81' }
      ]
    },
    india: {
      label: 'India',
      title: 'India Dispatch',
      site: 'https://news.google.com/topics/CAAqIQgKIhtDQkFTRGdvSUwyMHZNRE55YXpBU0FtVnVLQUFQAQ?hl=en-IN&gl=IN&ceid=IN:en',
      feeds: [
        { name: 'Google News India', short: 'GNI', url: 'https://news.google.com/rss/search?q=India+breaking+news&hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en', color: '#c0266d', isGoogleNews: true },
        { name: 'The Hindu',         short: 'TH',  url: 'https://www.thehindu.com/news/national/feeder/default.rss', site: 'https://www.thehindu.com/news/national/', color: '#0f4c81' },
        { name: 'Indian Express',    short: 'IE',  url: 'https://indianexpress.com/feed/', site: 'https://indianexpress.com/', color: '#b45309' },
        { name: 'NDTV',              short: 'NDTV', url: 'https://feeds.feedburner.com/ndtvnews-top-stories', site: 'https://www.ndtv.com/', color: '#374151' }
      ]
    },
    world: {
      label: 'World',
      title: 'World Wire',
      site: 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en',
      feeds: [
        { name: 'Google News World', short: 'GNW', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/', color: '#c0266d', isGoogleNews: true },
        { name: 'BBC World',         short: 'BBC', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', site: 'https://www.bbc.com/news/world', color: '#b91c1c' },
        { name: 'Al Jazeera',        short: 'AJ',  url: 'https://www.aljazeera.com/xml/rss/all.xml', site: 'https://www.aljazeera.com/', color: '#d97706' }
      ]
    },
    business: {
      label: 'Markets',
      title: 'Markets & Economy',
      site: 'https://news.google.com/',
      feeds: [
        { name: 'Google News Biz', short: 'GNB', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/', color: '#c0266d', isGoogleNews: true },
        { name: 'Livemint',        short: 'LM',  url: 'https://www.livemint.com/rss/markets', site: 'https://www.livemint.com/market', color: '#047857' },
        { name: 'BBC Business',    short: 'BBC', url: 'https://feeds.bbci.co.uk/news/business/rss.xml', site: 'https://www.bbc.com/news/business', color: '#b91c1c' }
      ]
    },
    tech: {
      label: 'Tech',
      title: 'Technology',
      site: 'https://news.google.com/',
      feeds: [
        { name: 'Google News Tech', short: 'GNT', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/', color: '#c0266d', isGoogleNews: true },
        { name: 'The Verge',        short: 'TV',  url: 'https://www.theverge.com/rss/index.xml', site: 'https://www.theverge.com/', color: '#7c3aed' },
        { name: 'Ars Technica',     short: 'ARS', url: 'https://feeds.arstechnica.com/arstechnica/index', site: 'https://arstechnica.com/', color: '#ea580c' },
        { name: 'BBC Tech',         short: 'BBC', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', site: 'https://www.bbc.com/news/technology', color: '#b91c1c' }
      ]
    }
  },

  hubModes: {
    sports: {
      label: 'Sports',
      title: 'Sports Arena',
      showScores: true,
      subFilters: ['All', 'Cricket', 'Football', 'F1'],
      feeds: [
        { name: 'ESPNcricinfo',    short: 'CRIC', tag: 'Cricket',  url: 'https://www.cricinfo.com/rss/content/story/feeds/0.xml', site: 'https://www.espncricinfo.com/', color: '#0369a1' },
        { name: 'BBC Sport',       short: 'BBCS', tag: 'All',      url: 'https://feeds.bbci.co.uk/sport/rss.xml', site: 'https://www.bbc.com/sport', color: '#b45309' },
        { name: 'BBC Football',    short: 'FOOT', tag: 'Football', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', site: 'https://www.bbc.com/sport/football', color: '#059669' },
        { name: 'The Hindu Sport', short: 'THS',  tag: 'Cricket',  url: 'https://www.thehindu.com/sport/feeder/default.rss', site: 'https://www.thehindu.com/sport/', color: '#0f4c81' },
        { name: 'Formula 1',       short: 'F1',   tag: 'F1',       url: 'https://www.formula1.com/en/latest/all.xml', site: 'https://www.formula1.com/', color: '#dc2626' },
        { name: 'ESPN',            short: 'ESPN', tag: 'All',      url: 'https://www.espn.com/espn/rss/news', site: 'https://www.espn.com/', color: '#be123c' }
      ]
    },
    tech: {
      label: 'HN & Dev',
      title: 'Developer Pulse',
      showScores: false,
      feeds: [
        { name: 'Hacker News',  short: 'HN',  url: 'https://hnrss.org/frontpage', site: 'https://news.ycombinator.com/', color: '#ea580c' },
        { name: 'The Verge',    short: 'TV',  url: 'https://www.theverge.com/rss/index.xml', site: 'https://www.theverge.com/', color: '#7c3aed' },
        { name: 'Ars Technica', short: 'ARS', url: 'https://feeds.arstechnica.com/arstechnica/index', site: 'https://arstechnica.com/', color: '#b45309' }
      ]
    },
    science: {
      label: 'Science',
      title: 'Science & Space',
      showScores: false,
      feeds: [
        { name: 'NASA',                short: 'NASA', url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss', site: 'https://www.nasa.gov/', color: '#1d4ed8' },
        { name: 'ScienceDaily',        short: 'SD',   url: 'https://www.sciencedaily.com/rss/top/science.xml', site: 'https://www.sciencedaily.com/', color: '#0f766e' },
        { name: 'BBC Science',         short: 'BBC',  url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', site: 'https://www.bbc.com/news/science_and_environment', color: '#0284c7' }
      ]
    },
    culture: {
      label: 'Culture',
      title: 'Culture & Cinema',
      showScores: false,
      feeds: [
        { name: 'Google News Ent', short: 'GNE', url: 'https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-IN&gl=IN&ceid=IN:en', site: 'https://news.google.com/', color: '#c0266d', isGoogleNews: true },
        { name: 'BBC Arts',        short: 'BBC', url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', site: 'https://www.bbc.com/news/entertainment_and_arts', color: '#9d174d' },
        { name: 'Motorsport F1',   short: 'MS',  url: 'https://www.motorsport.com/rss/f1/news/', site: 'https://www.motorsport.com/f1/', color: '#dc2626' }
      ]
    },
    saved: {
      label: 'Saved',
      title: 'Reading Shelf',
      showScores: false,
      feeds: []
    }
  },

  defaultLinks: [
    'https://news.google.com',
    'https://www.youtube.com',
    'https://github.com',
    'https://mail.google.com',
    'https://www.linkedin.com',
    'https://www.hackerrank.com',
    'https://www.espncricinfo.com'
  ],

  dockOverrides: {
    'news.google.com':  { name: 'G News',     icon: 'https://www.google.com/favicon.ico' },
    'youtube.com':      { name: 'YouTube',    icon: 'https://www.youtube.com/favicon.ico' },
    'github.com':       { name: 'GitHub',     icon: 'https://github.com/favicon.ico' },
    'mail.google.com':  { name: 'Gmail',      icon: 'https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico' },
    'linkedin.com':     { name: 'LinkedIn',   icon: 'https://www.linkedin.com/favicon.ico' },
    'hackerrank.com':   { name: 'HackerRank', icon: 'https://www.hackerrank.com/favicon.ico' },
    'bbc.com':          { name: 'BBC',        icon: 'https://www.bbc.com/favicon.ico' },
    'espncricinfo.com': { name: 'Cricinfo',   icon: 'https://www.espncricinfo.com/favicon.ico' }
  }
};
