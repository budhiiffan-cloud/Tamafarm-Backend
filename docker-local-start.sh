#!/bin/sh
set -eu
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/app/public
chown -R www-data:www-data storage bootstrap/cache
php artisan config:clear
php artisan migrate --force --no-interaction
php artisan storage:link --no-interaction
exec apache2-foreground
