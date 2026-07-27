import { QUESTIONS } from './questions.js'

const TIMER_SECONDS = 15
const TOTAL = QUESTIONS.length

const app = document.getElementById('app')

/** @type {'start' | 'quiz' | 'feedback' | 'results'} */
let screen = 'start'
let index = 0
let score = 0
let selected = null
let timeLeft = TIMER_SECONDS
let timerId = null
let timedOut = false
/** @type {Array<'correct' | 'wrong' | 'timeout'>} */
let history = []

function clearTimer() {
  if (timerId !== null) {
    clearInterval(timerId)
    timerId = null
  }
}

function startTimer() {
  clearTimer()
  timeLeft = TIMER_SECONDS
  timedOut = false
  timerId = setInterval(() => {
    timeLeft -= 1
    updateTimerUI()
    if (timeLeft <= 0) {
      clearTimer()
      timedOut = true
      selected = null
      history.push('timeout')
      screen = 'feedback'
      render()
    }
  }, 1000)
}

function updateTimerUI() {
  const ring = document.querySelector('[data-timer-ring]')
  const label = document.querySelector('[data-timer-label]')
  if (!ring || !label) return
  const progress = timeLeft / TIMER_SECONDS
  ring.style.setProperty('--progress', String(progress))
  label.textContent = String(timeLeft)
  ring.classList.toggle('urgent', timeLeft <= 5)
}

function startQuiz() {
  index = 0
  score = 0
  selected = null
  history = []
  screen = 'quiz'
  startTimer()
  render()
}

function chooseAnswer(optionIndex) {
  if (screen !== 'quiz') return
  clearTimer()
  selected = optionIndex
  const correct = QUESTIONS[index].correctIndex
  if (optionIndex === correct) {
    score += 1
    history.push('correct')
  } else {
    history.push('wrong')
  }
  screen = 'feedback'
  render()
}

function nextQuestion() {
  if (index >= TOTAL - 1) {
    screen = 'results'
    clearTimer()
    render()
    return
  }
  index += 1
  selected = null
  timedOut = false
  screen = 'quiz'
  startTimer()
  render()
}

function resultCopy(finalScore) {
  if (finalScore === TOTAL) return { title: 'Perfect innings', blurb: 'Ten from ten. Pure class at the crease.' }
  if (finalScore >= 8) return { title: 'Century knock', blurb: 'You read the game like a seasoned opener.' }
  if (finalScore >= 5) return { title: 'Solid middle order', blurb: 'A respectable score — room to accelerate next spell.' }
  if (finalScore >= 3) return { title: 'Early wickets', blurb: 'Tough spell. Dust off and come again.' }
  return { title: 'All out early', blurb: 'Every great batter rebuilds. Have another go.' }
}

function renderStart() {
  return `
    <main class="shell start-shell">
      <div class="atmosphere" aria-hidden="true"></div>
      <div class="start-content">
        <p class="brand">Crease</p>
        <h1 class="headline">Cricket trivia under the clock.</h1>
        <p class="lede">Ten questions. Fifteen seconds each. How long can you stay at the crease?</p>
        <button type="button" class="btn btn-primary" data-action="start">Start quiz</button>
      </div>
      <div class="pitch-visual" aria-hidden="true">
        <div class="pitch-lane"></div>
        <div class="crease-mark crease-mark-a"></div>
        <div class="crease-mark crease-mark-b"></div>
        <div class="ball"></div>
      </div>
    </main>
  `
}

function renderQuiz() {
  const q = QUESTIONS[index]
  const isFeedback = screen === 'feedback'
  const correct = q.correctIndex
  const progressPct = ((index + (isFeedback ? 1 : 0)) / TOTAL) * 100

  const options = q.options
    .map((label, i) => {
      let state = ''
      if (isFeedback) {
        if (i === correct) state = 'correct'
        else if (selected === i) state = 'wrong'
        else state = 'dimmed'
      }
      return `
        <button
          type="button"
          class="option ${state}"
          data-option="${i}"
          ${isFeedback ? 'disabled' : ''}
        >
          <span class="option-key">${String.fromCharCode(65 + i)}</span>
          <span class="option-label">${label}</span>
        </button>
      `
    })
    .join('')

  let feedbackBanner = ''
  if (isFeedback) {
    let message = 'Correct'
    let kind = 'ok'
    if (timedOut) {
      message = 'Time’s up'
      kind = 'miss'
    } else if (selected !== correct) {
      message = 'Not quite'
      kind = 'miss'
    }
    feedbackBanner = `
      <div class="feedback-banner ${kind}" role="status">
        <span>${message}</span>
        <button type="button" class="btn btn-secondary" data-action="next">
          ${index >= TOTAL - 1 ? 'See results' : 'Next question'}
        </button>
      </div>
    `
  }

  return `
    <main class="shell quiz-shell">
      <header class="quiz-bar">
        <div class="meta">
          <span class="brand-mini">Crease</span>
          <span class="q-count">Q${index + 1} / ${TOTAL}</span>
        </div>
        <div class="score-chip" aria-live="polite">Score ${score}</div>
        <div
          class="timer ${timeLeft <= 5 && !isFeedback ? 'urgent' : ''}"
          data-timer-ring
          style="--progress: ${isFeedback ? timeLeft / TIMER_SECONDS : timeLeft / TIMER_SECONDS}"
          aria-label="Time remaining"
        >
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle class="timer-track" cx="18" cy="18" r="15.5" />
            <circle class="timer-progress" cx="18" cy="18" r="15.5" />
          </svg>
          <span data-timer-label>${isFeedback ? Math.max(timeLeft, 0) : timeLeft}</span>
        </div>
      </header>
      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style="width: ${Math.max(progressPct, (index / TOTAL) * 100)}%"></div>
      </div>
      <section class="quiz-body">
        <h2 class="question">${q.question}</h2>
        <div class="options" role="group" aria-label="Answer choices">
          ${options}
        </div>
        ${feedbackBanner}
      </section>
    </main>
  `
}

function renderResults() {
  const { title, blurb } = resultCopy(score)
  const review = history
    .map((result, i) => {
      const mark =
        result === 'correct' ? '✓' : result === 'timeout' ? '⏱' : '✗'
      const cls =
        result === 'correct' ? 'ok' : result === 'timeout' ? 'late' : 'miss'
      return `<li class="review-item ${cls}"><span>${i + 1}</span><span>${mark}</span></li>`
    })
    .join('')

  return `
    <main class="shell results-shell">
      <div class="atmosphere atmosphere-soft" aria-hidden="true"></div>
      <div class="results-content">
        <p class="brand">Crease</p>
        <p class="score-line"><span class="score-num">${score}</span><span class="score-den">/${TOTAL}</span></p>
        <h1 class="headline results-title">${title}</h1>
        <p class="lede">${blurb}</p>
        <ul class="review" aria-label="Question results">${review}</ul>
        <button type="button" class="btn btn-primary" data-action="restart">Play again</button>
      </div>
    </main>
  `
}

function render() {
  if (screen === 'start') {
    app.innerHTML = renderStart()
  } else if (screen === 'quiz' || screen === 'feedback') {
    app.innerHTML = renderQuiz()
  } else {
    app.innerHTML = renderResults()
  }
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action], [data-option]')
  if (!target) return

  if (target.dataset.action === 'start' || target.dataset.action === 'restart') {
    startQuiz()
    return
  }
  if (target.dataset.action === 'next') {
    nextQuestion()
    return
  }
  if (target.dataset.option !== undefined && screen === 'quiz') {
    chooseAnswer(Number(target.dataset.option))
  }
})

render()
