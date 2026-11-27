from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///flashcards.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


class Flashcard(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    term = db.Column(db.String(100), nullable=False)
    definition = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False, default="General")
    learned = db.Column(db.Boolean, default=False)


def add_sample_cards():
    if Flashcard.query.count() == 0:
        samples = [
            ("HTML", "The language used to structure content on a web page.", "Frontend"),
            ("CSS", "The language used to style and arrange web pages.", "Frontend"),
            ("JavaScript", "A programming language that adds interaction to websites.", "Frontend"),
            ("Python", "A readable, general-purpose programming language.", "Programming"),
            ("SQL", "A language used to store, read and manage relational data.", "Database"),
            ("API", "A way for two software applications to communicate.", "Backend"),
            ("React", "A JavaScript library for building user interfaces.", "Frontend"),
            ("Node.js", "An environment for running JavaScript outside the browser.", "Backend"),
            ("Database", "An organized collection of information stored for easy access.", "Database"),
            ("Git", "A version control tool used to track code changes.", "Tools"),
            ("Function", "A reusable block of code that performs a task.", "Programming"),
            ("Loop", "A programming structure that repeats a set of instructions.", "Programming"),
        ]
        for term, definition, category in samples:
            db.session.add(Flashcard(term=term, definition=definition, category=category))
        db.session.commit()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/cards", methods=["GET"])
def get_cards():
    search = request.args.get("search", "").strip()
    category = request.args.get("category", "").strip()

    query = Flashcard.query
    if search:
        query = query.filter(
            db.or_(
                Flashcard.term.ilike(f"%{search}%"),
                Flashcard.definition.ilike(f"%{search}%")
            )
        )
    if category and category != "All":
        query = query.filter_by(category=category)

    cards = query.order_by(Flashcard.id.desc()).all()
    return jsonify([{
        "id": card.id,
        "term": card.term,
        "definition": card.definition,
        "category": card.category,
        "learned": card.learned
    } for card in cards])


@app.route("/api/cards", methods=["POST"])
def create_card():
    data = request.get_json() or {}
    term = data.get("term", "").strip()
    definition = data.get("definition", "").strip()
    category = data.get("category", "General").strip() or "General"

    if not term or not definition:
        return jsonify({"error": "Please enter both a term and its definition."}), 400

    card = Flashcard(term=term, definition=definition, category=category)
    db.session.add(card)
    db.session.commit()
    return jsonify({"message": "Flashcard added.", "id": card.id}), 201


@app.route("/api/cards/<int:card_id>", methods=["PUT"])
def update_card(card_id):
    card = db.session.get(Flashcard, card_id)
    if card is None:
        return jsonify({"error": "Flashcard not found."}), 404

    data = request.get_json() or {}
    if "term" in data:
        card.term = data["term"].strip()
    if "definition" in data:
        card.definition = data["definition"].strip()
    if "category" in data:
        card.category = data["category"].strip() or "General"
    if "learned" in data:
        card.learned = bool(data["learned"])

    if not card.term or not card.definition:
        return jsonify({"error": "Term and definition cannot be empty."}), 400

    db.session.commit()
    return jsonify({"message": "Flashcard updated."})


@app.route("/api/cards/<int:card_id>", methods=["DELETE"])
def delete_card(card_id):
    card = db.session.get(Flashcard, card_id)
    if card is None:
        return jsonify({"error": "Flashcard not found."}), 404

    db.session.delete(card)
    db.session.commit()
    return jsonify({"message": "Flashcard deleted."})


@app.route("/api/stats")
def get_stats():
    total = Flashcard.query.count()
    learned = Flashcard.query.filter_by(learned=True).count()
    return jsonify({
        "total": total,
        "learned": learned,
        "remaining": total - learned
    })


with app.app_context():
    db.create_all()
    add_sample_cards()


if __name__ == "__main__":
    app.run(debug=True)
