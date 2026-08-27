const themeToggle = document.querySelector(".theme-toggle");
const { createClient } = window.supabase;
const client = createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
});

async function loadPublishedPosts() {
  const { data, error } = await client
    .from("posts")
    .select("topic, description, photo_url, photo_urls, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load published posts:", error.message);
    return;
  }

  const postGrid = document.querySelector(".post-grid");
  data.forEach((post) => {
    const article = document.createElement("article");
    article.className = "post-card";
    const photoUrls = Array.isArray(post.photo_urls) && post.photo_urls.length
      ? post.photo_urls
      : post.photo_url
        ? [post.photo_url]
        : [];
    article.innerHTML = `
      <div class="post-gallery"></div>
      <div class="post-content">
        <p class="post-date">${new Date(post.created_at).toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric" })}</p>
        <h3></h3>
        <p></p>
        <a class="read-more" href="#latest">Read story <span>→</span></a>
      </div>
    `;
    const gallery = article.querySelector(".post-gallery");
    if (photoUrls.length) {
      photoUrls.forEach((url) => {
        const image = document.createElement("img");
        image.src = url;
        image.alt = post.topic;
        gallery.append(image);
      });
    } else {
      gallery.classList.add("no-photo");
    }
    article.querySelector("h3").textContent = post.topic;
    article.querySelector(".post-content > p:last-of-type").textContent = post.description;
    postGrid.prepend(article);
  });

  document.querySelector(".post-count").textContent = `${data.length + 3} stories`;
}

loadPublishedPosts();
