<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class DeviceSession
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        // StartSession lit la configuration du cookie au retour de la requête.
        config(['session.expire_on_close' => ! $request->session()->get('personal', false)]);

        return $response;
    }
}
