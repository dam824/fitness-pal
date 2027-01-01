<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('elan:password {email}', function () {
    $user = User::where('email', strtolower($this->argument('email')))->firstOrFail();
    $new = $this->secret('Nouveau mot de passe');
    if (! is_string($new) || mb_strlen($new) < 12 || mb_strlen($new) > 128 || $new !== $this->secret('Confirmer le mot de passe')) {
        $this->error('Vérifie la confirmation et la longueur (12 à 128 caractères).');

        return 1;
    }
    $user->password = $new;
    $user->save();
    DB::table('sessions')->where('user_id', $user->id)->delete();
    $this->info('Mot de passe modifié, sessions fermées.');
});
