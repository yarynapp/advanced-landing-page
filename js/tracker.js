(() => {
  const form = document.querySelector("#attempt-form");
  const historyList = document.querySelector("#attempt-history");
  const historyStatus = document.querySelector("#history-status");
  const statusElement = document.querySelector("#tracker-status");
  const simulatorStatus = document.querySelector("#simulator-status");
  if (!form || !historyList || !historyStatus || !statusElement || !simulatorStatus) return;

  const storageKey = "getdrive-exam-tracker-v1";
  const knownMistakes = [
    ["priority", "Пріоритет і перехрестя"],
    ["signs", "Дорожні знаки"],
    ["markings", "Розмітка"],
    ["maneuvers", "Маневрування та смуги"],
    ["pedestrians", "Пішохідні переходи"],
    ["observation", "Оглядовість і контроль"],
    ["speed", "Швидкість і дистанція"],
    ["parking", "Зупинка і стоянка"],
    ["lights", "Світлові прилади"],
  ];
  const knownMistakeKeys = new Set(knownMistakes.map(([key]) => key));
  const routeSelect = document.querySelector("#attempt-route");
  const dateInput = document.querySelector("#attempt-date");
  const simulatorTest = document.querySelector("#sim-test");
  const simulatorPanel = document.querySelector("#simulator-question");
  const simulatorPrompt = document.querySelector("#simulator-prompt");
  const simulatorOptions = document.querySelector("#simulator-options");
  const simulatorFeedback = document.querySelector("#simulator-feedback");
  const simulatorStart = document.querySelector("#sim-start");
  const simulatorCheck = document.querySelector("#sim-check");
  const simulatorNext = document.querySelector("#sim-next");
  const readiness = document.querySelector("#readiness-value");
  const readinessBar = document.querySelector("#readiness-bar");
  const attemptsCount = document.querySelector("#attempts-count");
  const passRate = document.querySelector("#pass-rate");
  const readinessNote = document.querySelector("#readiness-note");

  const questionSets = [
    {
      id: "test-1",
      label: "Симуляція · тест 1",
      questions: [
        {
          prompt: "На нерегульованому перехресті рівнозначних доріг авто наближається справа. Ваші дії?",
          options: ["Дати дорогу автомобілю справа", "Продовжити рух першим", "Подати звуковий сигнал"],
          correct: 0,
          category: "priority",
        },
        {
          prompt: "Попереду нерегульований пішохідний перехід, на нього ступив пішохід. Що зробити?",
          options: ["Зменшити швидкість і дати дорогу", "Об'їхати пішохода", "Прискоритися"],
          correct: 0,
          category: "pedestrians",
        },
        {
          prompt: "Під час перестроювання в сусідній смузі вже рухається автомобіль. Хто має перевагу?",
          options: ["Автомобіль, що вже рухається смугою", "Той, хто ввімкнув покажчик", "Автомобіль, що їде швидше"],
          correct: 0,
          category: "maneuvers",
        },
      ],
    },
    {
      id: "test-2",
      label: "Симуляція · тест 2",
      questions: [
        {
          prompt: "Перед стоп-лінією встановлено знак «STOP». Як діяти?",
          options: ["Повністю зупинитися перед стоп-лінією", "Лише знизити швидкість", "Зупинитися після перехрестя"],
          correct: 0,
          category: "signs",
        },
        {
          prompt: "Під час дощу дорога мокра. Як безпечно змінити дистанцію до авто попереду?",
          options: ["Збільшити дистанцію", "Залишити її без змін", "Зменшити дистанцію"],
          correct: 0,
          category: "speed",
        },
        {
          prompt: "Чи дозволено зупинятися на пішохідному переході?",
          options: ["Ні, зупинка на переході заборонена", "Так, якщо ввімкнути аварійну сигналізацію", "Так, якщо зупинка коротка"],
          correct: 0,
          category: "parking",
        },
      ],
    },
    {
      id: "test-3",
      label: "Симуляція · тест 3",
      questions: [
        {
          prompt: "На перехресті регулювальник подає сигнали. Чим має керуватися водій?",
          options: ["Сигналами регулювальника", "Лише дорожніми знаками", "Лише сигналами світлофора"],
          correct: 0,
          category: "priority",
        },
        {
          prompt: "У темну пору доби назустріч наближається автомобіль. Як діяти з дальнім світлом?",
          options: ["Перемкнути на ближнє", "Залишити дальнє ввімкненим", "Вимкнути всі світлові прилади"],
          correct: 0,
          category: "lights",
        },
        {
          prompt: "Автомобіль попереду ввімкнув покажчик повороту. Чи отримав він перевагу?",
          options: ["Ні, покажчик лише попереджає про намір", "Так, інші мають негайно зупинитися", "Так, незалежно від дорожньої ситуації"],
          correct: 0,
          category: "maneuvers",
        },
      ],
    },
  ];

  let attempts = [];
  let storageReady = true;
  let questions = questionSets[0].questions;
  let simulatorMode = questionSets[0].label;
  let questionIndex = 0;
  let correctAnswers = 0;
  let simulatorMistakes = new Set();
  let simulatorActive = false;
  let simulatorAnswerChecked = false;

  function getLocalDateValue() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  function setStatus(element, message, isError) {
    element.textContent = message;
    element.classList.toggle("error", Boolean(isError));
  }

  function isValidAttempt(attempt) {
    return attempt
      && typeof attempt.route === "string"
      && typeof attempt.mode === "string"
      && typeof attempt.passed === "boolean"
      && typeof attempt.date === "string"
      && Number.isFinite(Date.parse(attempt.date))
      && Array.isArray(attempt.mistakes)
      && attempt.mistakes.every((mistake) => {
        if (typeof mistake !== "string") return false;
        if (knownMistakeKeys.has(mistake)) return true;
        const customLabel = mistake.startsWith("custom:") ? mistake.slice(7).trim() : "";
        return customLabel.length > 0 && customLabel.length <= 100;
      });
  }

  function readAttempts() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(isValidAttempt)) {
        throw new TypeError("Формат історії спроб не відповідає очікуваному.");
      }
      return parsed;
    } catch (error) {
      storageReady = false;
      console.error("Не вдалося прочитати історію іспитів GetDrive.", error);
      setStatus(statusElement, "Не вдалося прочитати історію з цього браузера. Перевірте доступ до localStorage або очистьте пошкоджені дані.", true);
      return [];
    }
  }

  function saveAttempt(attempt) {
    if (!storageReady) {
      setStatus(statusElement, "Історія недоступна для запису, тому спробу не збережено.", true);
      return false;
    }
    const updated = [...attempts, attempt].slice(-100);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch (error) {
      console.error("Не вдалося зберегти історію іспитів GetDrive.", error);
      setStatus(statusElement, "Не вдалося зберегти спробу. Перевірте вільне місце й доступ до localStorage.", true);
      return false;
    }
    attempts = updated;
    renderHistory();
    return true;
  }

  function deleteAttempt(index) {
    if (!storageReady) {
      setStatus(historyStatus, "Історія недоступна для змін у цьому браузері.", true);
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= attempts.length) {
      setStatus(historyStatus, "Не вдалося знайти цей запис. Оновіть сторінку та спробуйте ще раз.", true);
      return;
    }

    const updated = attempts.filter((_, attemptIndex) => attemptIndex !== index);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch (error) {
      console.error("Не вдалося видалити запис історії GetDrive.", error);
      setStatus(historyStatus, "Не вдалося видалити запис. Перевірте доступ до localStorage.", true);
      return;
    }

    attempts = updated;
    renderHistory();
    setStatus(historyStatus, "Запис видалено з історії.", false);
  }

  function scoreFor(attempt) {
    return Math.max(0, (attempt.passed ? 100 : 50) - attempt.mistakes.length * 8);
  }

  function renderHistory() {
    const recent = attempts.slice(-5);
    const readinessScore = recent.length
      ? Math.round(recent.reduce((total, attempt) => total + scoreFor(attempt), 0) / recent.length)
      : 0;
    const passed = attempts.filter((attempt) => attempt.passed).length;
    readiness.textContent = `${readinessScore}%`;
    readinessBar.style.width = `${readinessScore}%`;
    readinessBar.setAttribute("aria-valuenow", String(readinessScore));
    attemptsCount.textContent = String(attempts.length);
    passRate.textContent = attempts.length ? `${Math.round((passed / attempts.length) * 100)}%` : "—";
    readinessNote.textContent = recent.length
      ? `Розраховано за ${recent.length} останніми спробами: складена спроба — 100 балів, нескладена — 50; кожна зафіксована категорія помилок зменшує результат на 8 балів.`
      : "Додайте першу спробу. Показник базується на результатах і відмічених категоріях помилок.";

    historyList.replaceChildren();
    if (!attempts.length) {
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "Історія поки порожня. Додайте спробу або завершіть симуляцію.";
      historyList.append(empty);
      return;
    }
    const dateFormatter = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short", year: "numeric" });
    attempts.slice(-8).reverse().forEach((attempt, offset) => {
      const attemptIndex = attempts.length - 1 - offset;
      const item = document.createElement("li");
      item.className = "history-item";
      const details = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = attempt.route === "—" ? attempt.mode : `${attempt.mode} · маршрут №${attempt.route}`;
      const info = document.createElement("p");
      const errorNames = attempt.mistakes
        .map((key) => knownMistakes.find(([mistakeKey]) => mistakeKey === key)?.[1] || (key.startsWith("custom:") ? key.slice(7) : ""))
        .filter(Boolean);
      info.textContent = errorNames.length ? `Помилки: ${errorNames.join(", ")}` : "Категорій помилок не зазначено";
      const time = document.createElement("time");
      time.dateTime = attempt.date;
      time.textContent = dateFormatter.format(new Date(attempt.date));
      details.append(title, info, time);
      const result = document.createElement("span");
      result.className = `result-badge${attempt.passed ? "" : " failed"}`;
      result.textContent = attempt.passed ? "Складено" : "Не складено";
      const actions = document.createElement("div");
      actions.className = "history-actions";
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "history-delete";
      deleteButton.textContent = "Видалити";
      deleteButton.setAttribute("aria-label", `Видалити запис: ${title.textContent}`);
      deleteButton.addEventListener("click", () => deleteAttempt(attemptIndex));
      actions.append(result, deleteButton);
      item.append(details, actions);
      historyList.append(item);
    });
  }

  function selectedMistakes(formElement) {
    const selected = [...formElement.querySelectorAll('input[name="mistakes"]:checked')].map((input) => input.value);
    const customLabel = document.querySelector("#custom-mistake").value.trim();
    if (customLabel) selected.push(`custom:${customLabel}`);
    return selected;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const date = new Date(`${dateInput.value}T12:00:00`).toISOString();
    const attempt = {
      route: routeSelect.value,
      mode: "Власна спроба",
      passed: document.querySelector("#attempt-outcome").value === "passed",
      mistakes: selectedMistakes(form),
      date,
    };
    if (saveAttempt(attempt)) {
      form.reset();
      dateInput.value = getLocalDateValue();
      setStatus(statusElement, "Спробу збережено в цьому браузері.", false);
    }
  });

  function renderQuestion() {
    const question = questions[questionIndex];
    simulatorPrompt.textContent = question.prompt;
    simulatorOptions.replaceChildren();
    question.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      label.className = "answer-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "sim-answer";
      input.value = String(optionIndex);
      label.append(input, document.createTextNode(option));
      simulatorOptions.append(label);
    });
    simulatorFeedback.textContent = `Ситуація ${questionIndex + 1} з ${questions.length} · правильних відповідей: ${correctAnswers}`;
    simulatorFeedback.className = "tracker-status";
    simulatorCheck.hidden = false;
    simulatorNext.hidden = true;
    simulatorAnswerChecked = false;
  }

  simulatorStart.addEventListener("click", () => {
    if (!storageReady) {
      setStatus(simulatorStatus, "Симуляцію не можна зберегти, доки історія не стане доступною.", true);
      return;
    }
    const selectedTest = questionSets.find((test) => test.id === simulatorTest.value);
    if (!selectedTest) {
      setStatus(simulatorStatus, "Оберіть набір запитань перед початком симуляції.", true);
      return;
    }
    questions = selectedTest.questions;
    simulatorMode = selectedTest.label;
    questionIndex = 0;
    correctAnswers = 0;
    simulatorMistakes = new Set();
    simulatorActive = true;
    simulatorPanel.hidden = false;
    simulatorStart.hidden = true;
    setStatus(simulatorStatus, "Симуляцію розпочато. Відповідайте на ситуації за ПДР.", false);
    renderQuestion();
  });

  simulatorCheck.addEventListener("click", () => {
    if (!simulatorActive || simulatorAnswerChecked) return;
    const selected = simulatorOptions.querySelector('input[name="sim-answer"]:checked');
    if (!selected) {
      setStatus(simulatorFeedback, "Оберіть відповідь, щоб продовжити.", true);
      return;
    }
    const question = questions[questionIndex];
    const correct = Number(selected.value) === question.correct;
    simulatorAnswerChecked = true;
    if (correct) correctAnswers += 1;
    else simulatorMistakes.add(question.category);
    simulatorFeedback.textContent = correct
      ? "Правильно. Продовжуйте."
      : `Відповідь потребує повторення. Правильно: ${question.options[question.correct]}.`;
    simulatorFeedback.className = `tracker-status${correct ? "" : " error"}`;
    simulatorOptions.querySelectorAll("input").forEach((input) => { input.disabled = true; });
    simulatorCheck.hidden = true;
    simulatorNext.hidden = false;
    const isLastQuestion = questionIndex === questions.length - 1;
    simulatorNext.textContent = isLastQuestion ? "Завершити симуляцію" : "Наступна ситуація";
    simulatorNext.setAttribute("aria-label", isLastQuestion ? "Завершити та зберегти результат симуляції" : "Перейти до наступного питання");
  });

  simulatorNext.addEventListener("click", () => {
    if (!simulatorAnswerChecked) return;
    if (questionIndex < questions.length - 1) {
      questionIndex += 1;
      renderQuestion();
      return;
    }

    const passed = correctAnswers >= 2;
    const saved = saveAttempt({
      route: "—",
      mode: simulatorMode,
      passed,
      mistakes: [...simulatorMistakes],
      date: new Date().toISOString(),
    });
    simulatorActive = false;
    simulatorPanel.hidden = true;
    simulatorStart.hidden = false;
    if (saved) {
      setStatus(simulatorStatus, `Симуляцію завершено: ${correctAnswers} із ${questions.length}. Спробу ${passed ? "зараховано" : "не зараховано"} та збережено.`, false);
      setStatus(statusElement, "Результат симуляції збережено в історії.", false);
    }
  });

  const requestedRoute = new URLSearchParams(location.search).get("route");
  if (requestedRoute && [...routeSelect.options].some((option) => option.value === requestedRoute)) routeSelect.value = requestedRoute;
  dateInput.value = getLocalDateValue();
  attempts = readAttempts();
  renderHistory();
})();
