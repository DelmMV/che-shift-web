const guides = {
  safari: {
    label: "iPhone · Safari",
    browser: "Safari",
    steps: [
      "Нажмите «Поделиться» (квадрат со стрелкой вверх) на панели или в меню страницы.",
      "Выберите «На экран Домой».",
      "Включите «Открыть как веб-приложение», если доступно, и нажмите «Добавить».",
    ],
    tip: "Нет пункта «На экран Домой»? Добавьте его через «Редактировать действия» внизу списка.",
  },
  iosChrome: {
    label: "iPhone · Chrome",
    browser: "Chrome",
    steps: [
      "Нажмите «Поделиться» справа от адресной строки.",
      "Выберите «Добавить на главный экран» или «На экран Домой».",
      "Включите «Открыть как веб-приложение», если доступно, и нажмите «Добавить».",
    ],
    tip: "Если пункта нет, попробуйте установку через Safari.",
  },
  chrome: {
    label: "Android · Chrome",
    browser: "Chrome",
    steps: [
      "Нажмите ⋮ рядом с адресной строкой.",
      "Выберите «Установить и создать ярлык» или «Добавить на главный экран».",
      "Выберите «Установить» и подтвердите.",
    ],
    tip: "Если в меню сразу есть «Установить приложение», нажмите этот пункт.",
  },
  samsung: {
    label: "Android · Samsung Internet",
    browser: "Samsung Internet",
    steps: [
      "Откройте меню ☰ и выберите «Добавить страницу в».",
      "Выберите «Главный экран» и подтвердите добавление.",
    ],
  },
  firefox: {
    label: "Android · Firefox",
    browser: "Firefox",
    steps: [
      "Откройте меню ⋮ и нажмите «Установить».",
      "Нажмите «Добавить автоматически» или перетащите значок на главный экран.",
    ],
  },
  yandex: {
    label: "Android · Яндекс Браузер",
    browser: "Яндекс Браузере",
    steps: [
      "В меню выберите «Добавить ярлык на рабочий стол».",
      "Нажмите «Добавить». Ярлык откроет сайт во вкладке браузера.",
    ],
    tip: "Чтобы CHE открывалось отдельным приложением, используйте Chrome и выберите его в списке выше.",
  },
};

// The browser only suggests a guide. In-app browsers can disguise their identity.
export function suggestedGuide(userAgent) {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return /CriOS/i.test(userAgent) ? "iosChrome" : "safari";
  if (/Android/i.test(userAgent)) {
    if (/YaBrowser/i.test(userAgent)) return "yandex";
    if (/SamsungBrowser/i.test(userAgent)) return "samsung";
    if (/Firefox/i.test(userAgent)) return "firefox";
    return "chrome";
  }
  return "safari";
}

export function setupInstallHelp(dialog, trigger) {
  if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) return;
  const select = dialog.querySelector("select");
  const list = dialog.querySelector("ol");
  const tip = dialog.querySelector("#install-tip");
  for (const [key, guide] of Object.entries(guides)) select.add(new Option(guide.label, key));
  select.value = suggestedGuide(navigator.userAgent);
  function showSteps() {
    const guide = guides[select.value];
    const steps = ["Откройте ссылку в " + guide.browser + " на телефоне вне Telegram.", ...guide.steps];
    list.replaceChildren(...steps.map((text) => {
      const step = document.createElement("li");
      step.textContent = text;
      return step;
    }));
    tip.hidden = !guide.tip;
    tip.textContent = guide.tip ?? "";
  }
  showSteps();
  select.onchange = showSteps;
  dialog.querySelector("button").onclick = () => dialog.close();
  trigger.hidden = false;
  function openGuide() {
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  trigger.onclick = openGuide;
  return openGuide;
}
