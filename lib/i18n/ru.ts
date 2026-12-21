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
    datetime: {
      title: "Дата и время",
      description: "Календарь дедлайна, отображение сроков и вид календаря задач.",
      weekStart: "Первый день недели",
      monday: "Понедельник",
      sunday: "Воскресенье",
      timeFormat: "Формат времени",
      format24: "24 часа (13:00)",
      format12: "12 часов (1:00 PM)",
      save: "Сохранить",
      saved: "Сохранено",
      loadError: "Не удалось загрузить настройки",
      error: "Что-то пошло не так",
    },
  },
  nav: {
    openMenu: "Открыть меню",
  },
  tasks: {
    taskMenu: "Меню задачи",
    delete: "Удалить",
    markDone: "Отметить выполненной",
    toggleTimeout: "Сервер не ответил вовремя. Нажмите значок с ошибкой, чтобы повторить отметку.",
    toggleErrorRetry: "Повторить отметку задачи",
    selectTask: "Выбрать задачу",
  },
} as const;

export type MessageTree = typeof ru;
