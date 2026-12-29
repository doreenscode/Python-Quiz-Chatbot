const apiStatus = document.querySelector("#api-status");
const apiStatusLabel = document.querySelector("#api-status-label");
const questionNumber = document.querySelector("#question-number");
const questionKicker = document.querySelector("#question-kicker");
const questionText = document.querySelector("#question-text");
const answerList = document.querySelector("#answer-list");
const feedback = document.querySelector("#feedback");
const nextButton = document.querySelector("#next-button");
const restartButton = document.querySelector("#restart-button");
const progressTrack = document.querySelector("#progress-track");
const progressFill = document.querySelector("#progress-fill");
const scoreValue = document.querySelector("#score-value");
const scoreTotal = document.querySelector("#score-total");
const answeredValue = document.querySelector("#answered-value");

let questions = [];
let currentIndex = 0;
let score = 0;
let answered = false;
let submitting = false;
let resultsShown = false;

function setApiStatus(state, label) {
  apiStatus.dataset.state = state;
  apiStatusLabel.textContent = label;
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function updateProgress(completed) {
  const percentage = questions.length ? Math.round((completed / questions.length) * 100) : 0;
  progressFill.style.width = `${percentage}%`;
  progressTrack.setAttribute("aria-valuenow", String(percentage));
}

function updateSession() {
  scoreValue.textContent = String(score);
  scoreTotal.textContent = String(questions.length);
  answeredValue.textContent = `${currentIndex + (answered ? 1 : 0)} of ${questions.length}`;
}

function showFeedback(message, style) {
  feedback.textContent = message;
  feedback.className = `feedback ${style}`;
  feedback.hidden = false;
}

function renderQuestion() {
  const question = questions[currentIndex];
  answered = false;
  submitting = false;
  questionNumber.textContent = `QUESTION ${String(currentIndex + 1).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}`;
  questionKicker.textContent = "CHOOSE ONE ANSWER";
  questionText.textContent = question.question;
  answerList.replaceChildren();
  feedback.hidden = true;
  feedback.className = "feedback";
  nextButton.hidden = true;
  nextButton.textContent = currentIndex === questions.length - 1 ? "See your results →" : "Next question →";
  updateProgress(currentIndex);
  updateSession();

  Object.entries(question.options).forEach(([letter, text]) => {
    const option = document.createElement("button");
    option.className = "answer-option";
    option.type = "button";
    option.setAttribute("aria-pressed", "false");
    option.dataset.letter = letter;

    const letterLabel = document.createElement("span");
    letterLabel.className = "option-letter";
    letterLabel.textContent = letter;
    letterLabel.setAttribute("aria-hidden", "true");

    const optionText = document.createElement("span");
    optionText.className = "option-text";
    optionText.textContent = text;

    option.append(letterLabel, optionText);
    option.addEventListener("click", () => submitAnswer(letter));
    answerList.append(option);
  });
}

async function submitAnswer(letter) {
  if (answered || submitting) return;
  submitting = true;
  const options = [...answerList.querySelectorAll(".answer-option")];
  options.forEach((option) => {
    option.disabled = true;
  });

  try {
    const response = await fetch("/api/answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question_id: questions[currentIndex].id, answer: letter }),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.detail || "Your answer could not be checked.");
    }

    answered = true;
    if (result.is_correct) score += 1;

    options.forEach((option) => {
      const isSelected = option.dataset.letter === letter;
      const isCorrect = option.dataset.letter === result.correct_answer;
      option.setAttribute("aria-pressed", String(isSelected));
      if (isCorrect) option.dataset.state = "correct";
      else if (isSelected) option.dataset.state = "incorrect";
    });

    if (result.is_correct) {
      showFeedback("That’s right — nicely done!", "is-correct");
    } else {
      showFeedback(`Not quite. The correct answer is ${result.correct_answer}: ${result.correct_option}.`, "is-incorrect");
    }

    updateProgress(currentIndex + 1);
    updateSession();
    nextButton.hidden = false;
  } catch (error) {
    options.forEach((option) => {
      option.disabled = false;
    });
    showFeedback(error.message || "Could not reach the quiz service. Please try again.", "is-error");
  } finally {
    submitting = false;
  }
}

function showResults() {
  resultsShown = true;
  questionNumber.textContent = "SESSION COMPLETE";
  questionKicker.textContent = "LOOK HOW FAR YOU’VE COME";
  questionText.textContent = score === questions.length ? "A perfect round!" : "That’s a wrap.";
  answerList.replaceChildren();
  feedback.hidden = true;
  nextButton.hidden = false;
  nextButton.textContent = "Play again ↻";
  updateProgress(questions.length);
  answeredValue.textContent = `${questions.length} of ${questions.length}`;
}

async function loadQuiz() {
  resultsShown = false;
  score = 0;
  currentIndex = 0;
  answered = false;
  setApiStatus("loading", "Connecting to quiz");
  nextButton.hidden = true;
  answerList.replaceChildren();
  feedback.hidden = true;
  questionNumber.textContent = "GETTING READY";
  questionKicker.textContent = "JUST A MOMENT";
  questionText.textContent = "Loading your quiz…";
  updateProgress(0);

  try {
    const healthResponse = await fetch("/api/health");
    if (!healthResponse.ok) throw new Error("Quiz service is unavailable.");
    const questionResponse = await fetch("/api/questions");
    if (!questionResponse.ok) throw new Error("Questions could not be loaded.");
    const questionData = await questionResponse.json();
    if (!Array.isArray(questionData) || questionData.length === 0) {
      throw new Error("There are no questions available right now.");
    }

    questions = shuffle(questionData);
    currentIndex = 0;
    score = 0;
    answered = false;
    restartButton.hidden = false;
    setApiStatus("online", "Quiz connected");
    renderQuestion();
  } catch (error) {
    questions = [];
    restartButton.hidden = true;
    setApiStatus("offline", "Quiz unavailable");
    questionNumber.textContent = "CONNECTION NEEDED";
    questionKicker.textContent = "LET’S GET YOU BACK ON TRACK";
    questionText.textContent = "We couldn’t load the quiz.";
    showFeedback(`${error.message} Check that the API is running, then try again.`, "is-error");
    nextButton.textContent = "Try again →";
    nextButton.hidden = false;
  }
}

nextButton.addEventListener("click", () => {
  if (questions.length === 0 || resultsShown) {
    loadQuiz();
  } else if (currentIndex < questions.length - 1) {
    currentIndex += 1;
    renderQuestion();
  } else if (answered) {
    showResults();
  } else {
    loadQuiz();
  }
});

restartButton.addEventListener("click", loadQuiz);

loadQuiz();