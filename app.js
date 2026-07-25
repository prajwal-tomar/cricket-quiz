(() => {
  const TIMER_SECONDS = 15;
  const FEEDBACK_MS = 1100;
  const CIRCUMFERENCE = 2 * Math.PI * 20;

  const screens = {
    start: document.getElementById("screen-start"),
    quiz: document.getElementById("screen-quiz"),
    results: document.getElementById("screen-results"),
  };

  const els = {
    startBtn: document.getElementById("btn-start"),
    restartBtn: document.getElementById("btn-restart"),
    progressLabel: document.getElementById("progress-label"),
    scoreLabel: document.getElementById("score-label"),
    progressFill: document.getElementById("progress-fill"),
    timer: document.getElementById("timer"),
    timerRing: document.getElementById("timer-ring"),
    timerCount: document.getElementById("timer-count"),
    categoryLabel: document.getElementById("category-label"),
    questionText: document.getElementById("question-text"),
    options: document.getElementById("options"),
    finalScore: document.getElementById("final-score"),
    resultsTitle: document.getElementById("results-title"),
    resultsMessage: document.getElementById("results-message"),
    resultsBreakdown: document.getElementById("results-breakdown"),
  };

  const state = {
    index: 0,
    score: 0,
    answers: [],
    locked: false,
    remaining: TIMER_SECONDS,
    timerId: null,
    rafId: null,
    startedAt: 0,
  };

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      const active = key === name;
      el.classList.toggle("is-active", active);
      el.hidden = !active;
    });
  }

  function clearTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function updateTimerVisual(secondsLeft) {
    const clamped = Math.max(0, secondsLeft);
    const display = Math.ceil(clamped);
    els.timerCount.textContent = String(display);

    const progress = clamped / TIMER_SECONDS;
    els.timerRing.style.strokeDasharray = String(CIRCUMFERENCE);
    els.timerRing.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress));

    els.timer.classList.toggle("is-urgent", display <= 5 && display > 0);
  }

  function startTimer() {
    clearTimers();
    state.remaining = TIMER_SECONDS;
    state.startedAt = performance.now();
    updateTimerVisual(TIMER_SECONDS);

    const tick = (now) => {
      if (state.locked) return;
      const elapsed = (now - state.startedAt) / 1000;
      const left = Math.max(0, TIMER_SECONDS - elapsed);
      state.remaining = left;
      updateTimerVisual(left);

      if (left <= 0) {
        handleTimeout();
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }

  function renderQuestion() {
    const q = QUESTIONS[state.index];
    const total = QUESTIONS.length;

    els.progressLabel.textContent = `${state.index + 1} / ${total}`;
    els.scoreLabel.textContent = `Score: ${state.score}`;
    els.progressFill.style.width = `${((state.index + 1) / total) * 100}%`;
    els.categoryLabel.textContent = q.category;
    els.questionText.textContent = q.question;

    // Retrigger question animation
    els.questionText.style.animation = "none";
    void els.questionText.offsetWidth;
    els.questionText.style.animation = "";

    els.options.innerHTML = "";
    q.options.forEach((label, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.textContent = label;
      btn.dataset.index = String(i);
      btn.addEventListener("click", () => selectAnswer(i));
      els.options.appendChild(btn);
    });

    state.locked = false;
    startTimer();
  }

  function selectAnswer(selectedIndex) {
    if (state.locked) return;
    state.locked = true;
    clearTimers();

    const q = QUESTIONS[state.index];
    const correct = selectedIndex === q.answer;
    if (correct) state.score += 1;

    state.answers.push({
      question: q.question,
      selected: selectedIndex,
      correctIndex: q.answer,
      isCorrect: correct,
      timedOut: false,
    });

    paintFeedback(selectedIndex, q.answer);
    scheduleNext();
  }

  function handleTimeout() {
    if (state.locked) return;
    state.locked = true;
    clearTimers();
    updateTimerVisual(0);

    const q = QUESTIONS[state.index];
    state.answers.push({
      question: q.question,
      selected: null,
      correctIndex: q.answer,
      isCorrect: false,
      timedOut: true,
    });

    paintFeedback(null, q.answer);
    scheduleNext();
  }

  function paintFeedback(selectedIndex, correctIndex) {
    const buttons = [...els.options.querySelectorAll(".option")];
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.index);
      btn.disabled = true;

      if (idx === correctIndex) {
        btn.classList.add("is-correct");
      } else if (selectedIndex !== null && idx === selectedIndex) {
        btn.classList.add("is-wrong");
      } else {
        btn.classList.add("is-dim");
      }
    });

    els.scoreLabel.textContent = `Score: ${state.score}`;
  }

  function scheduleNext() {
    window.setTimeout(() => {
      if (state.index >= QUESTIONS.length - 1) {
        showResults();
      } else {
        state.index += 1;
        renderQuestion();
      }
    }, FEEDBACK_MS);
  }

  function resultCopy(score) {
    if (score === 10) {
      return {
        title: "Perfect innings",
        message: "Ten from ten. You've got the cricket almanack memorized.",
      };
    }
    if (score >= 8) {
      return {
        title: "Class knock",
        message: "Strong showing — you'd hold your own in any pavilion debate.",
      };
    }
    if (score >= 5) {
      return {
        title: "Solid middle order",
        message: "Respectable score. A bit more nets time and you'll smash it.",
      };
    }
    if (score >= 3) {
      return {
        title: "Needs more nets",
        message: "A few edges, a few misses. Have another crack at it.",
      };
    }
    return {
      title: "Clean bowled",
      message: "Tough outing. Dust off the pads and try again.",
    };
  }

  function showResults() {
    clearTimers();
    showScreen("results");

    const { title, message } = resultCopy(state.score);
    els.resultsTitle.textContent = title;
    els.resultsMessage.textContent = message;
    els.finalScore.textContent = "0";

    // Count-up animation
    const target = state.score;
    const duration = 700;
    const start = performance.now();

    const animateScore = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      els.finalScore.textContent = String(Math.round(eased * target));
      if (t < 1) requestAnimationFrame(animateScore);
    };
    requestAnimationFrame(animateScore);

    els.resultsBreakdown.innerHTML = "";
    state.answers.forEach((entry, i) => {
      const li = document.createElement("li");
      const mark = document.createElement("span");
      mark.className = `mark ${entry.isCorrect ? "mark--yes" : "mark--no"}`;
      mark.textContent = entry.isCorrect ? "✓" : "✗";
      mark.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      const suffix = entry.timedOut
        ? " — timed out"
        : entry.isCorrect
          ? ""
          : " — incorrect";
      text.textContent = `${i + 1}. ${entry.question}${suffix}`;

      li.append(mark, text);
      els.resultsBreakdown.appendChild(li);
    });
  }

  function startQuiz() {
    clearTimers();
    state.index = 0;
    state.score = 0;
    state.answers = [];
    state.locked = false;
    showScreen("quiz");
    renderQuestion();
  }

  els.startBtn.addEventListener("click", startQuiz);
  els.restartBtn.addEventListener("click", startQuiz);

  // Ensure timer ring is sized correctly on load
  els.timerRing.style.strokeDasharray = String(CIRCUMFERENCE);
  els.timerRing.style.strokeDashoffset = "0";
})();
