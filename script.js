const apiKey = ""; // TMDB API anahtarı

const resultDiv = document.getElementById("result");
const btnSuggest = document.getElementById("btnSuggest");
const typeSelect = document.getElementById("typeSelect");


let genreMap = { movie: {}, tv: {} };


async function loadGenres() {
  for (const type of ["movie", "tv"]) {
    const url = `https://api.themoviedb.org/3/genre/${type}/list?api_key=${apiKey}&language=tr-TR`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.genres) {
      genreMap[type] = {};
      data.genres.forEach(g => {
        genreMap[type][g.id] = g.name;
      });
    }
  }
}

async function getRandomSuggestion() {
  resultDiv.innerHTML = "<p>Yükleniyor...</p>";
  const type = typeSelect.value; // movie veya tv

  try {
    // Popüler içerikler 500 sayfa 
    const firstPageUrl = `https://api.themoviedb.org/3/${type}/popular?api_key=${apiKey}&language=tr-TR&page=1`;
    const firstPageRes = await fetch(firstPageUrl);
    const firstPageData = await firstPageRes.json();

    if (!firstPageData.total_pages) {
      resultDiv.innerHTML = "<p>Öneri bulunamadı.</p>";
      return;
    }

    const totalPages = Math.min(firstPageData.total_pages, 500); 

    // Rastgele sayfa seç
    const randomPage = Math.floor(Math.random() * totalPages) + 1;

   
    const pageUrl = `https://api.themoviedb.org/3/${type}/popular?api_key=${apiKey}&language=tr-TR&page=${randomPage}`;
    const pageRes = await fetch(pageUrl);
    const pageData = await pageRes.json();

    if (!pageData.results || pageData.results.length === 0) {
      resultDiv.innerHTML = "<p>Öneri bulunamadı.</p>";
      return;
    }

    // Rastgele içerik seç
    const randomIndex = Math.floor(Math.random() * pageData.results.length);
    const item = pageData.results[randomIndex];

    // Detayları çek
    const detailUrl = `https://api.themoviedb.org/3/${type}/${item.id}?api_key=${apiKey}&language=tr-TR`;
    const detailRes = await fetch(detailUrl);
    const detailData = await detailRes.json();

    
    const genreNames = (detailData.genres || []).map(g => g.name);
    const genresString = genreNames.join(", ") || "Bilinmiyor";

    const runtime = type === "movie" 
      ? (detailData.runtime ? detailData.runtime + " dakika" : "Bilinmiyor")
      : (detailData.episode_run_time && detailData.episode_run_time.length > 0 
          ? detailData.episode_run_time[0] + " dakika (bölüm)" 
          : "Bilinmiyor");

    // Yaş sınırı 
    let ageRating = "Bilinmiyor";
    if (type === "movie") {
      const ratingUrl = `https://api.themoviedb.org/3/movie/${item.id}/release_dates?api_key=${apiKey}`;
      const ratingRes = await fetch(ratingUrl);
      const ratingData = await ratingRes.json();
      if (ratingData.results) {
        const trRelease = ratingData.results.find(r => r.iso_3166_1 === "TR");
        if (trRelease && trRelease.release_dates.length > 0) {
          ageRating = trRelease.release_dates[0].certification || "Bilinmiyor";
        }
      }
    } else if (type === "tv") {
      const ratingUrl = `https://api.themoviedb.org/3/tv/${item.id}/content_ratings?api_key=${apiKey}`;
      const ratingRes = await fetch(ratingUrl);
      const ratingData = await ratingRes.json();
      if (ratingData.results) {
        const trRating = ratingData.results.find(r => r.iso_3166_1 === "TR");
        if (trRating) {
          ageRating = trRating.rating || "Bilinmiyor";
        }
      }
    }

    const title = type === "movie" ? detailData.title : detailData.name;
    const year = type === "movie" ? (detailData.release_date || "").slice(0,4) : (detailData.first_air_date || "").slice(0,4);
    const poster = detailData.poster_path ? `https://image.tmdb.org/t/p/w300${detailData.poster_path}` : "";

    const overview = detailData.overview || "Açıklama yok.";
    const rating = detailData.vote_average || "Bilinmiyor";

    resultDiv.innerHTML = `
      <h2>${title} (${year})</h2>
      ${poster ? `<img src="${poster}" alt="Poster" />` : ""}
      <p><strong>Tür:</strong> ${genresString}</p>
      <p><strong>Yaş Sınırı:</strong> ${ageRating}</p>
      <p><strong>Süre:</strong> ${runtime}</p>
      <p><strong>IMDb Puanı:</strong> ${rating}</p>
      <p>${overview}</p>
      <a href="https://www.themoviedb.org/${type}/${item.id}" target="_blank">Detaylar için tıklayın</a>
    `;

  } catch (error) {
    console.error(error);
    resultDiv.innerHTML = "<p>Bir hata oluştu. Lütfen tekrar deneyin.</p>";
  }
}


window.addEventListener("DOMContentLoaded", async () => {
  await loadGenres();
  btnSuggest.addEventListener("click", getRandomSuggestion);
});
