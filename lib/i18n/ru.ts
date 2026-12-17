export const ru = {
  views: {
    list: "Список",
    kanban: "Канбан",
    today: "Сегодня",
    calendar: "Календарь",
    goals: "Цели",
    time: "Время",
  },
  auth: {
    loginTitle: "Вход",
    loginDescription: "Войдите в свой аккаунт Task Manager",
    noAccount: "Нет аккаунта?",
    register: "Регистрация",
    email: "Email",
    password: "Пароль",
    submitLogin: "Войти",
    genericError: "Что-то пошло не так",
  },
  sidebar: {
    allTasks: "Все задачи",
    addArea: "+ Направление",
    openSettings: "Настройки",
    resizeHandle: "Изменить ширину боковой панели",
  },
  settings: {
    title: "Настройки",
    back: "Назад к задачам",
  },
  nav: {
    openMenu: "Открыть меню",
  },
  tasks: {
    taskMenu: "Меню задачи",
    delete: "Удалить",
    markDone: "Отметить выполненной",
    selectTask: "Выбрать задачу",
  },
} as const;

export type MessageTree = typeof ru;
