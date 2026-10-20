# frontend
Фронтенд-слой решения для хакатона "Альфа-Хак"
src/
├── assets/                     # Логотип «Альфа Око», фоновые векторы букв «А» и «О»
├── components/
│   ├── ui/                     # Авто-генерируемые компоненты shadcn/ui
│   ├── layout/                 # Общие элементы каркаса
│   │   ├── AuthHeader.tsx      # Хэдер для входа (с текстом справа)
│   │   ├── MainHeader.tsx      # Хэдер основной (с кнопками навигации через NavLink)
│   │   └── Footer.tsx          # Черный универсальный футер
│   │
│   ├── ai-chat/                # Компоненты для страницы «Око AI»
│   │   ├── ChatWindow.tsx      # Основной контейнер чата с историей и инпутом
│   │   ├── MessageBubble.tsx   # Сообщение (рендерит текст + бейджи источников)
│   │   └── SourceTag.tsx       # Интерактивная плашка «Статья 1...» с тултипом/ссылкой
│   │
│   ├── news/                   # Компоненты для страницы «Новости и советы»
│   │   ├── NewsFeedPanel.tsx   # Левая панель (заголовок, фильтр 24ч, список)
│   │   ├── NewsCard.tsx        # Отдельный компонент карточки новости (переиспользуемый)
│   │   ├── AiSummaryPanel.tsx  # Правая панель (карточка компании, счетчики 3/5/248, список)
│   │   └── InsightCard.tsx     # Карточка внутри блока «Самое важное»
│   │
│   └── profile/                # Компоненты для «Личного кабинета»
│       ├── UserCompanyHeader.tsx # Два верхних блока: ФИО и карточка ООО (со сменой компании)
│       ├── DocsUploadBlock.tsx # Блок «Финансовые документы» с цветными статусами и кнопкой загрузки
│       └── MetricsGrid.tsx     # Сетка метрик (Сектор, B2B, Выручка и т.д. + спойлер скрытия)
│
├── layouts/                    # Обертки для React Router
│   ├── AuthLayout.tsx          # AuthHeader + <Outlet /> + Footer
│   └── MainLayout.tsx          # MainHeader + <Outlet /> + Footer
│
├── pages/                      # Сами страницы (собирают компоненты воедино)
│   ├── LoginPage.tsx           # Роут: /login
│   ├── AiChatPage.tsx          # Роут: /ai
│   ├── NewsPage.tsx            # Роут: /news
│   └── ProfilePage.tsx         # Роут: /profile
│
├── store/                      # Глобальный стейт (Zustand)
│   ├── useAppStore.ts          # Авторизация, текущая выбранная компания и её метрики
│   └── useChatStore.ts         # История сообщений в Око AI и переданный контекст из новостей
│
├── types/                      # TypeScript-интерфейсы (единый контракт с бэкендом)
│   └── index.ts                # Типы: NewsItem, AiInsight, CompanyProfile, ChatMessage
│
├── lib/
│   └── utils.ts                # Утилита cn() от shadcn для склейки классов Tailwind
│
├── App.tsx                     # Настройка роутинга (BrowserRouter, Routes, Route)
└── main.tsx                    # Точка входа
