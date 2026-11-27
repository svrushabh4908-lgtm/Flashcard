const cardsContainer = document.getElementById("cards-container");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const cardForm = document.getElementById("card-form");
const formMessage = document.getElementById("form-message");

let cards = [];

async function loadCards() {
    const search = encodeURIComponent(searchInput.value.trim());
    const category = encodeURIComponent(categoryFilter.value);
    const response = await fetch(`/api/cards?search=${search}&category=${category}`);
    cards = await response.json();
    showCards();
    loadStats();
}

function showCards() {
    cardsContainer.innerHTML = "";
    document.getElementById("empty-state").classList.toggle("hidden", cards.length !== 0);

    cards.forEach((card, index) => {
        const article = document.createElement("article");
        article.className = "flashcard";
        article.tabIndex = 0;
        article.setAttribute("aria-label", `Flashcard for ${card.term}. Click to flip.`);
        article.innerHTML = `
            <div class="card-inner">
                <div class="card-face card-front">
                    <div class="card-top">
                        <span class="category-pill">${safeText(card.category)}</span>
                        <span class="card-number">CARD ${String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <div>
                        <h3>${safeText(card.term)}</h3>
                        <p>Do you know what this means?</p>
                    </div>
                    <span class="flip-hint">↻ Click to reveal definition</span>
                </div>
                <div class="card-face card-back">
                    <div class="card-top">
                        <span class="category-pill">DEFINITION</span>
                        <span class="card-number">↻ FLIP BACK</span>
                    </div>
                    <p>${safeText(card.definition)}</p>
                    <div class="card-actions">
                        <button class="tiny-btn ${card.learned ? "learned" : ""}" data-action="learn">${card.learned ? "✓ Learned" : "Mark learned"}</button>
                        <button class="tiny-btn delete" data-action="delete">Delete</button>
                    </div>
                </div>
            </div>`;

        article.addEventListener("click", (event) => {
            const action = event.target.dataset.action;
            if (action === "learn") {
                event.stopPropagation();
                markLearned(card);
            } else if (action === "delete") {
                event.stopPropagation();
                removeCard(card.id);
            } else {
                article.classList.toggle("flipped");
            }
        });
        article.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                article.classList.toggle("flipped");
            }
        });
        cardsContainer.appendChild(article);
    });
}

function safeText(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#039;"
    })[character]);
}

async function loadStats() {
    const response = await fetch("/api/stats");
    const stats = await response.json();
    document.getElementById("total-count").textContent = stats.total;
    document.getElementById("learned-count").textContent = stats.learned;
    document.getElementById("remaining-count").textContent = stats.remaining;
}

async function markLearned(card) {
    const response = await fetch(`/api/cards/${card.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ learned: !card.learned })
    });
    if (response.ok) loadCards();
}

async function removeCard(id) {
    if (!confirm("Delete this flashcard?")) return;
    const response = await fetch(`/api/cards/${id}`, { method: "DELETE" });
    if (response.ok) loadCards();
}

document.getElementById("show-form-btn").addEventListener("click", () => {
    cardForm.classList.remove("hidden");
    document.getElementById("term-input").focus();
});
document.getElementById("close-form-btn").addEventListener("click", () => cardForm.classList.add("hidden"));

cardForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const newCard = {
        term: document.getElementById("term-input").value.trim(),
        definition: document.getElementById("definition-input").value.trim(),
        category: document.getElementById("category-input").value
    };

    const response = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCard)
    });
    const result = await response.json();

    if (!response.ok) {
        formMessage.textContent = result.error || "Could not save the card.";
        return;
    }

    cardForm.reset();
    formMessage.textContent = "Card saved!";
    setTimeout(() => {
        formMessage.textContent = "";
        cardForm.classList.add("hidden");
    }, 900);
    loadCards();
});

searchInput.addEventListener("input", loadCards);
categoryFilter.addEventListener("change", loadCards);

loadCards();
