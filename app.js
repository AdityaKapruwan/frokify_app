const API_URL = "https://forkify-api.jonas.io/api/v2/recipes";
const FEATURED_ID = "5ed6604591c37cdc054bc886";

const state = {
  recipe: null,
  results: [],
  bookmarks: JSON.parse(localStorage.getItem("recipe-bookmarks") || "[]"),
  servings: 1,
};

const elements = {
  form: document.querySelector("#searchForm"),
  input: document.querySelector("#searchInput"),
  results: document.querySelector("#results"),
  resultCount: document.querySelector("#resultCount"),
  recipeCard: document.querySelector("#recipeCard"),
  bookmarks: document.querySelector("#bookmarks"),
  clearBookmarks: document.querySelector("#clearBookmarks"),
  quickSearches: document.querySelector(".quick-searches"),
};

function saveBookmarks() {
  localStorage.setItem("recipe-bookmarks", JSON.stringify(state.bookmarks));
}

function formatQuantity(quantity) {
  if (!quantity) return "";
  const rounded = Math.round(quantity * 100) / 100;
  return Number.isInteger(rounded) ? rounded : rounded.toFixed(2).replace(/0$/, "");
}

function showMessage(target, message) {
  target.innerHTML = `<div class="message">${message}</div>`;
}

function getRecipeSummary(recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    publisher: recipe.publisher,
    image_url: recipe.image_url,
  };
}

async function requestJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The recipe service did not respond.");
  const data = await response.json();
  if (data.status !== "success") throw new Error("No recipe data was returned.");
  return data.data;
}

function renderResults() {
  if (!state.results.length) {
    showMessage(elements.results, "Search for a dish to see recipe ideas here.");
    elements.resultCount.textContent = "Ready";
    return;
  }

  elements.resultCount.textContent = `${state.results.length} found`;
  elements.results.innerHTML = state.results
    .map(
      (recipe) => `
        <button class="recipe-list-button" type="button" data-id="${recipe.id}">
          <img src="${recipe.image_url}" alt="${recipe.title}" loading="lazy" />
          <span>
            <strong>${recipe.title}</strong>
            <span class="publisher">${recipe.publisher}</span>
          </span>
        </button>
      `
    )
    .join("");
}

function renderBookmarks() {
  if (!state.bookmarks.length) {
    showMessage(elements.bookmarks, "Saved recipes will stay here in this browser.");
    return;
  }

  elements.bookmarks.innerHTML = state.bookmarks
    .map(
      (recipe) => `
        <button class="bookmark-button" type="button" data-id="${recipe.id}">
          <img src="${recipe.image_url}" alt="${recipe.title}" loading="lazy" />
          <span>
            <strong>${recipe.title}</strong>
            <span class="publisher">${recipe.publisher}</span>
          </span>
        </button>
      `
    )
    .join("");
}

function renderRecipe() {
  const recipe = state.recipe;
  if (!recipe) return;

  const isBookmarked = state.bookmarks.some((bookmark) => bookmark.id === recipe.id);
  const servingsRatio = state.servings / recipe.servings;
  const ingredients = recipe.ingredients
    .map((ingredient) => {
      const quantity = formatQuantity(ingredient.quantity * servingsRatio);
      const description = [ingredient.unit, ingredient.description].filter(Boolean).join(" ");
      return `
        <li class="ingredient">
          <strong>${quantity || "As needed"}</strong>
          <span>${description}</span>
        </li>
      `;
    })
    .join("");

  elements.recipeCard.innerHTML = `
    <article>
      <header class="hero" style="--recipe-image: url('${recipe.image_url}')">
        <div class="hero-content">
          <p class="eyebrow">${recipe.publisher}</p>
          <h2 class="recipe-title">${recipe.title}</h2>
          <div class="recipe-actions">
            <button class="bookmark-toggle" type="button" id="bookmarkToggle">
              ${isBookmarked ? "Saved" : "Save recipe"}
            </button>
          </div>
        </div>
      </header>

      <div class="recipe-body">
        <div>
          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-value">${recipe.cooking_time} min</span>
              <span class="meta-label">Cook time</span>
            </div>
            <div class="meta-item">
              <span class="meta-value">${state.servings}</span>
              <span class="meta-label">Servings</span>
            </div>
            <div class="meta-item servings-control">
              <button type="button" id="decreaseServings" aria-label="Decrease servings">-</button>
              <button type="button" id="increaseServings" aria-label="Increase servings">+</button>
            </div>
          </div>

          <h3 class="ingredients-title">Ingredients</h3>
          <ul class="ingredient-list">${ingredients}</ul>
        </div>

        <div class="side-stack">
          <div class="directions-box">
            <h3>Directions</h3>
            <p class="recipe-note">
              The API provides ingredients and the original cooking source. Open the source for the full method.
            </p>
            <a class="primary-button" href="${recipe.source_url}" target="_blank" rel="noreferrer">
              Open source
            </a>
          </div>
          <div class="directions-box">
            <h3>Smart prep</h3>
            <p class="recipe-note">
              Adjust servings before shopping so ingredient amounts match the people you are feeding.
            </p>
          </div>
        </div>
      </div>
    </article>
  `;
}

async function loadRecipe(id) {
  elements.recipeCard.innerHTML = `
    <div class="empty-state">
      <p class="eyebrow">Recipe details</p>
      <h2>Loading recipe...</h2>
      <p>Gathering ingredients and source details.</p>
    </div>
  `;

  try {
    const data = await requestJson(`${API_URL}/${id}`);
    state.recipe = data.recipe;
    state.servings = data.recipe.servings;
    renderRecipe();
  } catch (error) {
    elements.recipeCard.innerHTML = `
      <div class="empty-state">
        <p class="eyebrow">Could not load</p>
        <h2>Recipe unavailable</h2>
        <p>${error.message}</p>
      </div>
    `;
  }
}

async function searchRecipes(query) {
  showMessage(elements.results, "Searching recipes...");
  elements.resultCount.textContent = "Searching";

  try {
    const data = await requestJson(`${API_URL}?search=${encodeURIComponent(query)}`);
    state.results = data.recipes;
    renderResults();
  } catch (error) {
    state.results = [];
    elements.resultCount.textContent = "No results";
    showMessage(elements.results, "No recipes found. Try pizza, pasta, chicken, or salad.");
  }
}

function toggleBookmark() {
  if (!state.recipe) return;

  const existingIndex = state.bookmarks.findIndex((bookmark) => bookmark.id === state.recipe.id);
  if (existingIndex >= 0) {
    state.bookmarks.splice(existingIndex, 1);
  } else {
    state.bookmarks.unshift(getRecipeSummary(state.recipe));
  }

  saveBookmarks();
  renderBookmarks();
  renderRecipe();
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = elements.input.value.trim();
  if (query) searchRecipes(query);
});

elements.quickSearches.addEventListener("click", (event) => {
  const button = event.target.closest("[data-query]");
  if (!button) return;
  elements.input.value = button.dataset.query;
  searchRecipes(button.dataset.query);
});

elements.results.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;
  loadRecipe(button.dataset.id);
});

elements.bookmarks.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;
  loadRecipe(button.dataset.id);
});

elements.recipeCard.addEventListener("click", (event) => {
  if (event.target.closest("#bookmarkToggle")) toggleBookmark();
  if (event.target.closest("#increaseServings")) {
    state.servings += 1;
    renderRecipe();
  }
  if (event.target.closest("#decreaseServings")) {
    state.servings = Math.max(1, state.servings - 1);
    renderRecipe();
  }
});

elements.clearBookmarks.addEventListener("click", () => {
  state.bookmarks = [];
  saveBookmarks();
  renderBookmarks();
  renderRecipe();
});

renderBookmarks();
renderResults();
loadRecipe(FEATURED_ID);
