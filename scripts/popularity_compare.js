// COMPARISON HELPER FOR POPULARITY CURVE

// LOAD SAMPLE DATA 
async function loadPopularityCompareData() {
  const res = await fetch("data/sample_data.json");
  if (!res.ok) throw new Error("Failed to load sample_data.json");
  return res.json();
}

// EXTRACT GENRE LIST
function extractAllGenres(data) {
  if (!data || !Array.isArray(data.genres)) return [];

  // Simple clean list
  return data.genres.map(g => ({
    genre: g.genre,
    popularity_trend: g.popularity_trend,
    top_artists: g.top_artists,
    all_artists: g.all_artists
  }));
}


// MAIN RUNNER 
async function loadAllGenresForComparison() {
  try {
    const data = await loadPopularityCompareData();
    const list = extractAllGenres(data);

    console.log("===== FULL GENRE LIST LOADED FOR POPULARITY COMPARISON =====");
    console.log(list);

    // Make globally available
    window.popularityGenreList = list;

    return list;
  } catch (err) {
    console.error(err);
  }
}

// Auto-run on page load
loadAllGenresForComparison();
