# Развёртывание

Публичный адрес: https://vnutri.abelyanin.ru/
Дата: 21 ноября 2026.
Статическая сборка через nginx, отдельный virtual host по IP. Существующие домены и сервисы не изменены.

Файлы: `/var/www/nutrient-lab/releases/20261121-03`.
Активный релиз: символьная ссылка `/var/www/nutrient-lab/current`.
Конфигурация: `/etc/nginx/sites-available/nutrient-lab` и ссылка в `sites-enabled`.
Логи: `/var/log/nginx/nutrient-lab-access.log`, `/var/log/nginx/nutrient-lab-error.log`.

Для обновления: `npm run build`, загрузить содержимое dist в новый каталог releases, переключить current. При изменении nginx сначала выполнить `nginx -t`, затем reload. Секреты в проекте не хранятся.

Проверка: HTTP 200 снаружи, шесть основных экранов, начало игры с модальной теорией, успешный прогноз в эксперименте, без ошибок JS и HTTP-ресурсов. Перед публикацией прошли 75 модульных тестов.

Подключён vnutri.abelyanin.ru, HTTPS Let’s Encrypt и автоматическое продление Certbot. HTTP перенаправляется на HTTPS. Сертификат выпущен 21.11.2026, срок до 19.02.2027. Прогресс хранится в браузере отдельно для каждого адреса; сохранения localhost автоматически сюда не переносятся.

Проверка домена: HTTPS 200, HTTP → HTTPS 301.
