// COMPUTE INDUSTRY AVERAGES FOR GCI

// SAFE ACCESS
function getFollowers(a) {
  if (typeof a.followers === "number") return a.followers;
  if (a.followers && typeof a.followers.total === "number") return a.followers.total;
  return 0;
}

function getPopularity(a) {
  return typeof a.popularity === "number" ? a.popularity : 0;
}

// WEIGHT 
function computeWeight(a) {
  const pop = getPopularity(a);
  const fol = getFollowers(a);
  return (pop ** 3.3) * (fol ** 0.55);
}

// LOAD SAMPLE DATA
async function loadSampleData() {
  const res = await fetch("data/sample_data.json");
  if (!res.ok) throw new Error("Failed to load sample_data.json");
  return res.json();
}

// COMPUTE WEIGHTED SPLITS FOR ONE GENRE
function computeGenreWeightedPercents(artists) {
  const arr = artists
    .map(a => ({ ...a, __w: computeWeight(a) }))
    .filter(a => Number.isFinite(a.__w));

  const sorted = arr.sort((a, b) => b.__w - a.__w);

  const N = sorted.length;
  const topCut = Math.ceil(N * 0.10);
  const midCut = Math.ceil(N * 0.40);

  const top10 = sorted.slice(0, topCut);
  const mid30 = sorted.slice(topCut, midCut);
  const bottom60 = sorted.slice(midCut);

  const total = sorted.reduce((s, a) => s + a.__w, 0);

  return {
    top: top10.reduce((s, a) => s + a.__w, 0) / total,
    mid: mid30.reduce((s, a) => s + a.__w, 0) / total,
    bottom: bottom60.reduce((s, a) => s + a.__w, 0) / total,
    count: N
  };
}

// COMPUTE INDUSTRY AVERAGE (AVERAGE OF GENRES)
function computeIndustryAverages(data) {
  const genres = data.genres || [];

  const topValues = [];
  const midValues = [];
  const bottomValues = [];

  console.log("\n=============== PER GENRE BREAKDOWN ===============\n");

  genres.forEach(g => {
    if (!g.all_artists || g.all_artists.length === 0) return;

    const pct = computeGenreWeightedPercents(g.all_artists);

    console.log(`Genre: ${g.genre} (N = ${pct.count})`);
    console.log(`  Top 10%:    ${(pct.top * 100).toFixed(2)}%`);
    console.log(`  Mid 30%:    ${(pct.mid * 100).toFixed(2)}%`);
    console.log(`  Bottom 60%: ${(pct.bottom * 100).toFixed(2)}%`);
    console.log("--------------------------------------------------");

    topValues.push(pct.top);
    midValues.push(pct.mid);
    bottomValues.push(pct.bottom);
  });

  const avgTop = topValues.reduce((a, b) => a + b) / topValues.length;
  const avgMid = midValues.reduce((a, b) => a + b) / midValues.length;
  const avgBottom = bottomValues.reduce((a, b) => a + b) / bottomValues.length;

  console.log("\n=============== INDUSTRY AVERAGES ===============");
  console.log(`Top avg:    ${(avgTop * 100).toFixed(2)}%`);
  console.log(`Mid avg:    ${(avgMid * 100).toFixed(2)}%`);
  console.log(`Bottom avg: ${(avgBottom * 100).toFixed(2)}%`);
  console.log("===============================================\n");

  return {
    top: avgTop,
    mid: avgMid,
    bottom: avgBottom
  };
}

// MAIN RUNNER
async function computeIndustryAveragesFromFile() {
  try {
    const data = await loadSampleData();
    const avg = computeIndustryAverages(data);

    console.log("===== STORED INDUSTRY AVERAGES =====");
    console.log(avg);

    window.industryAverages = avg;
    return avg;
  } catch (err) {
    console.error(err);
  }
}

computeIndustryAveragesFromFile();
