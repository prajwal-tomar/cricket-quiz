# STUMPED — Cricket Trivia Quiz

A fast, mobile-friendly cricket trivia game: **10 multiple-choice questions**, a **15-second timer** per question, live score tracking, green/red answer feedback, and a final results screen.

## Play

Open `index.html` in a browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080).

## Features

- 10 cricket questions across World Cup, records, rules, and more
- 15-second countdown with an urgent pulse in the final seconds
- Immediate correct (green) / incorrect (red) feedback
- Score tracking during play and a breakdown on the results screen
- Clean, responsive UI tuned for phones and desktops

## Files

| File | Role |
| --- | --- |
| `index.html` | App structure and screens |
| `styles.css` | Layout and visual design |
| `questions.js` | Question bank |
| `app.js` | Timer, scoring, and navigation logic |
