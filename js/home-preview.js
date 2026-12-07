(() => {
  const questionElement = document.querySelector("#preview-question");
  const optionsElement = document.querySelector("#preview-options");
  const feedbackElement = document.querySelector("#preview-feedback");
  const checkButton = document.querySelector("#preview-check");
  const nextButton = document.querySelector("#preview-next");

  if (!questionElement || !optionsElement || !feedbackElement || !checkButton || !nextButton) return;

  const situations = [
    {
      label: "Рівнозначне перехрестя",
      prompt: "Автомобіль наближається до вас справа на перехресті рівнозначних доріг. Як діяти?",
      options: ["Дати дорогу автомобілю справа", "Проїхати першим", "Подати звуковий сигнал"],
      correct: 0,
      explanation: "На перехресті рівнозначних доріг потрібно дати дорогу транспортному засобу справа.",
    },
    {
      label: "Пішохідний перехід",
      prompt: "Пішохід уже ступив на нерегульований перехід. Що потрібно зробити?",
      options: ["Дати пішоходу дорогу", "Об'їхати пішохода", "Прискоритися"],
      correct: 0,
      explanation: "Перед нерегульованим переходом водій має дати дорогу пішоходу.",
    },
    {
      label: "Поворот ліворуч",
      prompt: "Ви повертаєте ліворуч на зелений сигнал, а зустрічний автомобіль рухається прямо. Хто має перевагу?",
      options: ["Зустрічний автомобіль", "Автомобіль, що повертає", "Перевага залежить від швидкості"],
      correct: 0,
      explanation: "Під час такого повороту водій поступається зустрічному потоку, що рухається прямо.",
    },
  ];
  let index = 0;

  function render() {
    const item = situations[index];
    questionElement.textContent = item.prompt;
    optionsElement.replaceChildren();
    item.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      label.className = "answer-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "preview-answer";
      input.value = String(optionIndex);
      label.append(input, document.createTextNode(option));
      optionsElement.append(label);
    });
    document.querySelector("#preview-label").textContent = item.label;
    feedbackElement.textContent = "";
    feedbackElement.className = "feedback";
    checkButton.hidden = false;
    nextButton.hidden = true;
  }

  checkButton.addEventListener("click", () => {
    const selected = optionsElement.querySelector('input[name="preview-answer"]:checked');
    if (!selected) {
      feedbackElement.textContent = "Спочатку оберіть відповідь.";
      feedbackElement.className = "feedback is-incorrect";
      return;
    }
    const item = situations[index];
    const correct = Number(selected.value) === item.correct;
    feedbackElement.textContent = `${correct ? "Правильно. " : "Не зовсім. "}${item.explanation}`;
    feedbackElement.className = `feedback ${correct ? "is-correct" : "is-incorrect"}`;
    checkButton.hidden = true;
    nextButton.hidden = false;
  });

  nextButton.addEventListener("click", () => {
    index = (index + 1) % situations.length;
    render();
  });

  render();
})();
