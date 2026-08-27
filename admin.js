const { createClient } = window.supabase;
const client = createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
const loginForm = document.querySelector("#login-form");
const adminForm = document.querySelector("#admin-form");
const loginMessage = document.querySelector("#login-message");
const postMessage = document.querySelector("#post-message");

function setSignedIn(user) {
  loginForm.classList.toggle("hidden", Boolean(user));
  adminForm.classList.toggle("hidden", !user);
  document.querySelector("#admin-title").textContent = user ? "Add a new post" : "Sign in";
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

  const { error } = await client.from("posts").insert({
    user_id: user.id,
    topic: document.querySelector("#topic").value.trim(),
    description: document.querySelector("#description").value.trim(),
    photo_url: photoUrls[0] || null,
    photo_urls: photoUrls,
  });
  postMessage.textContent = error ? error.message : "Your story was published!";
  if (!error) adminForm.reset();
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  await client.auth.signOut();
  setSignedIn(null);
});
