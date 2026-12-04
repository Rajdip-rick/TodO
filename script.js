const STORAGE_KEY = "little-wins.tasks.v1";
const VALID_CATEGORIES = new Set(["Personal", "Work", "Wellbeing"]);

const starterTasks = [
  { id: "starter-1", title: "Plan the week and pick one priority", category: "Personal", completed: false },
  { id: "starter-2", title: "Take a proper lunch break", category: "Wellbeing", completed: false },
  { id: "starter-3", title: "Reply to the project update", category: "Work", completed: false },
];

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const categoryInput = document.querySelector("#category-input");
const taskList = document.querySelector("#task-list");
const searchInput = document.querySelector("#search-input");
const formMessage = document.querySelector("#form-message");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const listSummary = document.querySelector("#list-summary");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll("[data-filter]");

let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (savedTasks === null) {
      return starterTasks.map((task) => ({ ...task }));
    }

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) {
      throw new TypeError("Saved tasks are not an array.");
    }

    return parsedTasks
      .filter((task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.title === "string" &&
        typeof task.completed === "boolean"
      )
      .map((task) => ({
        id: task.id,
        title: task.title.trim(),
        category: VALID_CATEGORIES.has(task.category) ? task.category : "Personal",
        completed: task.completed,
      }))
      .filter((task) => task.title);
  } catch (error) {
    console.warn("Could not restore saved tasks.", error);
    return starterTasks.map((task) => ({ ...task }));
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.warn("Could not save tasks.", error);
  }
}

function formatToday() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-complete" : ""}`;

  const toggle = document.createElement("button");
  toggle.className = "task-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-label", `${task.completed ? "Mark as incomplete" : "Complete"}: ${task.title}`);
  toggle.setAttribute("aria-pressed", String(task.completed));
  toggle.textContent = task.completed ? "✓" : "";
  toggle.addEventListener("click", () => {
    task.completed = !task.completed;
    saveTasks();
    render();
  });

  const info = document.createElement("div");
  info.className = "task-info";

  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const category = document.createElement("span");
  category.className = "category-tag";
  category.dataset.category = task.category;
  category.textContent = task.category;

  const addedDate = document.createElement("span");
  addedDate.className = "task-date";
  addedDate.textContent = "Added today";
  meta.append(category, addedDate);
  info.append(title, meta);

  const remove = document.createElement("button");
  remove.className = "delete-button";
  remove.type = "button";
  remove.setAttribute("aria-label", `Delete: ${task.title}`);
  remove.title = "Delete task";
  remove.textContent = "×";
  remove.addEventListener("click", () => {
    tasks = tasks.filter((candidate) => candidate.id !== task.id);
    saveTasks();
    render();
  });

  item.append(toggle, info, remove);
  return item;
}

function render() {
  const completedCount = tasks.filter((task) => task.completed).length;
  const activeCount = tasks.length - completedCount;
  const percentage = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  document.querySelector("#today-label").textContent = formatToday();
  document.querySelector("#all-count").textContent = tasks.length;
  document.querySelector("#active-count").textContent = activeCount;
  document.querySelector("#completed-count").textContent = completedCount;
  document.querySelector("#progress-value").textContent = `${percentage}%`;
  document.querySelector("#progress-ring").style.background =
    `conic-gradient(var(--red) ${percentage}%, #f4ede3 ${percentage}%)`;
  document.querySelector("#progress-caption").textContent =
    tasks.length === 0 ? "Add your first task" :
      activeCount === 0 ? "You did it all!" :
        `${completedCount} of ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} done`;
  document.querySelector("#footer-count").textContent =
    `${activeCount} ${activeCount === 1 ? "task" : "tasks"} left`;
  clearCompletedButton.hidden = completedCount === 0;

  const searchTerm = searchInput.value.trim().toLocaleLowerCase();
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "active" && !task.completed) ||
      (activeFilter === "completed" && task.completed);
    const matchesSearch =
      task.title.toLocaleLowerCase().includes(searchTerm) ||
      task.category.toLocaleLowerCase().includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  taskList.replaceChildren(...visibleTasks.map(createTaskElement));
  emptyState.hidden = visibleTasks.length !== 0;

  if (tasks.length === 0) {
    emptyTitle.textContent = "Nothing on your list yet";
    emptyCopy.textContent = "Add a task above and turn it into a little win.";
    listSummary.textContent = "Your list is looking fresh.";
  } else if (visibleTasks.length === 0 && searchTerm) {
    emptyTitle.textContent = "No matching tasks";
    emptyCopy.textContent = "Try another search or add a new task.";
    listSummary.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} in your list`;
  } else if (visibleTasks.length === 0) {
    emptyTitle.textContent = activeFilter === "completed" ? "No completed tasks yet" : "You're all caught up!";
    emptyCopy.textContent =
      activeFilter === "completed" ? "Finish a task and it will show up here." : "Take a breath — everything is done.";
    listSummary.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} in your list`;
  } else {
    listSummary.textContent =
      `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}${searchTerm ? " found" : " in your list"}`;
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    formMessage.textContent = "Write a task before adding it.";
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    category: categoryInput.value,
    completed: false,
  });
  saveTasks();
  taskForm.reset();
  formMessage.textContent = `Added "${title}".`;
  activeFilter = "all";
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  render();
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    render();
  });
});

searchInput.addEventListener("input", render);

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  render();
});

render();
