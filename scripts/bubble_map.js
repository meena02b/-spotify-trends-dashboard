//  BUBBLE MAP 
function drawBubbleMap(sampleData) {
  const width = 1000;
  const height = 900;

  const svg = d3.select("#bubbleMap")
    .attr("width", width)
    .attr("height", height);

  svg.selectAll("*").remove();

  const genreCounts = sampleData.genres.map(g => ({
    genre: g.genre,
    count: g.top_artists.length,
    image: g.image || null
  }));

  const baseRadius = 100;
  const centerX = width / 2;
  const centerY = height / 2 - 20;
  const total = genreCounts.length;

  //  YIN–YANG 3–4–3 LAYOUT FOR BUBBLE MAP

  // Pre-calculated row Y levels
  const row1Y = centerY - 230;  // top row (L1–L3)
  const row2Y = centerY;        // middle row (R1–R4)
  const row3Y = centerY + 230;  // bottom row (L4–L5–R5)

  // Horizontal spacing
  const spacing = 250;

  // Define exact XY positions for 10 bubbles:
  const positions = [
    //  Row 1 (LEFT cluster: 3 bubbles) 
    { x: centerX - spacing,     y: row1Y },   // L1
    { x: centerX,               y: row1Y },   // L2
    { x: centerX + spacing,     y: row1Y },   // L3

    // Row 2 (RIGHT cluster: 4 bubbles)
    { x: centerX - spacing * 1.5, y: row2Y }, // R1
    { x: centerX - spacing * 0.5, y: row2Y }, // R2
    { x: centerX + spacing * 0.5, y: row2Y }, // R3
    { x: centerX + spacing * 1.5, y: row2Y }, // R4

    //  Row 3 (LEFT + RIGHT mixed cluster) 
    { x: centerX - spacing, y: row3Y }, // L4
    { x: centerX,                 y: row3Y }, // L5
    { x: centerX + spacing, y: row3Y }  // R5
  ];

  // Assign coordinates for genres
  for (let i = 0; i < total && i < 10; i++) {
    genreCounts[i].x = positions[i].x;
    genreCounts[i].y = positions[i].y;
  }

  //  PATTERNS 
  const defs = svg.append("defs");

  genreCounts.forEach((d, i) => {
    if (!d.image) return;

    const gray = defs.append("pattern")
      .attr("id", `pattern-gray-${i}`)
      .attr("patternUnits", "objectBoundingBox")
      .attr("width", 1)
      .attr("height", 1);

    gray.append("image")
      .attr("href", d.image)
      .attr("preserveAspectRatio", "xMidYMid slice")
      .attr("width", baseRadius * 2)
      .attr("height", baseRadius * 2)
      .style("filter", "grayscale(100%)");

    const color = defs.append("pattern")
      .attr("id", `pattern-color-${i}`)
      .attr("patternUnits", "objectBoundingBox")
      .attr("width", 1)
      .attr("height", 1);

    color.append("image")
      .attr("href", d.image)
      .attr("preserveAspectRatio", "xMidYMid slice")
      .attr("width", baseRadius * 2)
      .attr("height", baseRadius * 2);
  });

  //  BUBBLES 
  const bubbles = svg.selectAll("circle")
    .data(genreCounts)
    .enter()
    .append("circle")
    .attr("cx", d => d.x)
    .attr("cy", d => d.y)
    .attr("r", baseRadius)
    .attr("fill", (d, i) => d.image ? `url(#pattern-gray-${i})` : "#444")
    .attr("stroke", "#1DB954")
    .attr("stroke-width", 3)
    .style("cursor", "pointer")
    .style("transform-origin", d => `${d.x}px ${d.y}px`)
    .on("mouseover", function (event, d) {
      const idx = genreCounts.indexOf(d);
      d3.select(this)
        .attr("fill", d.image ? `url(#pattern-color-${idx})` : "#666")
        .attr("stroke", "#fff")
        .attr("stroke-width", 4)
        .style("transform", "scale(1.12)");
    })
    .on("mouseout", function (event, d) {
      const idx = genreCounts.indexOf(d);
      d3.select(this)
        .attr("fill", d.image ? `url(#pattern-gray-${idx})` : "#444")
        .attr("stroke", "#1DB954")
        .attr("stroke-width", 3)
        .style("transform", "scale(1.0)");
    })
    .on("click", (event, d) =>
      handleGenreClick(event, d, genreCounts, sampleData, bubbles)
    );

  //  LABELS 
  svg.selectAll(".bubble-label")
    .data(genreCounts)
    .enter()
    .append("text")
    .attr("x", d => d.x)
    .attr("y", d => d.y + 5)
    .text(d => d.genre)
    .style("fill", "white")
    .style("font-size", "16px")
    .style("font-weight", "600")
    .style("text-anchor", "middle")
    .style("text-shadow", "1px 1px 3px rgba(0,0,0,0.85)");

  // Center text 
  const centerText = svg.append("text")
    .attr("class", "bubble-center-text")
    .attr("x", centerX)
    .attr("y", centerY - 5)
    .attr("text-anchor", "middle");

  centerText.append("tspan")
    .text("Click on a genre to explore.")
    .attr("x", centerX)
    .attr("dy", -400);
}


//  CLICK HANDLER 
function handleGenreClick(event, d, genreCounts, sampleData, bubbles) {
  const genre = d.genre;
  const genreData = sampleData.genres.find(g => g.genre === genre);

  const topArtists = genreData?.top_artists || [];
  const allArtists = genreData?.all_artists || topArtists;

  bubbles.attr("stroke", "#1DB954").attr("stroke-width", 3);
  d3.select(event.currentTarget).attr("stroke", "#fff").attr("stroke-width", 4);

  const modal = document.getElementById("artistModal");
  const modalTitle = document.getElementById("modalGenreTitle");
  const artistList = document.getElementById("artistList");
  const gciContainer = document.getElementById("gciContainer");
  const efficiencyContainer = document.getElementById("efficiencyContainer");
  const popularityContainer = document.getElementById("popularityContainer");

  modal.style.display = "block";
  modalTitle.textContent = genre;

  // Artist List
  artistList.innerHTML = topArtists.length
    ? topArtists.map(a => `
        <li class="artist-inline">
          <img src="${a.image}" class="artist-inline-thumb">
          <strong>#${a.rank}. ${a.name}</strong>
        </li>
    `).join("")
    : "<li>No data.</li>";

  // GCI
  gciContainer.innerHTML = "";
  const gci = computeGenreConcentration(allArtists, genre);
  drawGCIPyramid([gci], "gciContainer");

  // Efficiency Map
  efficiencyContainer.innerHTML = "";
  drawInfluenceEfficiencyMap(allArtists, "efficiencyContainer", genre);

  // Popularity Curve
  popularityContainer.innerHTML = "";
  drawGenrePopularityCurve(genreData, "popularityContainer");

  // CRITICAL FIX — PASS ALL GENRES FOR COMPARISON 
  setCurrentGenreForPopularity(genreData, genre, sampleData.genres);

  // Close Logic
  document.querySelector(".close").onclick = () => {
    modal.style.display = "none";
    bubbles.attr("stroke", "#1DB954").attr("stroke-width", 3);
  };
}
