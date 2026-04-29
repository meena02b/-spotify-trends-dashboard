window.addEventListener("load", async () => {
  try {
    const response = await fetch("data/sample_data.json"); 
    const sampleData = await response.json();

    console.log("Loaded sample_data.json successfully");
    drawBubbleMap(sampleData); 
  } catch (err) {
    console.error("Critical error loading sample_data.json:", err);

    const fallback = {
      genres: Array.from({ length: 5 }, (_, i) => ({
        genre: `Fallback ${i + 1}`,
        top_artists: []
      }))
    };
    drawBubbleMap(fallback);
  }
});


