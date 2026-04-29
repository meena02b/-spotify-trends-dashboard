//  POPULARITY CURVE 

let _lastGenreData = null;
let _lastGenreName = null;
let _animateLines = true;   // animate only on genre switch or dropdown change

//  ENTRY POINT from bubble_map.js
window.setCurrentGenreForPopularity = function (genreData, genreLabel) {
  _lastGenreData = genreData;
  _lastGenreName = genreLabel;

  _animateLines = true;  // new genre -> animate

  initializeComparisonDropdown();
  initializeSliderController();
};


//  POPULATE DROPDOWN — SPOTIFY THEME
function initializeComparisonDropdown() {
  const container = document.getElementById("popularityContainer");

  let select = document.getElementById("comparisonDropdown");

  if (!select) {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "5px";
    wrapper.style.marginTop = "25px";
    wrapper.style.marginLeft = "400px";
    wrapper.style.display = "flex";
    wrapper.style.gap = "10px";
    wrapper.style.alignItems = "center";

    // Label 
    const label = document.createElement("span");
    label.textContent = "Compare to:";
    label.style.color = "white";
    label.style.fontSize = "15px";
    label.style.fontWeight = "600";

    // Spotify-Styled SELECT 
    select = document.createElement("select");
    select.id = "comparisonDropdown";

    // Same style as your other dropdown
    select.style.fontSize = "14px";
    select.style.padding = "6px 15px";
    select.style.background = "#0f0f0f";
    select.style.color = "white";
    select.style.border = "1px solid #1DB95455";
    select.style.borderRadius = "40px";
    select.style.outline = "none";
    select.style.cursor = "pointer";
    select.style.transition = "all 0.25s ease";

    // Hover glow effect (same as the other one)
    select.addEventListener("mouseover", () => {
      select.style.border = "1px solid #1DB954";
      select.style.boxShadow = "0 0 10px rgba(29,185,84,0.35)";
    });

    select.addEventListener("mouseout", () => {
      select.style.border = "1px solid #1DB95455";
      select.style.boxShadow = "none";
    });

    wrapper.appendChild(label);
    wrapper.appendChild(select);

    // Insert above chart
    container.parentNode.insertBefore(wrapper, container);
  }

  // Populate 
  const allGenres = window.popularityGenreList || [];

  select.innerHTML = `<option value="none">None</option>`;

  allGenres.forEach(g => {
    if (g.genre !== _lastGenreName) {
      const opt = document.createElement("option");
      opt.value = g.genre;
      opt.textContent = g.genre;
      select.appendChild(opt);
    }
  });

  // Hook to update logic
  select.onchange = window.applyPopularityCompare;
}


//  HELP — get genre by name
function getGenreTrendByName(name) {
  const all = window.popularityGenreList || [];
  return all.find(g => g.genre === name) || null;
}

//  APPLY COMPARISON
window.applyPopularityCompare = function () {
  const dropdown = document.getElementById("comparisonDropdown");
  const val = dropdown?.value;

  let compareObj = null;

  if (val && val !== "none") {
    compareObj = getGenreTrendByName(val);
  }

  _animateLines = true;   // dropdown changed -> animate again

  refreshPopularityCurve(compareObj);
};

//  RE-RENDER CURVE
function refreshPopularityCurve(compareGenreObj = null) {
  if (!_lastGenreData) return;

  const start = parseInt(document.getElementById("startYearSlider").value);
  const end = parseInt(document.getElementById("endYearSlider").value);

  drawGenrePopularityCurve(
    _lastGenreData,
    "popularityContainer",
    start,
    end,
    compareGenreObj
  );
}

//  DRAW CHART
function drawGenrePopularityCurve(
  genreData,
  containerId,
  startYear = 2010,
  endYear = 2025,
  comparisonGenre = null
) {
  const margin = { top: 10, right: 30, bottom: 70, left: 70 };
  const width = 900 - margin.left - margin.right;
  const height = 600 - margin.top - margin.bottom;

  const container = d3.select(`#${containerId}`)
    .style("position", "relative");   // REQUIRED FOR TOOLTIP
  container.selectAll("*").remove();

  if (!genreData?.popularity_trend) {
    container.append("p").text("No popularity data.");
    return;
  }

  const mainTrend = genreData.popularity_trend.filter(
    d => d.year >= startYear && d.year <= endYear
  );

  if (mainTrend.length === 0) {
    container.append("p").text("No data for this year range.");
    return;
  }

  let compTrend = [];
  if (comparisonGenre?.popularity_trend) {
    compTrend = comparisonGenre.popularity_trend.filter(
      d => d.year >= startYear && d.year <= endYear
    );
  }

  const svg = container
    .append("svg")
    .attr(
      "viewBox",
      `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`
    )
    .attr("preserveAspectRatio", "xMidYMid meet")
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const combined = [...mainTrend, ...compTrend];
  const yMin = d3.min(combined, d => d.avg_popularity);
  const yMax = d3.max(combined, d => d.avg_popularity);
  const yPad = (yMax - yMin) * 0.1 || 5;

  const y = d3.scaleLinear()
    .domain([yMin - yPad, yMax + yPad])
    .range([height, 0])
    .nice();

  const x = d3.scaleLinear()
    .domain([startYear, endYear])
    .range([0, width]);

  svg.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height})`)
    .style("font-size", 36)
    .call(
      d3.axisBottom(x)
        .tickValues(d3.range(startYear, endYear + 1))
        .tickFormat(d3.format("d"))
    );

  svg.append("g")
    .attr("class", "y-axis")
    .style("font-size", 16)
    .call(d3.axisLeft(y).ticks(6).tickFormat(d3.format("d")));

  //  HOVER LINE + TOOLTIP SETUP
  const hoverLine = svg.append("line")
    .attr("stroke", "#ffffff55")
    .attr("stroke-width", 1.5)
    .style("opacity", 0);

  //  TWO SEPARATE TOOLTIP CARDS (MAIN + COMPARISON)
  const tooltipMain = container.append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0,0,0,0.85)")
    .style("padding", "8px 12px")
    .style("border-radius", "8px")
    .style("font-size", "13px")
    .style("color", "#fff")
    .style("opacity", 0)
    .style("min-width", "130px")
    .style("z-index", 9999)
    .style("transition", "opacity 0.1s ease");

  const tooltipCompare = container.append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0,0,0,0.85)")
    .style("padding", "8px 12px")
    .style("border-radius", "8px")
    .style("font-size", "13px")
    .style("color", "#fff")
    .style("opacity", 0)
    .style("min-width", "130px")
    .style("z-index", 9999)
    .style("transition", "opacity 0.1s ease");



  const line = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.avg_popularity))
    .curve(d3.curveMonotoneX);

  //  COMPARISON LINE
  if (compTrend.length > 0) {
    const compPath = svg.append("path")
      .datum(compTrend)
      .attr("fill", "none")
      .attr("stroke", "#BBBBBB")
      .attr("stroke-width", 2)
      // .attr("stroke-dasharray", "4 3")
      .attr("d", line);

    if (_animateLines) {
      const compLength = compPath.node().getTotalLength();
      compPath
        .attr("stroke-dasharray", compLength + " " + compLength)
        .attr("stroke-dashoffset", compLength)
        .transition()
        .duration(900)
        .ease(d3.easeCubicOut)
        .attr("stroke-dashoffset", 0);
    }

    svg.selectAll(".comp-point")
      .data(compTrend)
      .enter()
      .append("circle")
      .attr("cx", d => x(d.year))
      .attr("cy", d => y(d.avg_popularity))
      .attr("r", 4)
      .attr("fill", "#BBBBBB")
      .style("opacity", _animateLines ? 0 : 1)
      .transition()
      .delay(_animateLines ? 900 : 0)
      .duration(_animateLines ? 300 : 0)
      .style("opacity", 1);
  }

  //  MAIN LINE
  const mainPath = svg.append("path")
    .datum(mainTrend)
    .attr("fill", "none")
    .attr("stroke", "#1DB954")
    .attr("stroke-width", 3)
    .attr("d", line);

  if (_animateLines) {
    const mainLength = mainPath.node().getTotalLength();
    mainPath
      .attr("stroke-dasharray", mainLength + " " + mainLength)
      .attr("stroke-dashoffset", mainLength)
      .transition()
      .duration(900)
      .ease(d3.easeCubicOut)
      .attr("stroke-dashoffset", 0);
  }

  svg.selectAll(".main-point")
    .data(mainTrend)
    .enter()
    .append("circle")
    .attr("cx", d => x(d.year))
    .attr("cy", d => y(d.avg_popularity))
    .attr("r", 5)
    .attr("fill", "#1DB954")
    .style("opacity", _animateLines ? 0 : 1)
    .transition()
    .delay(_animateLines ? 900 : 0)
    .duration(_animateLines ? 300 : 0)
    .style("opacity", 1);

  //  AXIS LABELS 
  svg.append("text")
    .attr("class", "axis-label x-label")
    .attr("x", width / 2)
    .attr("y", height + 70)
    .style("text-anchor", "middle")
    .style("font-size", 16)
    .text("Year");

  svg.append("text")
    .attr("class", "axis-label y-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -50)
    .style("text-anchor", "middle")
    .style("font-size", 16)
    .text("Average Popularity");

  //  LEGEND
  if (comparisonGenre) {
    const legend = svg.append("g")
      .attr("class", "pop-legend")
      .attr("transform", `translate(${width - 150}, 10)`);

    legend.append("line")
      .attr("x1", 0)
      .attr("y1", 0)
      .attr("x2", 30)
      .attr("y2", 0)
      .attr("stroke", "#1DB954")
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 60)
      .attr("y", 4)
      .attr("fill", "#fff")
      .style("font-size", "16px")
      .text(_lastGenreName);

    legend.append("line")
      .attr("x1", 0)
      .attr("y1", 20)
      .attr("x2", 30)
      .attr("y2", 20)
      .attr("stroke", "#BBBBBB")
      .attr("stroke-width", 3)
      // .attr("stroke-dasharray", "4 3");

    legend.append("text")
      .attr("x", 60)
      .attr("y", 24)
      .attr("fill", "#fff")
      .style("font-size", "16px")
      .text(comparisonGenre.genre);
  }

  //  HOVER INTERACTION
  const years = mainTrend.map(d => d.year);
  const yearScale = x;

  // Big invisible rect for capturing mouse movement
  svg.append("rect")
    .attr("width", width)
    .attr("height", height)
    .attr("fill", "transparent")
    .on("mousemove", (event) => {
      const [mx] = d3.pointer(event);
      const hoveredYear = Math.round(yearScale.invert(mx));

      if (hoveredYear < startYear || hoveredYear > endYear) {
        hoverLine.style("opacity", 0);
        tooltip.style("opacity", 0);
        return;
      }

      const mainPoint = mainTrend.find(d => d.year === hoveredYear);
      const compPoint = comparisonGenre
        ? compTrend.find(d => d.year === hoveredYear)
        : null;

      if (!mainPoint) {
        hoverLine.style("opacity", 0);
        tooltip.style("opacity", 0);
        return;
      }

      hoverLine
        .attr("x1", yearScale(hoveredYear))
        .attr("x2", yearScale(hoveredYear))
        .attr("y1", 0)
        .attr("y2", height)
        .style("opacity", 1);

      // MAIN GENRE CARD
      tooltipMain
        .html(`
          <b style="color:#1DB954">${_lastGenreName}</b><br>
          Year: ${hoveredYear}<br>
          Popularity: ${mainPoint.avg_popularity}
        `)
        .style("opacity", 1);

      // COMPARISON GENRE CARD 
      if (compPoint) {
        tooltipCompare
          .html(`
            <b style="color:#BBBBBB">${comparisonGenre.genre}</b><br>
            Year: ${hoveredYear}<br>
            Popularity: ${compPoint.avg_popularity}
          `)
          .style("opacity", 1);
      } else {
        tooltipCompare.style("opacity", 0);
      }


    const [tx, ty] = d3.pointer(event, container.node());

    // Position MAIN card
    tooltipMain
      .style("left", `${tx + 25}px`)
      .style("top", `${ty - 10}px`);

    // Position COMPARISON card – directly below main
    tooltipCompare
      .style("left", `${tx + 25}px`)
      .style("top", `${ty + 60}px`);

    })

    .on("mouseout", () => {
      hoverLine.style("opacity", 0);

      // HIDE BOTH TOOLTIP CARDS
      tooltipMain.style("opacity", 0);
      tooltipCompare.style("opacity", 0);
    });


  _animateLines = false; // disable animation after draw
}

//  SLIDER CONTROLLER — NO ANIMATION
function initializeSliderController() {
  if (!_lastGenreData) return;

  const start = document.getElementById("startYearSlider");
  const end = document.getElementById("endYearSlider");

  const startDisplay = document.getElementById("startYearDisplay");
  const endDisplay = document.getElementById("endYearDisplay");

  const updateSliderFill = slider => {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const val = Number(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.setProperty("--range-progress", pct + "%");
  };

  const update = () => {
    let s = parseInt(start.value);
    let e = parseInt(end.value);

    if (s > e) {
      e = s;
      end.value = e;
    }

    startDisplay.textContent = s;
    endDisplay.textContent = e;

    _animateLines = false; // NO animation for slider changes

    let compareObj = null;
    const compareName = document.getElementById("comparisonDropdown")?.value;

    if (compareName && compareName !== "none") {
      compareObj = getGenreTrendByName(compareName);
    }

    refreshPopularityCurve(compareObj);

    updateSliderFill(start);
    updateSliderFill(end);
  };

  start.oninput = update;
  end.oninput = update;

  update();
  updateSliderFill(start);
  updateSliderFill(end);
}
