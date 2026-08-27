const { createClient } = window.supabase;
const client = createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
const loginForm = document.querySelector("#login-form");
const adminForm = document.querySelector("#admin-form");
const loginMessage = document.querySelector("#login-message");
const postMessage = document.querySelector("#post-message");
const adminPosts = document.querySelector("#admin-posts");
const adminPostList = document.querySelector("#admin-post-list");
const cancelEdit = document.querySelector("#cancel-edit");
let editingPostId = null;

function setSignedIn(user) {
  loginForm.classList.toggle("hidden", Boolean(user));
  adminForm.classList.toggle("hidden", !user);
  document.querySelector("#admin-title").textContent = user ? "Add a new post" : "Sign in";
  adminPosts.classList.toggle("hidden", !user);
  if (user) loadAdminPosts(user.id);
}

async function loadAdminPosts(userId) {
  const { data, error } = await client
    .from("posts")
    .select("id, topic, description, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) {
    adminPostList.textContent = error.message;
    return;
  }
  adminPostList.innerHTML = data.map((post) => `
    <div class="admin-post-row">
      <div><strong></strong><small></small></div>
      <button class="text-button edit-post" type="button" data-id="${post.id}">Edit</button>
    </div>
  `).join("");
  data.forEach((post, index) => {
    const row = adminPostList.children[index];
    row.querySelector("strong").textContent = post.topic;
    row.querySelector("small").textContent = new Date(post.created_at).toLocaleDateString();
    row.querySelector(".edit-post").addEventListener("click", () => startEditing(post));
  });
}

function startEditing(post) {
  editingPostId = post.id;
  document.querySelector("#topic").value = post.topic;
  document.querySelector("#description").value = post.description;
  document.querySelector("#admin-title").textContent = "Edit post";
  document.querySelector("#admin-form button[type='submit']").innerHTML = "Save changes <span>→</span>";
  cancelEdit.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function stopEditing() {
  editingPostId = null;
  adminForm.reset();
  document.querySelector("#admin-title").textContent = "Add a new post";
  document.querySelector("#admin-form button[type='submit']").innerHTML = "Publish post <span>→</span>";
  cancelEdit.classList.add("hidden");
}

client.auth.getSession().then(({ data: { session } }) => setSignedIn(session?.user));

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { error } = await client.auth.signInWithPassword({
    email: document.querySelector("#email").value,
    password: document.querySelector("#password").value,
  });
  loginMessage.textContent = error ? error.message : "";
  if (!error) setSignedIn((await client.auth.getUser()).data.user);
});

adminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return;
  const files = [...document.querySelector("#photo").files];
  const photoUrls = [];

  for (const file of files) {
    const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
    const { error } = await client.storage.from("post-photos").upload(path, file);
    if (error) {
      postMessage.textContent = error.message;
      return;
    }
    photoUrls.push(client.storage.from("post-photos").getPublicUrl(path).data.publicUrl);
  }

  const postData = {
    topic: document.querySelector("#topic").value.trim(),
    description: document.querySelector("#description").value.trim(),
  };
  if (!editingPostId) {
    Object.assign(postData, { user_id: user.id, photo_url: photoUrls[0] || null, photo_urls: photoUrls });
  } else if (photoUrls.length) {
    Object.assign(postData, { photo_url: photoUrls[0], photo_urls: photoUrls });
  }
  const wasEditing = Boolean(editingPostId);
  const { error } = wasEditing
    ? await client.from("posts").update(postData).eq("id", editingPostId).eq("user_id", user.id)
    : await client.from("posts").insert(postData);
  postMessage.textContent = error ? error.message : wasEditing ? "Your story was updated!" : "Your story was published!";
  if (!error) {
    stopEditing();
    loadAdminPosts(user.id);
  }
});

cancelEdit.addEventListener("click", stopEditing);

document.querySelector("#sign-out").addEventListener("click", async () => {
  await client.auth.signOut();
  stopEditing();
  setSignedIn(null);
});
