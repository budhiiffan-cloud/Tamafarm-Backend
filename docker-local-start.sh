#!/bin/sh
set -eu
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/app/public storage/app/public/produk
if [ -d /opt/default-produk-images ]; then
    cp -rn /opt/default-produk-images/* storage/app/public/produk/ 2>/dev/null || true
fi
chown -R www-data:www-data storage bootstrap/cache
php artisan config:clear
php artisan migrate --force --no-interaction
php artisan storage:link --no-interaction
exec apache2-foreground
