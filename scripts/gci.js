//  GCI

// WAIT FOR REAL INDUSTRY AVERAGES
async function getIndustryAverages() {
  while (!window.industryAverages) {
    await new Promise(r => setTimeout(r, 30));
  }
  return window.industryAverages;
}

// WEIGHT FORMULA
function getFollowersGCI(a) {
  if (typeof a.followers === "number") return a.followers;
  if (a.followers && typeof a.followers.total === "number") return a.followers.total;
  return 0;
}

function getPopularityGCI(a) {
  return typeof a.popularity === "number" ? a.popularity : 0;
}

function computeWeightGCI(a) {
  const pop = getPopularityGCI(a);
  const fol = getFollowersGCI(a);
  return (pop ** 3.3) * (fol ** 0.55);
}

// MAIN GCI COMPUTATION
function computeGenreConcentration(artistsInput, genreLabel) {
  const artists = Array.isArray(artistsInput)
    ? artistsInput
    : artistsInput?.all_artists || [];

  const arr = artists
    .map(a => ({ ...a, weight: computeWeightGCI(a) }))
    .filter(a => Number.isFinite(a.weight));

  const sorted = arr.sort((a, b) => b.weight - a.weight);

  const n = sorted.length;
  const topCut = Math.ceil(n * 0.10);
  const midCut = Math.ceil(n * 0.40);

  const top10 = sorted.slice(0, topCut);
  const mid30 = sorted.slice(topCut, midCut);
  const bottom60 = sorted.slice(midCut);

  const totalW = sorted.reduce((s, a) => s + a.weight, 0);

  const shareTop = top10.reduce((s, a) => s + a.weight, 0) / totalW;
  const shareMid = mid30.reduce((s, a) => s + a.weight, 0) / totalW;
  const shareBottom = bottom60.reduce((s, a) => s + a.weight, 0) / totalW;

  const shares = sorted.map(a => a.weight / totalW).sort((a, b) => a - b);
  const cumulative = shares.reduce((acc, v, i) => acc + (i + 1) * v, 0);
  const GCI = (2 * cumulative) / (n * d3.sum(shares)) - (n + 1) / n;

  let level =
    GCI > 0.55 ? "Highly Concentrated" :
    GCI > 0.35 ? "Moderately Concentrated" :
    "Evenly Distributed";

  return {
    genre: genreLabel,
    GCI: Number(GCI.toFixed(2)),
    concentrationLevel: level,
    shares: { top: shareTop, mid: shareMid, bottom: shareBottom },
    artists: arr
  };
}

// COMPARISON SHARE UTIL
function computeGenreWeightedPercents(artists) {
  const arr = artists
    .map(a => ({ ...a, __w: computeWeightGCI(a) }))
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
    bottom: bottom60.reduce((s, a) => s + a.__w, 0) / total
  };
}

// DRAW GCI PYRAMID
async function drawGCIPyramid(results, containerId="gciContainer") {

  const iAvg = await getIndustryAverages();
  const allData = await fetch("data/sample_data.json").then(r => r.json());
  const allGenres = allData.genres;

  const mainGenreName = results[0].genre;
  const mainShares = results[0].shares;
  const { GCI, concentrationLevel: level } = results[0];

  const container = d3.select(`#${containerId}`);
  container.html("");

  // TOOLTIP (GLOBAL)
  const barTooltip = container.append("div")
    .style("position", "absolute")
    .style("padding", "6px 10px")
    .style("background", "rgba(0,0,0,0.85)")
    .style("border-radius", "6px")
    .style("color", "white")
    .style("font-size", "13px")
    .style("pointer-events", "none")
    .style("opacity", 0);


  container.style("position", "relative");

  // DROPDOWN
  const dropdownWrapper = container.append("div")
    .style("position", "absolute")
    .style("top", "5px")
    .style("right", "10px")
    .style("display", "flex")
    .style("align-items", "center")
    .style("gap", "8px")
    .style("padding", "6px 10px")
    .style("border-radius", "8px");

  dropdownWrapper.append("span")
    .text("Compare to:")
    .style("color", "white")
    .style("font-size", "15px")
    .style("font-weight", "600");

  // Spotify-styled SELECT
  const select = dropdownWrapper.append("select")
    .style("font-size", "14px")
    .style("padding", "6px 15px")
    .style("background", "#0f0f0f")
    .style("color", "white")
    .style("border", "1px solid #1DB95455")
    .style("border-radius", "40px")
    .style("outline", "none")
    .style("cursor", "pointer")
    .style("transition", "all 0.25s ease")
    .on("mouseover", function() {
      d3.select(this)
        .style("border", "1px solid #1DB954")
        .style("box-shadow", "0 0 10px rgba(29,185,84,0.35)");
    })
    .on("mouseout", function() {
      d3.select(this)
        .style("border", "1px solid #1DB95455")
        .style("box-shadow", "none");
    });


  select.append("option")
    .attr("value", "Industry Average")
    .text("Industry Average");

  allGenres.forEach(g => {
    if (g.genre !== mainGenreName) {
      select.append("option")
        .attr("value", g.genre)
        .text(g.genre);
    }
  });

  // SVG
  const svgWidth = 650;
  const svgHeight = 580;
  const barWidth = 290;
  const spacing = 90;
  const xStart = 170;
  const yStart = 50;

  const svg = container.append("svg")
    .attr("width", svgWidth)
    .attr("height", svgHeight);

  // DIFF SYMBOL
  function diffInfo(val, avg) {
    const diff = val - avg;
    const pct = (diff * 100).toFixed(1);

    if (Math.abs(diff) < 0.005) {
      return { symbol: "dot", text: "0%", color: "#bbb", rotate: 0 };
    }
    if (diff > 0) {
      return { symbol: "up", text: `+${pct}%`, color: "#4CAF50", rotate: 0 };
    }
    return { symbol: "down", text: `-${Math.abs(pct)}%`, color: "#E53935", rotate: 180 };
  }

  // COMPARISON HELPER
  function getSharesForComparison(name) {
    if (name === "Industry Average") return iAvg;
    const g = allGenres.find(d => d.genre === name);
    if (!g || !g.all_artists) return iAvg;
    return computeGenreWeightedPercents(g.all_artists);
  }

  // ROW CONFIG
  const rows = [
    { key: "top", label: "Top Artists", share: mainShares.top, color: "#E53935" },
    { key: "mid", label: "Mid-tier Artists", share: mainShares.mid, color: "#FBC02D" },
    { key: "bottom", label: "Small Artists", share: mainShares.bottom, color: "#4CAF50" }
  ];

  // GET EXAMPLE ARTISTS FOR TOOLTIP
  function getExampleArtists(artists) {
    if (!artists || artists.length === 0) return "No data";
    return artists.slice(0, 5).map(a => a.name).join(", ");
  }

  const tierExamples = {
    top: getExampleArtists(results[0].artists.slice(0, Math.ceil(results[0].artists.length * 0.10))),
    mid: getExampleArtists(results[0].artists.slice(
      Math.ceil(results[0].artists.length * 0.10),
      Math.ceil(results[0].artists.length * 0.40)
    )),
    bottom: getExampleArtists(results[0].artists.slice(Math.ceil(results[0].artists.length * 0.40)))
  };

  // DRAW BARS
  rows.forEach((row, i) => {

    const mainY = yStart + i * spacing + 10;
    const compY = mainY + 32;

    svg.append("rect")
      .attr("x", xStart)
      .attr("y", mainY)
      .attr("width", barWidth)
      .attr("height", 28)
      .attr("rx", 6)
      .attr("fill", "#2a2a2a");

    svg.append("rect")
      .attr("class", `mainbar_${row.key}`)
      .attr("x", xStart)
      .attr("y", mainY)
      .attr("width", 0)
      .attr("height", 28)
      .attr("rx", 6)
      .attr("fill", row.color)
      .on("mouseover", () => {
        barTooltip
          .style("opacity", 1)
          .html(`<b>${row.label}</b><br>${tierExamples[row.key]}`);
      })
      .on("mousemove", (event) => {
        barTooltip
          .style("left", (event.offsetX + 20) + "px")
          .style("top", (event.offsetY - 10) + "px");
      })
      .on("mouseout", () => {
        barTooltip.style("opacity", 0);
      })
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attr("width", barWidth * row.share);



    svg.append("text")
      .attr("x", xStart - 75)
      .attr("y", mainY + 20)
      .attr("text-anchor", "end")
      .attr("fill", "white")
      .attr("font-size", "16px")
      .attr("font-weight", "600")
      .text(row.label);

    svg.append("text")
      .attr("x", xStart + barWidth + 40)
      .attr("y", mainY + 20)
      .attr("fill", "white")
      .attr("font-size", "14px")
      .attr("font-weight", "600")
      .text(`${(row.share * 100).toFixed(1)}%`);

    svg.append("text")
      .attr("id", `diff_${row.key}`)
      .attr("x", xStart + barWidth + 125)
      .attr("y", mainY + 20)
      .attr("fill", "#ccc")
      .attr("font-size", "14px")
      .attr("font-weight", "600");

    const arrowX = xStart + barWidth + 90;
    const arrowY = mainY + 14;

    svg.append("path")
      .attr("id", `diff_${row.key}_arrow`)
      .attr("fill", "white")
      .attr("opacity", 0)
      .attr("data-pos", `${arrowX},${arrowY}`)
      .attr("d", d3.symbol().type(d3.symbolTriangle).size(90));

    svg.append("rect")
      .attr("x", xStart)
      .attr("y", compY)
      .attr("width", barWidth)
      .attr("height", 24)
      .attr("rx", 4)
      .attr("fill", "#2a2a2a");

    svg.append("rect")
      .attr("class", `comp_${row.key}`)
      .attr("x", xStart)
      .attr("y", compY)
      .attr("height", 24)
      .attr("rx", 4)
      .attr("fill", "white")
      .attr("opacity", 0.8)
      .attr("width", 0); // stays animated later


    svg.append("text")
      .attr("class", `comp_label_${row.key}`)
      .attr("x", xStart - 75)
      .attr("y", compY + 16)
      .attr("text-anchor", "end")
      .attr("fill", "#aaa")
      .attr("font-size", "13px")
      .text("Industry Average");
  });

  // RE-TRIGGER BAR ANIMATIONS ON SCROLL

  // 1. Collect all animated bar rects
  const mainBars = {
    top: svg.select(".mainbar_top"),
    mid: svg.select(".mainbar_mid"),
    bottom: svg.select(".mainbar_bottom"),
  };

  const compBars = {
    top: svg.select(".comp_top"),
    mid: svg.select(".comp_mid"),
    bottom: svg.select(".comp_bottom"),
  };

  // Reset widths to 0 when not visible
  function resetBars() {
    Object.values(mainBars).forEach(bar => bar.interrupt().attr("width", 0));
    Object.values(compBars).forEach(bar => bar.interrupt().attr("width", 0));
  }

  // Re-animate bars with your same durations
  function animateBars() {
    mainBars.top
      .transition().duration(1200).ease(d3.easeCubicOut)
      .attr("width", barWidth * rows[0].share);

    mainBars.mid
      .transition().duration(1200).ease(d3.easeCubicOut)
      .attr("width", barWidth * rows[1].share);

    mainBars.bottom
      .transition().duration(1200).ease(d3.easeCubicOut)
      .attr("width", barWidth * rows[2].share);

    // reanimate comparison bars using current selected comparison
    const compareTo = select.node().value;
    const comp = getSharesForComparison(compareTo);

    compBars.top
      .transition().duration(1000).ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.top);

    compBars.mid
      .transition().duration(1000).ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.mid);

    compBars.bottom
      .transition().duration(1000).ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.bottom);
  }

  // Observer target: entire pyramid SVG
  const barsNode = svg.node();

  // IntersectionObserver to re-trigger animation
  const barsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        resetBars();
        animateBars();
      } else {
        resetBars();
      }
    });
  }, {
    threshold: 0.35   // 35% visible to trigger
  });

  barsObserver.observe(barsNode);


  // UPDATE DIFFERENTIALS
  function updateDifferentials(compareTo) {
    const comp = getSharesForComparison(compareTo);

    d3.select(".comp_label_top").text(compareTo);
    d3.select(".comp_label_mid").text(compareTo);
    d3.select(".comp_label_bottom").text(compareTo);

    d3.select(".comp_top")
      .transition()
      .duration(1000)
      .ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.top);

    d3.select(".comp_mid")
      .transition()
      .duration(1000)
      .ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.mid);

    d3.select(".comp_bottom")
      .transition()
      .duration(1000)
      .ease(d3.easeCubicOut)
      .attr("width", barWidth * comp.bottom);


    [
      { key: "top", id: "diff_top", share: mainShares.top },
      { key: "mid", id: "diff_mid", share: mainShares.mid },
      { key: "bottom", id: "diff_bottom", share: mainShares.bottom }
    ].forEach(m => {

      const info = diffInfo(m.share, comp[m.key]);

      d3.select(`#${m.id}`).text(info.text);

      const arrow = d3.select(`#${m.id}_arrow`)
        .attr("fill", info.color)
        .attr("opacity", 1);

      const [ax, ay] = arrow.attr("data-pos").split(",").map(Number);

      if (info.symbol === "dot") {
        arrow.attr("d", d3.symbol().type(d3.symbolCircle).size(90))
             .attr("transform", `translate(${ax},${ay})`);
      } else {
        arrow.attr("d", d3.symbol().type(d3.symbolTriangle).size(90))
             .attr("transform", `translate(${ax},${ay}) rotate(${info.rotate})`);
      }
    });
  }

  updateDifferentials("Industry Average");

  select.on("change", function() {
    updateDifferentials(this.value);
  });

  // GAUGE
  const gaugeGroup = svg.append("g")
    .attr("transform", `translate(${svgWidth/2 - 140}, 450)`);

  // ANIMATE NEEDLE ON EACH VIEW
  const gaugeNode = gaugeGroup.node();

  // Make sure needle always starts from left when unseen
  function resetNeedle() {
    needle.interrupt().attr("transform", "rotate(-90)");
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {

      // Gauge is visible -> animate
      if (entry.isIntersecting) {
        resetNeedle();
        animateNeedle();
      }

      // Gauge left the viewport -> instantly reset
      else {
        resetNeedle();
      }
    });
  }, {
    threshold: 0.33      // 33% of gauge must be visible
  });

  observer.observe(gaugeNode);



  const gaugeRadius = 90;
  const arcThickness = 50;

  const gaugeScale = d3.scaleLinear()
    .domain([0, 1])
    .range([-90, 90]);

  const gaugeAngle = gaugeScale(GCI);

  const gaugeColors = ["#4CAF50", "#DCE775", "#FBC02D", "#FF7043", "#E53935"];

  const arc = d3.arc()
    .innerRadius(gaugeRadius - arcThickness)
    .outerRadius(gaugeRadius);

  const segments = [];

  for (let i = 0; i < 5; i++) {
    const startAngle = (-Math.PI/2) + (i * (Math.PI/5));
    const endAngle   = (-Math.PI/2) + ((i+1) * (Math.PI/5));

    segments.push({ i, startAngle, endAngle });

    gaugeGroup.append("path")
      .attr("d", arc.startAngle(startAngle).endAngle(endAngle))
      .attr("fill", gaugeColors[i])
      .attr("stroke", "#222")
      .attr("stroke-width", 1.2);
  }

  // NEEDLE (ANIMATED)  
  const needle = gaugeGroup.append("line")
    .attr("x1", 0)
    .attr("y1", 5)
    .attr("x2", 0)
    .attr("y2", -gaugeRadius + 15)
    .attr("stroke", "gray")
    .attr("stroke-width", 4)
    .attr("stroke-linecap", "round")
    .attr("transform", "rotate(-90)");  // START FAR LEFT

  function animateNeedle() {
    needle
      .transition()
      .duration(1400)
      .ease(d3.easeCubicOut)
      .attrTween("transform", function () {
        const i = d3.interpolate(-90, gaugeAngle);
        return function (t) {
          return `rotate(${i(t)})`;
        };
      });
  }


  gaugeGroup.append("circle")
    .attr("r", 12)
    .attr("fill", "#333")
    .attr("stroke", "black")
    .attr("stroke-width", 2);

  // DETECT EXACT GAUGE COLOR
  const needleRad = gaugeAngle * (Math.PI/180);
  let glowColor = gaugeColors[0];

  for (let seg of segments) {
    if (needleRad >= seg.startAngle && needleRad <= seg.endAngle) {
      glowColor = gaugeColors[seg.i];
      break;
    }
  }

  // GLOW FILTER
  const defs = svg.append("defs");
  const glow = defs.append("filter")
    .attr("id", "boxGlow")
    .attr("x", "-30%")
    .attr("y", "-30%")
    .attr("width", "160%")
    .attr("height", "160%");

  glow.append("feGaussianBlur")
    .attr("stdDeviation", "6")
    .attr("result", "blur");

  glow.append("feFlood")
    .attr("flood-color", glowColor)
    .attr("flood-opacity", "1")
    .attr("result", "color");

  glow.append("feComposite")
    .attr("in", "color")
    .attr("in2", "blur")
    .attr("operator", "in")
    .attr("result", "coloredBlur");

  const merge = glow.append("feMerge");
  merge.append("feMergeNode").attr("in", "coloredBlur");
  merge.append("feMergeNode").attr("in", "SourceGraphic");


  // GCI BOX
  const boxY = svgHeight - 100;

  svg.append("rect")
    .attr("x", 70)
    .attr("y", boxY)
    .attr("width", 230)
    .attr("height", 70)
    .attr("rx", 12)
    .attr("fill", "#111")
    .attr("stroke", glowColor)
    .attr("stroke-width", 3)
    // .style("filter", "url(#boxGlow)");

  svg.append("text")
    .attr("x", 180)
    .attr("y", boxY + 30)
    .attr("text-anchor", "middle")
    .attr("fill", "white")
    .attr("font-size", "20px")
    .attr("font-weight", "800")
    .text(`GCI = ${GCI}`);

  svg.append("text")
    .attr("x", 180)
    .attr("y", boxY + 50)
    .attr("text-anchor", "middle")
    .attr("fill", "white")
    .attr("font-size", "16px")
    .attr("font-weight", "600")
    .text(level);


  // EXPLANATION BOX
  const gaugeTextX = 350;
  const gaugeTextY = 350;

  const sortedArtists = results[0].artists
    .slice()
    .sort((a, b) => b.weight - a.weight);

  const topNames = sortedArtists.slice(0, 2).map(a => a.name).join(" and ");
  const topShare = (mainShares.top * 100).toFixed(1);
  const midShare = (mainShares.mid * 100).toFixed(1);
  const bottomShare = (mainShares.bottom * 100).toFixed(1);

  let explanation = "";

  if (level.includes("Highly")) {
    explanation =
      `${mainGenreName} is highly concentrated, meaning a small group of ` +
      `top artists dominate most of the genre's presence.\n\n` +
      `The top 10% hold ${topShare}% of the influence, led by major names such as ${topNames}.`;
  }
  else if (level.includes("Moderately")) {
    explanation =
      `${mainGenreName} is moderately concentrated, meaning the genre's top stars ` +
      `share the spotlight with mid-tier artists, who\n\n` +
      `hold a substantial ${midShare}% of followers in ${mainGenreName}.`;
  }
  else {
    explanation =
      `${mainGenreName} is evenly distributed, indicating that influence is shared broadly ` +
      `across all artists.\n\n` +
      `This reflects a genre where no single tier dominates, making it ` +
      `easier for emerging or niche artists to gain traction and build an audience.`;
  }

  // PADDING
  const padding = 10;

  // TEMP BOX (height gets updated later) 
  const explBox = svg.append("rect")
    .attr("x", gaugeTextX - 10)
    .attr("y", gaugeTextY + 23)
    .attr("width", 250)
    .attr("height", 10)     // temporary
    .attr("rx", 12)
    .attr("fill", "#111")
    .attr("stroke", glowColor)
    .attr("stroke-width", 3);

  // TEXT (REAL PADDING APPLIED) 
  const textElement = svg.append("text")
    .attr("x", gaugeTextX + padding + 105)
    .attr("y", gaugeTextY + 35 + padding)
    .attr("fill", "white")
    .attr("font-size", "13px");

  wrapTextSVG(textElement, explanation, 250 - padding * 2);

  // AUTO-RESIZE THE BOX
  const textBox = textElement.node().getBBox();

  explBox.attr("height", textBox.height + padding * 2);


}


// WRAP TEXT IN SVG
function wrapTextSVG(textElem, text, width) {
  const words = text.split(/\s+/);
  let line = [];
  let lineNumber = 0;
  const lineHeight = 16;

  const x = +textElem.attr("x");
  let y = +textElem.attr("y");

  let tspan = textElem.append("tspan")
    .attr("x", x)
    .attr("y", y);

  words.forEach(word => {
    line.push(word);
    tspan.text(line.join(" "));
    if (tspan.node().getComputedTextLength() > width) {
      line.pop();
      tspan.text(line.join(" "));
      line = [word];
      tspan = textElem.append("tspan")
        .attr("x", x)
        .attr("y", y + (++lineNumber * lineHeight))
        .text(word);
    }
  });
}
