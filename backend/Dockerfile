FROM composer:2 AS deps
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --prefer-dist --no-interaction --no-autoloader
COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts

FROM php:8.4-fpm-alpine
RUN apk add --no-cache libpq && apk add --no-cache --virtual .build postgresql-dev linux-headers $PHPIZE_DEPS && docker-php-ext-install -j2 pdo_pgsql && apk del .build
WORKDIR /app
COPY --from=deps --chown=www-data:www-data /app /app
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views bootstrap/cache storage/logs && chown -R www-data:www-data storage bootstrap/cache
USER www-data
CMD ["sh","-ec","php artisan migrate --force && exec php-fpm"]
