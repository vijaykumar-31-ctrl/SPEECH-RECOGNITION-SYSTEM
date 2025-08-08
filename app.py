from flask import Flask, render_template, request, jsonify
import os
from datetime import datetime

app = Flask(__name__)

SAVE_DIR = "saved_notes"
os.makedirs(SAVE_DIR, exist_ok=True)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/save_note", methods=["POST"])
def save_note():
    data = request.get_json() or {}
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"status":"error","message":"Empty text"}), 400
    fname = datetime.now().strftime("note_%Y%m%d_%H%M%S.txt")
    path = os.path.join(SAVE_DIR, fname)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return jsonify({"status":"ok","file": fname})

if __name__ == "__main__":
    # run on localhost so Chrome allows mic
    app.run(debug=True, host="127.0.0.1", port=5000)
