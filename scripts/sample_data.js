// SPOTIFY AUTH
const CLIENT_ID = "a0a2e887c2b64be8981132689ae3d959";
const CLIENT_SECRET = "cbce5b8bb4fb47b0a21a217875069da2";
let token = null;

async function getAccessToken() {
  const creds = btoa(`${CLIENT_ID}:${CLIENT_SECRET}`);
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${creds}`,
    },
    body: "grant_type=client_credentials",
  });

  const data = await res.json();
  token = data.access_token;
  console.log("Refreshed Spotify token");
}

async function fetchSpotify(endpoint) {
  const res = await fetch(`https://api.spotify.com/v1/${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const txt = await res.text();
    console.error("Spotify API error:", res.status, txt);
    throw new Error("Spotify API request failed");
  }
  return res.json();
}

// GENRE UTILITIES
function normalizeGenres(a) {
  return (a.genres || []).map(g => g.toLowerCase().trim());
}

function hasExactGenre(a, g) {
  return normalizeGenres(a).includes(g);
}

// MIN FOLLOWERS
function hasEnoughFollowers(a) {
  return a.followers?.total >= 500000;
}

// RESULT PROCESSOR 
async function processGenreResults(label, artists, results) {
  const seen = new Set();

  const unique = artists.filter(a => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  const sorted = unique.sort(
    (a, b) =>
      b.followers.total - a.followers.total ||
      b.popularity - a.popularity
  );

  const top = sorted.slice(0, 10).map((a, i) => ({
    rank: i + 1,
    id: a.id,
    name: a.name,
    followers: a.followers.total,
    popularity: a.popularity,
    genres: a.genres,
    image: a.images?.[0]?.url || null
  }));

  const all = sorted.slice(0, 100).map(a => ({
    id: a.id,
    name: a.name,
    followers: a.followers.total,
    popularity: a.popularity,
    genres: a.genres,
    image: a.images?.[0]?.url || null
  }));

  results.push({
    genre: label,
    top_artists: top,
    all_artists: all,
    image: top[0]?.image || null
  });

  await new Promise(r => setTimeout(r, 350));
}

// MAJORITY EXPANSION COLLECTOR
async function collectPopularArtists() {

  // ALL GENRES INCLUDED
  const genres = [
    { label: "Pop", query: '"pop"' },
    { label: "Rock", query: '"rock"' },
    { label: "Hip Hop / Rap", query: '"rap"' },
    { label: "R&B", query: '"r&b" OR "soul"' },
    { label: "Metal", query: '"metal"' },
    { label: "EDM", query: '"edm"' },
    { label: "Country", query: '"country"' },
    { label: "Latin", query: '"latin"' },
    { label: "K-Pop", query: '"k-pop"' },
    { label: "Jazz", query: '"jazz"' }
  ];

  const results = [];

  for (const { label, query } of genres) {
    console.log(`\n====== FETCHING ${label} ======`);

    // ROOT AUTOMATICALLY SET FROM QUERY (NO MORE MANUAL ROOTS)
    // We extract the first quoted word inside the query
    const root = query.replace(/.*?"([^"]+)".*/, "$1").toLowerCase();

    console.log("Root genre:", root);

    // PHASE 1 — strict seeds
    let allRaw = [];
    for (let offset = 0; offset < 1000; offset += 50) {
      try {
        const res = await fetchSpotify(
          `search?q=${encodeURIComponent(query)}&type=artist&limit=50&offset=${offset}`
        );
        allRaw.push(...(res.artists?.items || []));
      } catch {}
      await new Promise(r => setTimeout(r, 300));
    }

    let seeds = allRaw.filter(
      a => hasExactGenre(a, root) && hasEnoughFollowers(a)
    );

    console.log(`Strict seeds:`, seeds.length);

    if (seeds.length === 0) {
      results.push({ genre: label, top_artists: [], all_artists: [], image: null });
      continue;
    }

    let expanded = [...seeds];
    const usedQueries = new Set();
    usedQueries.add(root);

    // PHASE 2 — iterative expansion
    while (expanded.length < 50) {
      const freq = {};
      expanded.forEach(a =>
        normalizeGenres(a).forEach(g => {
          if (g !== root && !usedQueries.has(g)) {
            freq[g] = (freq[g] || 0) + 1;
          }
        })
      );

      const sortedSubs = Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .map(e => e[0]);

      if (sortedSubs.length === 0) break;

      // POP-ONLY SUBGENRE FILTER
      let nextSub;
      if (label === "Pop") {
        nextSub = sortedSubs.find(s => !s.includes("rap") && !s.includes("core") && !s.includes("punk"));
      } else {
        nextSub = sortedSubs[0];
      }

      if (!nextSub) {
        console.log("No valid (non-rap) subgenre remains for POP. Stopping expansion.");
        break;
      }

      console.log(`Approved subgenre → ${nextSub}`);
      usedQueries.add(nextSub);

      try {
        const q = `"${nextSub}"`;
        const res = await fetchSpotify(
          `search?q=${encodeURIComponent(q)}&type=artist&limit=50`
        );

        const items = res.artists?.items || [];
        const valid = items.filter(
          a => hasExactGenre(a, nextSub) && hasEnoughFollowers(a)
        );

        expanded.push(...valid);
      } catch {
        console.warn("Failed subgenre:", nextSub);
      }

      await new Promise(r => setTimeout(r, 300));
    }



    // FINAL PASS
    const byId = {};
    expanded.forEach(a => {
      if (!byId[a.id]) byId[a.id] = a;
    });

    const finalList = Object.values(byId)
      .filter(hasEnoughFollowers)
      .slice(0, 50);

    console.log(`Final expanded count:`, finalList.length);

    await processGenreResults(label, finalList, results);
  }

  return results;
}

// POPULARITY TREND + FORMATTER + MAIN RUNNER
async function computePopularityTrendForGenre(genreLabel, artists) {
  const trends = [];
  const pool = new Set();

  artists.forEach(a =>
    normalizeGenres(a).forEach(g => {
      if (!g.includes(genreLabel.toLowerCase())) pool.add(g);
    })
  );

  const subs = Array.from(pool).slice(0, 5);

  for (let year = 2010; year <= 2025; year++) {
    let tracks = [];
    try {
      const q = `"${genreLabel}" year:${year}`;
      const res = await fetchSpotify(
        `search?q=${encodeURIComponent(q)}&type=track&limit=50`
      );
      tracks.push(...(res.tracks?.items || []));
    } catch {}
    await new Promise(r => setTimeout(r, 400));

    if (tracks.length === 0) {
      for (const s of subs) {
        try {
          const q = `"${s}" year:${year}`;
          const res = await fetchSpotify(
            `search?q=${encodeURIComponent(q)}&type=track&limit=50`
          );
          tracks.push(...(res.tracks?.items || []));
        } catch {}
        await new Promise(r => setTimeout(r, 400));
      }
    }

    const avg = tracks.length
      ? tracks.reduce((sum, t) => sum + (t.popularity || 0), 0) / tracks.length
      : 0;

    trends.push({ year, avg_popularity: +avg.toFixed(2) });
  }

  return trends;
}

async function formatAndLogResults(results) {
  const final = [];

  for (const r of results) {
    const trend = await computePopularityTrendForGenre(
      r.genre,
      r.all_artists
    );

    final.push({
      genre: r.genre,
      popularity_trend: trend,
      top_artists: r.top_artists,
      all_artists: r.all_artists,
      image: r.image
    });
  }

  console.log(JSON.stringify({ genres: final }, null, 2));
  return { genres: final };
}

// MAIN
async function showSampleData() {
  if (!token) await getAccessToken();

  const raw = await collectPopularArtists();
  const formatted = await formatAndLogResults(raw);

  if (typeof drawBubbleMap === "function") drawBubbleMap(formatted);
  if (typeof drawGenreTrends === "function") drawGenreTrends(formatted);
}

showSampleData();
