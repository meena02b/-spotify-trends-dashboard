//  INFLUENCE / EFFICIENCY MAP — FULL VERSION WITH MINI DASHBOARD POPUP
function drawInfluenceEfficiencyMap(artists, containerId, genre) {
  console.log(`Drawing efficiency map for ${genre} with ${artists.length} artists...`);

  const width = 700;
  const height = 500;
  const margin = 50;

  const container = d3.select(`#${containerId}`);
  container.html("");

  // TOOLTIP
  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "eff-tooltip")
    .style("position", "fixed")
    .style("padding", "6px 10px")
    .style("background", "rgba(0,0,0,0.85)")
    .style("color", "white")
    .style("border-radius", "6px")
    .style("pointer-events", "none")
    .style("opacity", 0);

  // LEGEND
  container.append("div")
    .attr("class", "roi-legend-wrapper")
    .html(`
      <div class="roi-legend-box-horizontal">
        <div class="legend-horizontal-item">
          <span class="legend-dot" style="background:#2e8b57"></span> High ROI
        </div>
        <div class="legend-horizontal-item">
          <span class="legend-dot" style="background:#d4b431"></span> Medium ROI
        </div>
        <div class="legend-horizontal-item">
          <span class="legend-dot" style="background:#b22222"></span> Low ROI
        </div>
      </div>
    `);

  // SVG ROOT
  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height);

  // SCALES
  const followerValues = artists.map(a => a.followers || 1);
  const popularityValues = artists.map(a => a.popularity || 0);

  const maxR = 12;

  const x = d3.scaleLog()
    .domain([Math.max(1, d3.min(followerValues)), d3.max(followerValues)])
    .range([margin + maxR, width - margin - maxR]);

  const y = d3.scaleLinear()
    .domain([Math.max(1, d3.min(popularityValues)), d3.max(popularityValues)])
    .range([height - margin - maxR, margin + maxR]);


  // CLIP
  const defs = svg.append("defs");

  defs.append("clipPath")
    .attr("id", "chart-area-clip")
    .append("rect")
    .attr("x", margin)
    .attr("y", margin)
    .attr("width", width - margin * 2)
    .attr("height", height - margin * 2);

  artists.forEach((a, i) => {
    defs.append("clipPath")
      .attr("id", `clip-${i}`)
      .append("circle")
      .attr("r", maxR)
      .attr("cx", 0)
      .attr("cy", 0);
  });

  // AXES
  svg.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height - margin})`)
    .call(d3.axisBottom(x).ticks(5, "~s"));

  svg.append("g")
    .attr("class", "y-axis")
    .attr("transform", `translate(${margin},0)`)
    .call(d3.axisLeft(y));

  svg.append("text")
    .attr("class", "axis-label x-label")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .text("Followers (log scale)");

  svg.append("text")
    .attr("class", "axis-label y-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 15)
    .text("Popularity");


  // ROI SPLIT MEDIANS
  const roiX = d3.median(followerValues);
  const roiY = d3.median(popularityValues);

  // QUADRANTS
  const quadGroup = svg.append("g")
    .attr("clip-path", "url(#chart-area-clip)");

  const quadRects = {};
  const quadLabels = {};

  const quadrantDefs = [
    { k:"hi", c:"#2e8b57", label:"High ROI", desc:"Strong performance: high popularity AND high follower base." },
    { k:"gp", c:"#d4b431", label:"Growing Potential", desc:"High popularity but lower follower base, indicates promising growth." },
    { k:"up", c:"#d4b431", label:"Underperforming", desc:"Large follower base but weaker popularity." },
    { k:"lo", c:"#b22222", label:"Low ROI", desc:"Low popularity AND low follower base, weakest ROI." }
  ];

  quadrantDefs.forEach(q => {
    quadRects[q.k] = quadGroup.append("rect")
      .attr("fill", q.c)
      .attr("opacity", 0.20)
      .style("cursor", "pointer");

    quadLabels[q.k] = quadGroup.append("text")
      .attr("class", "quad-label")
      .text(q.label)
      .style("cursor", "pointer");
  });

  function updateQuadrants(xScale, yScale) {
    const rawXR = xScale(roiX);
    const rawYR = yScale(roiY);

    const L = margin,
          R = width - margin,
          T = margin,
          B = height - margin;

    const xr = Math.max(L, Math.min(R, rawXR));
    const yr = Math.max(T, Math.min(B, rawYR));

    quadRects.hi .attr("x",xr).attr("y",T).attr("width",R-xr).attr("height",yr-T);
    quadRects.gp .attr("x",L ).attr("y",T).attr("width",xr-L).attr("height",yr-T);
    quadRects.up .attr("x",xr).attr("y",yr).attr("width",R-xr).attr("height",B-yr);
    quadRects.lo .attr("x",L ).attr("y",yr).attr("width",xr-L).attr("height",B-yr);

    quadLabels.hi .attr("x", rawXR + (R - rawXR)/2 ).attr("y", T + (rawYR - T)/2);
    quadLabels.gp .attr("x", L + (rawXR - L)/2 ).attr("y", T + (rawYR - T)/2);
    quadLabels.up .attr("x", rawXR + (R - rawXR)/2 ).attr("y", rawYR + (B - rawYR)/2);
    quadLabels.lo .attr("x", L + (rawXR - L)/2 ).attr("y", rawYR + (B - rawYR)/2);
  }

  updateQuadrants(x,y);

  // QUADRANT HOVER COLOR SHIFT
  quadrantDefs.forEach(q => {
    const rect = quadRects[q.k];
    const label = quadLabels[q.k];

    const base = q.c;
    const hoverColor = d3.color(base).brighter(0.8).formatHex();
    const normalColor = base;

    rect
      .on("mouseover", function () {
        d3.select(this)
          .transition().duration(150)
          .attr("fill", hoverColor)
          .attr("opacity", 0.28);
      })
      .on("mouseout", function () {
        d3.select(this)
          .transition().duration(150)
          .attr("fill", normalColor)
          .attr("opacity", 0.20);
      });

    label
      .on("mouseover", function () {
        rect.transition().duration(150)
          .attr("fill", hoverColor)
          .attr("opacity", 0.28);
      })
      .on("mouseout", function () {
        rect.transition().duration(150)
          .attr("fill", normalColor)
          .attr("opacity", 0.20);
      });
  });

  
  // POINTS
  const pointLayer = svg.append("g")
    .attr("clip-path","url(#chart-area-clip)");

  const circles = pointLayer
    .selectAll(".artist-node")
    .data(artists)
    .enter()
    .append("g")
    .attr("class","artist-node")
    .attr("transform",d=>`translate(${x(d.followers)},${y(d.popularity)})`);

  circles.append("image")
    .attr("href", d=>d.image)
    .attr("width",maxR*2)
    .attr("height",maxR*2)
    .attr("x",-maxR)
    .attr("y",-maxR)
    .attr("clip-path",(d,i)=>`url(#clip-${i})`);

  circles.append("circle")
    .attr("r",maxR)
    .attr("fill", d =>
      d.followers>=roiX && d.popularity>=roiY ? "#2e8b57aa" :
      d.followers< roiX && d.popularity< roiY ? "#b22222aa" :
                                                "#d4b431aa"
    )
    .attr("stroke","black");


  // MINI DASHBOARD POPUP LOGIC
  function quadrantArtists(qKey) {
    return artists.filter(a => {
      const f = a.followers;
      const p = a.popularity;
      if (qKey === "hi") return f >= roiX && p >= roiY;
      if (qKey === "gp") return f <  roiX && p >= roiY;
      if (qKey === "up") return f >= roiX && p <  roiY;
      if (qKey === "lo") return f <  roiX && p <  roiY;
    });
  }

  function showQuadrantPopup(q) {

    tooltip.style("opacity", 0);
    circles.on("mouseover", null).on("mousemove", null).on("mouseout", null);

    // Remove old popups 
    d3.select("#popupOverlay").remove();
    d3.select("#quadrantPopup").remove();

    const data = quadrantArtists(q.k);

    // Stats
    const count = data.length;
    const avgPop = d3.mean(data, d=>d.popularity).toFixed(1);
    const avgF   = d3.mean(data, d=>d.followers).toFixed(0);

    // Overlay 
    d3.select("body")
      .append("div")
      .attr("id", "popupOverlay")
      .attr("style", `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.65);
        z-index: 9998;
      `);

    // Popup Box
    d3.select("body")
      .append("div")
      .attr("id", "quadrantPopup")
      .attr("style", `
        position: fixed;
        left: 50%; 
        top: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0,0,0,0.65);
        padding: 22px;
        border-radius: 18px;
        width: 450px;
        height: 520px;
        overflow: hidden;
        box-shadow: 0 0 10px rgba(0,255,90,0.25);
        z-index: 9999;
      `)
      .html(`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="font-size:20px; font-weight:700; color:white;">${q.label}</div>
          <div class="qp-close" style="cursor:pointer; font-size:24px; color:white;">✕</div>
        </div>

        <div style="
          background: rgba(255,255,255,0.05);
          box-shadow: 0 0 10px rgba(0,255,90,0.25);
          padding:10px 14px;
          border-radius:12px;
          color:#e0e0e0;
          font-size:13px;
          margin-bottom:12px;
          margin-top:12px;
        ">
          ${q.desc}
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          color:white;
          margin-bottom:10px;
          font-size:13px;
        ">
          
          <div style="margin-top:8px; opacity:0.9;">ROI Tier: <strong>${q.label}</strong></div>
          <div style="margin-top:8px; opacity:0.9;"><strong>${count}</strong> artists</div>

        </div>

        <div style="
          background: rgba(255,255,255,0.05);
          box-shadow: 0 0 10px rgba(0,255,90,0.25);
          padding:10px 14px;
          border-radius:12px;
          color:#e0e0e0;
          font-size:13px;
          margin-bottom:12px;
        ">
          <div>Average Popularity: <strong>${avgPop}</strong></div>
          <div>Average Followers: <strong>${Number(avgF).toLocaleString()}</strong></div>
    
        </div>

        <label style="color:white; font-size:14px;">Sort by:</label>
        <select id="quadrantSort" style="
          background: rgba(255,255,255,0.05);
          box-shadow: 0 0 10px rgba(0,255,90,0.25);
          padding:10px 14px;
          border-radius:12px;
          color:#e0e0e0;
          font-size:13px;
          margin-bottom:12px;
        ">
          <option value="pop">Popularity (high → low)</option>
          <option value="fol">Followers (high → low)</option>
          <option value="abc">Alphabetical (A → Z)</option>
        </select>

        <div id="quadrantArtistList" style="
          overflow-y: auto;
          height: 250px;
          padding-right: 6px;
        "></div>
      `);


    const listDiv = d3.select("#quadrantArtistList");

    function renderList(sortType) {
      let sorted = [...data];
      if (sortType === "pop") sorted.sort((a,b)=>b.popularity - a.popularity);
      if (sortType === "fol") sorted.sort((a,b)=>b.followers - a.followers);
      if (sortType === "abc") sorted.sort((a,b)=>a.name.localeCompare(b.name));

      listDiv.html(
        sorted.map(a => `
          <div style="
            display:flex;
            align-items:center;
            gap:10px;
            padding:6px 0;
            border-bottom:1px solid rgba(255,255,255,0.05);
          ">
            <img src="${a.image}" style="
              width:32px;
              height:32px;
              border-radius:50%;
              object-fit:cover;
            ">
            <span style="color:white; font-size:14px;">${a.name}</span>
          </div>
        `).join("")
      );
    }

    renderList("pop");

    d3.select("#quadrantSort").on("change", function() {
      renderList(this.value);
    });

    function closePopup() {
      d3.select("#quadrantPopup").remove();
      d3.select("#popupOverlay").remove();
    }

    d3.select(".qp-close").on("click", closePopup);
    d3.select("#popupOverlay").on("click", closePopup);

    document.addEventListener("keydown", function escHandler(e) {
      if (e.key === "Escape") {
        closePopup();
        document.removeEventListener("keydown", escHandler);
      }
    });
  }

  quadrantDefs.forEach(q => {
    quadRects[q.k].on("click", () => showQuadrantPopup(q));
    quadLabels[q.k].on("click", () => showQuadrantPopup(q));
  });


  // ZOOM
  const zoom = d3.zoom()
    .scaleExtent([1,20])
    .translateExtent([[margin,margin],[width-margin,height-margin]])
    .extent([[margin,margin],[width-margin,height-margin]])
    .on("zoom", (event) => {

      const newX = event.transform.rescaleX(x);
      const newY = event.transform.rescaleY(y);

      circles.attr("transform", d =>
        `translate(${newX(d.followers)},${newY(d.popularity)})`
      );

      svg.select(".x-axis").call(d3.axisBottom(newX).ticks(5,"~s"));
      svg.select(".y-axis").call(d3.axisLeft(newY));

      updateQuadrants(newX,newY);
    });

  svg.call(zoom);

  svg.on("dblclick",(event)=>{
    svg.transition().duration(250)
      .call(zoom.scaleBy,1.6,d3.pointer(event,svg.node()));
  });
}
