const STORAGE_KEY = "minimal-todo-sections";

const sectionsContainer = document.querySelector("#sections");
const emptyState = document.querySelector("#empty-state");
const sectionTemplate = document.querySelector("#section-template");
const taskTemplate = document.querySelector("#task-template");
const modal = document.querySelector("#modal");
const modalTitle = document.querySelector("#modal-title");
const modalForm = document.querySelector("#modal-form");
const modalInput = document.querySelector("#modal-input");
const modalSubmit = document.querySelector("#modal-submit");
const openSectionModalButton = document.querySelector("#open-section-modal");

let state = loadState();
let modalState = { mode: "section", sectionId: null };

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function openModal(mode, sectionId = null) {
  modalState = { mode, sectionId };
  modalTitle.textContent = mode === "section" ? "Add section" : "Add task";
  modalInput.placeholder = mode === "section" ? "Section name" : "Task name";
  modalInput.maxLength = mode === "section" ? 60 : 100;
  modalSubmit.textContent = mode === "section" ? "Add section" : "Add task";
  modal.hidden = false;
  requestAnimationFrame(() => modalInput.focus());
}

function closeModal() {
  modal.hidden = true;
  modalForm.reset();
}

function attachSwipeToDelete(element, onDelete, targetSelector = null) {
  let startX = 0;
  let currentX = 0;
  let active = false;
  let swiping = false;
  const swipeTarget = targetSelector ? element.querySelector(targetSelector) : element;

  element.classList.add("swipe-delete");

  element.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    startX = event.clientX;
    currentX = 0;
    active = true;
    swiping = false;
    element.classList.add("is-swiping");
    element.setPointerCapture(event.pointerId);
  });

  element.addEventListener("pointermove", (event) => {
    if (!active) return;
    const deltaX = event.clientX - startX;
    currentX = Math.min(0, deltaX);
    if (Math.abs(currentX) > 8) {
      swiping = true;
    }
    swipeTarget.style.transform = `translateX(${currentX}px)`;
  });

  element.addEventListener("click", (event) => {
    if (swiping) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  function finishSwipe() {
    if (!active) return;
    active = false;
    element.classList.remove("is-swiping");

    if (currentX <= -120) {
      swipeTarget.style.transform = "translateX(-140%)";
      element.classList.add("is-deleting");
      window.setTimeout(onDelete, 180);
      return;
    }

    swipeTarget.style.transform = "translateX(0)";
    window.setTimeout(() => {
      swiping = false;
    }, 0);
  }

  element.addEventListener("pointerup", finishSwipe);
  element.addEventListener("pointercancel", finishSwipe);
}

function createSection(title) {
  state.unshift({
    id: createId(),
    title,
    tasks: [],
  });

  saveState();
  render();
}

function createTask(sectionId, title) {
  const section = state.find((item) => item.id === sectionId);
  if (!section) return;

  section.tasks.unshift({
    id: createId(),
    title,
    completed: false,
  });

  saveState();
  render();
}

function render() {
  sectionsContainer.innerHTML = "";
  emptyState.hidden = state.length > 0;

  state.forEach((section) => {
    const sectionNode = sectionTemplate.content.firstElementChild.cloneNode(true);
    sectionNode.dataset.sectionId = section.id;

    sectionNode.querySelector(".section-name").textContent = section.title;
    sectionNode.querySelector(".add-task-button").addEventListener("click", () => {
      openModal("task", section.id);
    });
    const menuButton = sectionNode.querySelector(".section-menu-button");
    const sectionTools = sectionNode.querySelector(".section-tools");
    const deleteSectionButton = sectionNode.querySelector(".section-delete-button");
    const taskList = sectionNode.querySelector(".task-list");

    menuButton.addEventListener("click", () => {
      const isHidden = sectionTools.hidden;
      sectionsContainer.querySelectorAll(".section-tools").forEach((tools) => {
        tools.hidden = true;
      });
      sectionTools.hidden = !isHidden;
    });

    deleteSectionButton.addEventListener("click", () => {
      state = state.filter((item) => item.id !== section.id);
      saveState();
      render();
    });

    section.tasks.forEach((task) => {
      const taskNode = taskTemplate.content.firstElementChild.cloneNode(true);
      taskNode.dataset.taskId = task.id;
      taskNode.classList.toggle("done", task.completed);

      const toggle = taskNode.querySelector(".task-toggle");
      toggle.checked = task.completed;
      toggle.addEventListener("change", () => {
        task.completed = toggle.checked;
        saveState();
        render();
      });

      taskNode.querySelector(".task-text").textContent = task.title;
      attachSwipeToDelete(taskNode, () => {
        section.tasks = section.tasks.filter((item) => item.id !== task.id);
        saveState();
        render();
      }, ".task-label");

      taskList.append(taskNode);
    });

    sectionsContainer.append(sectionNode);
  });
}

openSectionModalButton.addEventListener("click", () => {
  openModal("section");
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".section-card")) {
    sectionsContainer.querySelectorAll(".section-tools").forEach((tools) => {
      tools.hidden = true;
    });
  }
});

modal.addEventListener("click", (event) => {
  if (event.target.hasAttribute("data-close-modal")) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    closeModal();
  }
});

modalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = modalInput.value.trim();
  if (!title) return;

  if (modalState.mode === "section") {
    createSection(title);
  } else {
    createTask(modalState.sectionId, title);
  }

  closeModal();
});

render();
