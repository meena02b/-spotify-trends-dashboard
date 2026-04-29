# Analyzing Musical Trends on Spotify
This project investigates how musical genres evolve over time using artist-level data from the Spotify Web API. Due to recent API deprecations, we shifted from audio-feature analysis to exploring marketing-oriented metrics such as artist popularity, follower engagement, genre concentration, and long-term popularity trends. Our goal is to provide an interactive, data-driven view into how genres grow, decline, and compete on Spotify.

## Code vs. Libraries  
- **Custom JS Scripts**
    - `bubble_map.js` – Genre bubble map
    - `efficiency_map.js` – Influence efficiency map  
    - `gci.js` – Genre concentration index 
    - `industry_averages.js` – Supporting calculations for GCI
    - `main.js` – Initialization and event handling  
    - `popularity_compare.js` – Comparison logic for popularity curve
    - `popularity_curve.js` – Popularity curve visualization
    - `sample_data.js` – Data collection and genre filtering logic

- **Libraries**
    - [Spotify Web API](https://developer.spotify.com/documentation/web-api) – Data source 

## Project Links
- [Project Website](https://dataviscourse2025.github.io/final-project-treblemakers/)
- [Screencast Video](https://youtu.be/93Bo9WEG_w0?si=36QsBdqe6p8HHmXw)
- [GitHub Repo](https://github.com/dataviscourse2025/final-project-treblemakers)

## Data
All data was collected through the Spotify Web API using endpoints available to new developer applications:

- **/v1/search** – to retrieve artists by genre
- **/v1/artists/{id}** – to collect metadata such as artist popularity and follower counts

Since Spotify deprecated several discovery endpoints, we implemented our own genre-matching and subgenre-expansion logic to build consistent 50-artist datasets per genre.

A curated sample dataset (sample_data.json) was created to validate early prototypes, containing 10 diverse genres: K-Pop, Rock, Latin, R&B, Metal, Country, Pop, EDM, Jazz, and Hip-Hop.

## Features 
- Genre Bubble Map
    An interactive overview where each genre is displayed as a clickable bubble. Selecting a bubble opens a detailed genre dashboard.

- Top 10 Artists
    When a genre bubble is selected, a modal window opens with a series of visualizations, but first listing the top 10 artists for that genre. 

- Genre Concentration Index (GCI)
    A custom metric visualized through a horizontal bar chart that shows whether a genre is dominated by a few stars or more evenly distributed.

- Influence Efficiency Map
    A scatterplot that compares artist popularity and follower engagement using a log-scaled axis. Quadrant overlays and a detail dashboard help users understand how efficiently artists convert visibility into an engaged audience.

- Popularity Curve Dashboard
    An interactive temporal visualization showing the average yearly popularity of a genre from 2010 to 2025, with options to compare two genres side by side.

## Non-Obvious Features
The interface includes several interactive behaviors that may not be immediately apparent:

- Clickable ROI Quadrants (Influence Efficiency Map)
    Clicking any quadrant opens a detailed dashboard summarizing artists in that tier.
- Zoom and Pan (Influence Efficiency Map)
    Users can zoom and click-drag to pan, allowing closer inspection of crowded regions.
- Artist Examples on Hover (Genre Concentration Index)
    Hovering over a bar reveals sample artists from that dominance tier.
