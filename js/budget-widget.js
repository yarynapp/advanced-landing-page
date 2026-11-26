const budgetForm = document.querySelector("#budget-form");

if (budgetForm) {
  const practiceHoursInput = document.querySelector("#practice-hours");
  const hourPriceInput = document.querySelector("#hour-price");
  const drivingSchoolSelect = document.querySelector("#driving-school");
  const transmissionTypeSelect = document.querySelector("#transmission-type");
  const tscCarModelCheckbox = document.querySelector("#tsc-car-model");
  const practiceHoursError = document.querySelector("#practice-hours-error");
  const hourPriceError = document.querySelector("#hour-price-error");
  const totalOutput = document.querySelector("#total-budget");
  const lessonsOutput = document.querySelector("#budget-lessons");
  const effectiveHourPriceOutput = document.querySelector("#effective-hour-price");
  const recommendationOutput = document.querySelector("#budget-recommendation");
  const formatHryvnia = new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: 2,
  });

  function showError(message, invalidInput) {
    const errorElement = invalidInput === practiceHoursInput ? practiceHoursError : hourPriceError;
    errorElement.textContent = message;
    errorElement.hidden = false;
    console.warn("[QA Validation Edge Case]:", message);
    totalOutput.textContent = "—";
    lessonsOutput.textContent = "—";
    effectiveHourPriceOutput.textContent = "—";
    recommendationOutput.textContent = "Виправте дані, щоб отримати план підготовки.";
    practiceHoursInput.setAttribute("aria-invalid", String(invalidInput === practiceHoursInput));
    hourPriceInput.setAttribute("aria-invalid", String(invalidInput === hourPriceInput));
    invalidInput.focus();
  }

  function parseBoundedValue(input, label, minimum, maximum) {
    const normalizedValue = input.value.trim().replace(",", ".");
    if (normalizedValue === "") {
      return { error: `Заповніть поле «${label}».` };
    }

    const value = Number(normalizedValue);
    const numericPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
    if (Number.isNaN(value) || !numericPattern.test(normalizedValue)) {
      return { error: `Поле «${label}» має містити коректне число.` };
    }
    if (!Number.isFinite(value)) {
      return { error: `Поле «${label}» має містити скінченне число.` };
    }
    if (value < minimum || value > maximum) {
      const range = `${minimum.toLocaleString("uk-UA")}–${maximum.toLocaleString("uk-UA")}`;
      return { error: `Для поля «${label}» допустимий діапазон — ${range}.` };
    }

    return { value };
  }

  function getScheduleRecommendation(lessons) {
    if (lessons === 0) {
      return "Практичних годин не залишилося — можна зосередитися на відпочинку перед іспитом.";
    }
    if (lessons <= 3) {
      return "Заплануйте 1–2 виїзди на тиждень, щоб спокійно закріпити навички.";
    }
    if (lessons <= 7) {
      return "Оптимально планувати 2–3 виїзди на тиждень із короткими перервами між ними.";
    }
    return "Плануйте 3–4 виїзди на тиждень, щоб рівномірно пройти всі заняття.";
  }

  function calculateBudget(event) {
    event.preventDefault();
    practiceHoursError.textContent = "";
    practiceHoursError.hidden = true;
    hourPriceError.textContent = "";
    hourPriceError.hidden = true;
    practiceHoursInput.removeAttribute("aria-invalid");
    hourPriceInput.removeAttribute("aria-invalid");

    const hoursResult = parseBoundedValue(practiceHoursInput, "кількість годин", 0.5, 200);
    if (hoursResult.error) {
      showError(hoursResult.error, practiceHoursInput);
      return;
    }

    const priceResult = parseBoundedValue(hourPriceInput, "вартість години", 100, 10000);
    if (priceResult.error) {
      showError(priceResult.error, hourPriceInput);
      return;
    }

    const hours = hoursResult.value;
    const hourlyPrice = priceResult.value;
    const transmissionMultiplier = Number(transmissionTypeSelect.value);
    const tscCarExtra = tscCarModelCheckbox.checked ? 150 : 0;
    const effectiveHourPrice = Math.round(hourlyPrice * transmissionMultiplier + tscCarExtra);

    const lessons = Math.ceil(hours / 1.5);
    const total = Math.round(hours * effectiveHourPrice);
    if (!Number.isFinite(total)) {
      showError("Сума завелика для розрахунку. Перевірте введені значення.", practiceHoursInput);
      return;
    }

    totalOutput.textContent = `${formatHryvnia.format(total)} грн`;
    lessonsOutput.textContent = String(lessons);
    effectiveHourPriceOutput.textContent = `${formatHryvnia.format(effectiveHourPrice)} грн`;
    recommendationOutput.textContent = getScheduleRecommendation(lessons);

    console.log("Розрахунок бюджету GetDrive:", {
      hours,
      hourlyPrice,
      drivingSchool: drivingSchoolSelect.selectedOptions[0].textContent,
      transmissionMultiplier,
      tscCarExtra,
      effectiveHourPrice,
      lessons,
      total,
    });
  }

  drivingSchoolSelect.addEventListener("change", () => {
    hourPriceInput.value = drivingSchoolSelect.value;
    calculateBudget(new Event("submit", { cancelable: true }));
  });

  budgetForm.addEventListener("submit", calculateBudget);
  calculateBudget(new Event("submit", { cancelable: true }));
}
