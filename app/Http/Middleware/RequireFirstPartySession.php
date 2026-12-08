<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequireFirstPartySession
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->attributes->get('sanctum') || ! $request->hasSession()) {
            throw new AuthenticationException;
        }

        return $next($request);
    }
}
